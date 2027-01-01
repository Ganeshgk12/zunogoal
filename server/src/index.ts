// ZunoGoal API on a Neon Function. It replaces the Lovable/Supabase edge
// functions and Supabase Storage:
//   POST /functions/<name>   what supabase.functions.invoke(<name>) used to call
//   POST /storage/upload     ?bucket=&path=  (raw body)
//   POST /storage/sign       { bucket, paths, expiresIn }
//   POST /storage/remove     { bucket, paths }
//   GET|POST /auth/*         Neon Auth, for browsers that cannot reach it directly
//   POST /cron/reminders     Function Trigger, every minute
//   POST /cron/nudge         Function Trigger, every 30 minutes
import { z } from 'zod';
import { parseTriggerDelivery } from '@neon/functions/triggers';
import { env } from './env';
import { one, q, userEmail } from './db';
import { userFromRequest } from './auth';
import { authProxy } from './authProxy';
import { deleteObject, isBucket, ownsPath, putObject, signedUrl } from './storage';
import { emailConfigured, pushConfigured, pushToUser, sendHtmlEmail, taskParticipants } from './notify';
import { buildInviteHtml, buildNudgeHtml, buildTaskAlertHtml } from './emails';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

// ---------- HTTP helpers ----------

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const allowed = env.allowedOrigins();
  const ok = allowed.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : allowed[0] ?? '',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, content-type, x-client-info, apikey',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

type Ctx = { req: Request; url: URL; json: (data: unknown, status?: number) => Response };

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function requireUser(req: Request): Promise<string> {
  const userId = await userFromRequest(req);
  if (!userId) throw new HttpError(401, 'Unauthorized');
  return userId;
}

async function body<S extends z.ZodTypeAny>(req: Request, schema: S): Promise<z.output<S>> {
  const raw = await req.json().catch(() => null);
  const parsed = schema.safeParse(raw ?? {});
  if (!parsed.success) throw new HttpError(400, JSON.stringify(parsed.error.flatten().fieldErrors));
  return parsed.data;
}

// ---------- functions: get-vapid-public-key ----------

async function getVapidPublicKey({ json }: Ctx) {
  const publicKey = env.vapidPublic();
  if (!publicKey) return json({ error: 'Push notifications are not configured' }, 503);
  return json({ publicKey });
}

// ---------- functions: task-invite ----------

const InviteBody = z.discriminatedUnion('action', [
  z.object({ action: z.literal('invite'), taskId: z.string().uuid(), inviteeId: z.string().uuid() }),
  z.object({ action: z.literal('respond'), inviteId: z.string().uuid(), accept: z.boolean() }),
  z.object({ action: z.literal('respond-token'), token: z.string().uuid(), accept: z.boolean() }),
]);

type Invite = { id: string; task_id: string; inviter_id: string; invitee_id: string; status: string };

async function nameOf(userId: string): Promise<string> {
  const row = await one<{ username: string | null }>('select username from public.users where id = $1', [userId]);
  return row?.username || 'A GoalPath user';
}

async function respondToInvite(ctx: Ctx, invite: Invite, accept: boolean) {
  if (invite.status !== 'pending') return ctx.json({ ok: true, status: invite.status, already: true });
  const status = accept ? 'accepted' : 'declined';
  const updated = await q(
    `update public.task_invites set status = $2, responded_at = now() where id = $1 and status = 'pending' returning id`,
    [invite.id, status],
  );
  if (!updated.length) return ctx.json({ ok: true, status: invite.status, already: true });
  const task = await one<{ title: string }>('select title from public.tasks where id = $1', [invite.task_id]);
  const who = await nameOf(invite.invitee_id);
  await pushToUser(invite.inviter_id, {
    title: accept ? 'Invitation accepted' : 'Invitation declined',
    body: `${who} ${accept ? 'joined' : 'declined'} “${task?.title ?? 'your task'}”.`,
    tag: `invite-reply-${invite.id}`,
    url: '/',
  });
  return ctx.json({ ok: true, status, title: task?.title ?? null });
}

async function taskInvite(ctx: Ctx) {
  const b = await body(ctx.req, InviteBody);
  const inviteCols = 'id, task_id, inviter_id, invitee_id, status';

  // Email links carry a private token, so no sign-in is required.
  if (b.action === 'respond-token') {
    const invite = await one<Invite>(`select ${inviteCols} from public.task_invites where token = $1`, [b.token]);
    if (!invite) return ctx.json({ error: 'Invitation not found' }, 404);
    return respondToInvite(ctx, invite, b.accept);
  }

  const me = await requireUser(ctx.req);

  if (b.action === 'respond') {
    const invite = await one<Invite>(`select ${inviteCols} from public.task_invites where id = $1`, [b.inviteId]);
    if (!invite || invite.invitee_id !== me) return ctx.json({ error: 'Invitation not found' }, 404);
    return respondToInvite(ctx, invite, b.accept);
  }

  if (b.inviteeId === me) return ctx.json({ error: 'You cannot invite yourself' }, 400);
  const task = await one<{
    id: string; user_id: string; title: string; description: string | null;
    date: string; time: string | null; end_time: string | null;
  }>('select id, user_id, title, description, date, time, end_time from public.tasks where id = $1', [b.taskId]);
  if (!task || task.user_id !== me) return ctx.json({ error: 'Task not found' }, 404);
  const invitee = await one('select id from public.users where id = $1', [b.inviteeId]);
  if (!invitee) return ctx.json({ error: 'User not found' }, 404);

  const invite = await one<{ id: string; token: string }>(
    `insert into public.task_invites (task_id, inviter_id, invitee_id, status, responded_at)
     values ($1, $2, $3, 'pending', null)
     on conflict (task_id, invitee_id) do update set status = 'pending', responded_at = null, inviter_id = excluded.inviter_id
     returning id, token`,
    [task.id, me, b.inviteeId],
  );
  if (!invite) return ctx.json({ error: 'Could not create invite' }, 500);

  const inviterName = await nameOf(me);
  const pushes = await pushToUser(b.inviteeId, {
    title: 'New task invitation',
    body: `${inviterName} invited you to “${task.title}”. Tap to respond.`,
    tag: `invite-${invite.id}`,
    url: '/?invites=1',
  });

  let emailed = false;
  try {
    const { email } = await userEmail(b.inviteeId);
    if (email && emailConfigured()) {
      const link = (accept: boolean) =>
        `${env.appUrl()}/?invite_token=${invite.token}&invite_action=${accept ? 'accept' : 'decline'}`;
      await sendHtmlEmail(
        email,
        `${inviterName} invited you: ${task.title}`,
        buildInviteHtml({
          inviterName,
          title: task.title,
          description: task.description,
          date: task.date,
          time: task.time,
          endTime: task.end_time,
          acceptUrl: link(true),
          declineUrl: link(false),
        }),
      );
      emailed = true;
    }
  } catch (err) {
    console.error('Invite email failed:', (err as Error).message);
  }
  return ctx.json({ ok: true, inviteId: invite.id, pushes, emailed });
}

// ---------- functions: generate-reminder-tone ----------

const VOICES: Record<string, string> = { male: 'onyx', female: 'shimmer' };

async function generateReminderTone(ctx: Ctx) {
  const userId = await requireUser(ctx.req);
  const b = await body(
    ctx.req,
    z.object({
      taskId: z.string().uuid(),
      message: z.string().trim().min(1).max(300),
      gender: z.enum(['male', 'female']).default('female'),
    }),
  );
  const key = env.openaiKey();
  if (!key) return ctx.json({ error: 'Voice reminders are not configured' }, 503);

  const tts = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-4o-mini-tts',
      input: b.message,
      voice: VOICES[b.gender],
      instructions: 'Speak like a friendly, upbeat phone voice assistant announcing a reminder. Clear and brief.',
      response_format: 'mp3',
    }),
  });
  if (!tts.ok) {
    console.error(`TTS failed [${tts.status}]: ${(await tts.text().catch(() => '')).slice(0, 300)}`);
    return ctx.json({ error: 'Voice generation failed' }, 502);
  }
  const audio = new Uint8Array(await tts.arrayBuffer());
  const path = `${userId}/${b.taskId}.mp3`;
  await putObject('reminder-tones', path, audio, 'audio/mpeg');
  return ctx.json({ path, previewUrl: await signedUrl('reminder-tones', path, 60 * 60) });
}

// ---------- storage ----------

async function storageUpload(ctx: Ctx) {
  const userId = await requireUser(ctx.req);
  const bucket = ctx.url.searchParams.get('bucket');
  const path = ctx.url.searchParams.get('path');
  if (!isBucket(bucket)) return ctx.json({ error: 'Unknown bucket' }, 400);
  if (!ownsPath(userId, path)) return ctx.json({ error: 'Forbidden path' }, 403);
  const declared = Number(ctx.req.headers.get('content-length') ?? 0);
  if (declared > MAX_UPLOAD_BYTES) return ctx.json({ error: 'File too large' }, 413);
  const bytes = new Uint8Array(await ctx.req.arrayBuffer());
  if (!bytes.length) return ctx.json({ error: 'Empty file' }, 400);
  if (bytes.length > MAX_UPLOAD_BYTES) return ctx.json({ error: 'File too large' }, 413);
  const type = ctx.req.headers.get('content-type') ?? 'application/octet-stream';
  if (!/^(image\/(png|jpeg|webp|gif)|audio\/(mpeg|mp4|webm|ogg|wav))$/.test(type.split(';')[0].trim())) {
    return ctx.json({ error: 'Unsupported file type' }, 415);
  }
  await putObject(bucket, path, bytes, type);
  return ctx.json({ path });
}

const SignBody = z.object({
  bucket: z.string(),
  paths: z.array(z.string()).min(1).max(200),
  expiresIn: z.number().int().positive().default(3600),
});

async function storageSign(ctx: Ctx) {
  const userId = await requireUser(ctx.req);
  const b = await body(ctx.req, SignBody);
  if (!isBucket(b.bucket)) return ctx.json({ error: 'Unknown bucket' }, 400);
  const bucket = b.bucket;
  const results = await Promise.all(
    b.paths.map(async (path) =>
      ownsPath(userId, path)
        ? { path, signedUrl: await signedUrl(bucket, path, b.expiresIn), error: null }
        : { path, signedUrl: '', error: 'Forbidden path' },
    ),
  );
  return ctx.json(results);
}

async function storageRemove(ctx: Ctx) {
  const userId = await requireUser(ctx.req);
  const b = await body(ctx.req, z.object({ bucket: z.string(), paths: z.array(z.string()).min(1).max(100) }));
  if (!isBucket(b.bucket)) return ctx.json({ error: 'Unknown bucket' }, 400);
  if (!b.paths.every((p) => ownsPath(userId, p))) return ctx.json({ error: 'Forbidden path' }, 403);
  for (const path of b.paths) await deleteObject(b.bucket, path);
  return ctx.json(b.paths.map((name) => ({ name })));
}

// ---------- cron: task reminders (was send-task-reminders) ----------

function reminderBody(task: Record<string, any>): string {
  const minutes = Number(task.reminder_minutes ?? 0);
  const when = task.reminder_type === 'end' ? 'ends' : 'starts';
  const clock = (task.reminder_type === 'end' ? task.end_time : task.time) as string | null;
  const clockPart = clock ? ` at ${clock}` : '';
  if (minutes <= 0) return `Your task ${when} now${clockPart}.`;
  return `Starts in ${minutes} min — your task ${when}${clockPart}.`;
}

async function runReminders() {
  if (!pushConfigured()) console.warn('VAPID keys are not set: reminders are marked but no push is sent.');

  // Claim due reminders first, so overlapping runs never send twice.
  const due = await q(
    `update public.tasks t set reminder_sent_at = now()
      where t.id in (
        select id from public.tasks
         where reminder_at is not null and reminder_sent_at is null and completed = false
           and reminder_at <= now() and reminder_at >= now() - interval '1 hour'
         order by reminder_at limit 200 for update skip locked)
      returning t.id, t.user_id, t.title, t.time, t.end_time, t.reminder_type, t.reminder_minutes,
                t.tone_type, t.voice_message, t.tone_audio_url`,
  );

  let sent = 0;
  for (const task of due) {
    let audioUrl: string | null = null;
    if (task.tone_type === 'voice' && task.tone_audio_url) {
      try {
        audioUrl = await signedUrl('reminder-tones', task.tone_audio_url, 2 * 60 * 60);
      } catch (err) {
        console.error(`Signing tone failed for task ${task.id}:`, (err as Error).message);
      }
    }
    const spoken = task.tone_type === 'voice' ? (task.voice_message as string | null) : null;
    const payload = {
      title: task.title,
      body: spoken || reminderBody(task),
      tag: `task-${task.id}`,
      url: audioUrl ? `/?tone=${encodeURIComponent(audioUrl)}` : '/',
      audioUrl,
      spoken,
    };
    for (const uid of await taskParticipants(task.id, task.user_id)) sent += await pushToUser(uid, payload, 3600);
  }

  // 5-minute-before-end alert for tasks that do not complete automatically.
  const alerts = await q(
    `update public.tasks t set alert_sent_at = now()
      where t.id in (
        select id from public.tasks
         where auto_complete = false and completed = false and alert_at is not null and alert_sent_at is null
           and alert_at <= now() and alert_at >= now() - interval '1 hour'
         order by alert_at limit 200 for update skip locked)
      returning t.id, t.user_id, t.title, t.description, t.date, t.time, t.end_time, t.priority, t.tag`,
  );

  let emailed = 0;
  let alertPushes = 0;
  for (const task of alerts) {
    const payload = {
      title: task.title,
      body: `Ending in 5 min${task.end_time ? ` at ${task.end_time}` : ''}.`,
      tag: `task-alert-${task.id}`,
      url: '/',
    };
    for (const uid of await taskParticipants(task.id, task.user_id)) {
      alertPushes += await pushToUser(uid, payload, 1800);
      if (!emailConfigured()) continue;
      try {
        const { email, name } = await userEmail(uid);
        if (!email) continue;
        await sendHtmlEmail(
          email,
          `Ending in 5 min: ${task.title}`,
          buildTaskAlertHtml({
            title: task.title,
            description: task.description,
            date: task.date,
            time: task.time,
            endTime: task.end_time,
            priority: task.priority,
            tag: task.tag,
            userName: name,
            appUrl: env.appUrl(),
          }),
        );
        emailed++;
      } catch (err) {
        console.error(`Alert email failed for task ${task.id}:`, (err as Error).message);
      }
    }
  }
  return { due: due.length, sent, alerts: alerts.length, alertPushes, emailed };
}

// ---------- cron: daily nudge (was daily-task-nudge) ----------

const NUDGE_HOUR = 11;

function localParts(tz: string) {
  let zone = tz;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
  } catch {
    zone = 'Asia/Kolkata';
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date()).map((p) => [p.type, p.value]),
  );
  return { zone, date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour), minute: Number(parts.minute) };
}

async function runNudge() {
  const users = await q<{ id: string; email: string; name: string | null; timezone: string | null; last_sent_date: string | null }>(
    `select a.id, a.email, coalesce(u.username, a.name) as name, n.timezone, n.last_sent_date
       from neon_auth."user" a
       join public.users u on u.id = a.id
       left join public.daily_nudges n on n.user_id = a.id
      where a.email is not null and coalesce(a.banned, false) = false`,
  );
  let sent = 0;
  for (const u of users) {
    const local = localParts(u.timezone || 'Asia/Kolkata');
    if (local.hour < NUDGE_HOUR || u.last_sent_date === local.date) continue;

    // Mark first so a slow send never causes a duplicate on the next run.
    const claimed = await q(
      `insert into public.daily_nudges (user_id, timezone, last_sent_date, updated_at)
       values ($1, $2, $3, now())
       on conflict (user_id) do update set last_sent_date = excluded.last_sent_date, updated_at = now()
         where daily_nudges.last_sent_date is distinct from excluded.last_sent_date
       returning user_id`,
      [u.id, u.timezone || 'Asia/Kolkata', local.date],
    );
    if (!claimed.length) continue;

    const dayStart = new Date(Date.now() - (local.hour * 60 + local.minute) * 60_000).toISOString();
    const planned = await one<{ n: number }>(
      `select (select count(*) from public.tasks where user_id = $1 and (date = $2 or created_at >= $3))
            + (select count(*) from public.task_invites i join public.tasks t on t.id = i.task_id
                where i.invitee_id = $1 and i.status = 'accepted' and t.date = $2) as n`,
      [u.id, local.date, dayStart],
    );
    if (Number(planned?.n ?? 0) > 0) continue;

    await pushToUser(u.id, {
      title: 'No tasks planned today',
      body: "You haven't added any tasks yet. Tap to plan your day.",
      tag: `daily-nudge-${local.date}`,
      url: '/',
    }, 3 * 3600);
    if (emailConfigured()) {
      try {
        await sendHtmlEmail(u.email, "You haven't planned today yet", buildNudgeHtml(u.name || u.email.split('@')[0], env.appUrl()));
      } catch (e) {
        console.error('Nudge email failed', (e as Error).message);
      }
    }
    sent++;
  }
  return { sent };
}

async function cronRoute(ctx: Ctx, job: () => Promise<unknown>) {
  const secret = env.cronSecret();
  const bearer = (ctx.req.headers.get('authorization') ?? '').replace(/^bearer\s+/i, '');
  if (!(secret && bearer === secret)) {
    const parsed = await parseTriggerDelivery(ctx.req);
    if (!parsed.ok) return ctx.json({ error: parsed.error }, parsed.error === 'invalid_body' ? 400 : 401);
  }
  return ctx.json(await job());
}

// ---------- router ----------

const routes: Record<string, (ctx: Ctx) => Promise<Response>> = {
  'POST /functions/get-vapid-public-key': getVapidPublicKey,
  'GET /functions/get-vapid-public-key': getVapidPublicKey,
  'POST /functions/task-invite': taskInvite,
  'POST /functions/generate-reminder-tone': generateReminderTone,
  'POST /storage/upload': storageUpload,
  'POST /storage/sign': storageSign,
  'POST /storage/remove': storageRemove,
  'POST /cron/reminders': (ctx) => cronRoute(ctx, runReminders),
  'POST /cron/nudge': (ctx) => cronRoute(ctx, runNudge),
  'GET /health': async ({ json }) =>
    json({ ok: true, push: pushConfigured(), email: emailConfigured(), voice: Boolean(env.openaiKey()) }),
};

export default async function handler(req: Request): Promise<Response> {
  const headers = cors(req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  const url = new URL(req.url);
  if (url.pathname.startsWith('/auth/')) return authProxy(req, url);
  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
  const route = routes[`${req.method} ${url.pathname.replace(/\/+$/, '') || '/'}`];
  if (!route) return json({ error: 'Not found' }, 404);
  try {
    return await route({ req, url, json });
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status);
    console.error(`${req.method} ${url.pathname} failed:`, (err as Error).message);
    return json({ error: 'Internal error' }, 500);
  }
}
