// Runs every 30 minutes. At/after 11:00 in each user's local time, if they have
// no task for today (and created none today), sends one push + one email per day.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { sendHtmlEmail } from '../_shared/task-alert-email.ts';
import { pushToUser } from '../_shared/push.ts';

const APP_URL = 'https://goalpathplanner.lovable.app';
const CRON_SECRET = Deno.env.get('TASK_REMINDER_CRON_SECRET');
const NUDGE_HOUR = 11;

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

function localParts(tz: string) {
  let zone = tz;
  try { new Intl.DateTimeFormat('en-US', { timeZone: zone }); } catch { zone = 'Asia/Kolkata'; }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date()).map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour), minute: Number(parts.minute) };
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

function buildNudgeHtml(name: string): string {
  return `<!doctype html><html><body style="margin:0;background:#ffffff;font-family:-apple-system,Segoe UI,Arial,sans-serif;color:#1D1D1F">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;border:1px solid #E5E7EB;border-radius:20px;overflow:hidden">
<tr><td style="background:#0A84FF;padding:28px 28px;color:#ffffff">
<div style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;opacity:.85">GoalPath</div>
<div style="font-size:24px;font-weight:700;margin-top:6px">Your day is still empty</div></td></tr>
<tr><td style="padding:28px">
<p style="font-size:16px;margin:0 0 12px">Hi ${escapeHtml(name)},</p>
<p style="font-size:15px;line-height:1.6;color:#4B5563;margin:0 0 20px">You haven't added any tasks for today yet. Take two minutes to plan your day — even one small task keeps your streak and momentum going.</p>
<a href="${APP_URL}" style="display:inline-block;background:#0A84FF;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:999px">Plan my day</a>
</td></tr>
<tr><td style="padding:16px 28px;background:#F7F8FA;font-size:12px;color:#6B7280">You get this once a day at 11 AM when no tasks are planned.</td></tr>
</table></td></tr></table></body></html>`;
}

Deno.serve(async (req) => {
  if (!CRON_SECRET) return new Response('Server configuration error', { status: 500 });
  if ((req.headers.get('authorization') ?? '') !== `Bearer ${CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { data: settingsRows } = await supabase.from('daily_nudges').select('user_id, timezone, last_sent_date');
  const settings = new Map((settingsRows ?? []).map((r) => [r.user_id as string, r]));

  let sent = 0;
  for (let page = 1; page < 50; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) { console.error('listUsers failed', error.message); break; }
    const users = data.users;
    if (!users.length) break;

    for (const u of users) {
      if (!u.email || !u.email_confirmed_at) continue;
      const row = settings.get(u.id);
      const tz = (row?.timezone as string) || 'Asia/Kolkata';
      const local = localParts(tz);
      if (local.hour < NUDGE_HOUR || row?.last_sent_date === local.date) continue;

      const minutesIntoDay = local.hour * 60 + local.minute;
      const dayStartIso = new Date(Date.now() - minutesIntoDay * 60_000).toISOString();
      const { count } = await supabase
        .from('tasks')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', u.id)
        .or(`date.eq.${local.date},created_at.gte.${dayStartIso}`);
      const { count: shared } = await supabase
        .from('task_invites')
        .select('id, tasks!inner(date)', { count: 'exact', head: true })
        .eq('invitee_id', u.id)
        .eq('status', 'accepted')
        .eq('tasks.date', local.date);

      // Mark first so a slow send never causes a duplicate on the next run.
      await supabase.from('daily_nudges').upsert(
        { user_id: u.id, timezone: tz, last_sent_date: local.date, updated_at: new Date().toISOString() },
        { onConflict: 'user_id' },
      );
      if ((count ?? 0) > 0 || (shared ?? 0) > 0) continue;

      const name = (u.user_metadata?.username || u.user_metadata?.name || u.email.split('@')[0]) as string;
      await pushToUser(supabase, u.id, {
        title: 'No tasks planned today',
        body: "You haven't added any tasks yet. Tap to plan your day.",
        tag: `daily-nudge-${local.date}`,
        url: '/',
      }, 3 * 3600);
      try {
        await sendHtmlEmail(u.email, "You haven't planned today yet", buildNudgeHtml(name));
      } catch (e) {
        console.error('Nudge email failed', (e as Error).message);
      }
      sent++;
    }
    if (users.length < 200) break;
  }

  return new Response(JSON.stringify({ sent }), { headers: { 'Content-Type': 'application/json' } });
});
