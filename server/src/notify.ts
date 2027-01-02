// Push, email and WhatsApp delivery, each optional and failure-tolerant.
import webpush from 'web-push';
import { env } from './env';
import { one, q } from './db';
import { isPushServiceUrl } from './pushServices';

let vapidReady = false;
function vapid(): boolean {
  if (vapidReady) return true;
  const pub = env.vapidPublic();
  const priv = env.vapidPrivate();
  if (!pub || !priv) return false;
  webpush.setVapidDetails(env.vapidSubject(), pub, priv);
  vapidReady = true;
  return true;
}

export const pushConfigured = () => vapid();

/** Sends a web push to every device of a user (and mirrors it to WhatsApp). Returns pushes sent. */
export async function pushToUser(userId: string, payload: Record<string, unknown>, ttl = 3600): Promise<number> {
  const wa = whatsappToUser(userId, String(payload.title ?? ''), String(payload.body ?? '')).catch((e) => {
    console.error('WhatsApp error:', (e as Error).message);
    return false;
  });
  if (!vapid()) {
    await wa;
    return 0;
  }
  const subs = await q<{ id: string; endpoint: string; p256dh: string; auth: string }>(
    'select id, endpoint, p256dh, auth from public.push_subscriptions where user_id = $1',
    [userId],
  );
  let sent = 0;
  for (const sub of subs) {
    // The browser supplies this address, so only real push services are contacted.
    if (!isPushServiceUrl(sub.endpoint)) {
      console.warn(`Push skipped for subscription ${sub.id}: not a known push service`);
      continue;
    }
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify(payload),
        { TTL: ttl, urgency: 'high', timeout: 10_000 },
      );
      sent++;
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      console.error(`Push failed [${status}]:`, (err as Error).message);
      if (status === 404 || status === 410) await q('delete from public.push_subscriptions where id = $1', [sub.id]);
    }
  }
  await wa;
  return sent;
}

/** Owner plus everyone who accepted an invite to the task. */
export async function taskParticipants(taskId: string, ownerId: string): Promise<string[]> {
  const rows = await q<{ invitee_id: string }>(
    `select invitee_id from public.task_invites where task_id = $1 and status = 'accepted'`,
    [taskId],
  );
  return [ownerId, ...rows.map((r) => r.invitee_id)];
}

export const emailConfigured = () => Boolean(env.resendKey());

/** Sends an HTML email through Resend. Throws when not configured or rejected. */
export async function sendHtmlEmail(to: string, subject: string, html: string): Promise<void> {
  const key = env.resendKey();
  if (!key) throw new Error('Email is not configured (RESEND_API_KEY)');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.emailFrom(), to: [to], subject, html }),
  });
  if (!res.ok) throw new Error(`Email send failed [${res.status}]: ${(await res.text()).slice(0, 300)}`);
}

async function whatsappSend(body: Record<string, unknown>) {
  const res = await fetch(`https://graph.facebook.com/v21.0/${env.whatsappPhoneId()}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.whatsappToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...body }),
  });
  if (!res.ok) throw new Error(`WhatsApp send failed [${res.status}]: ${(await res.text()).slice(0, 300)}`);
}

export async function whatsappToUser(userId: string, title: string, message: string): Promise<boolean> {
  if (!env.whatsappToken() || !env.whatsappPhoneId()) return false;
  const row = await one<{ whatsapp_number: string | null }>(
    'select whatsapp_number from public.users where id = $1',
    [userId],
  );
  const to = row?.whatsapp_number?.replace(/\D/g, '');
  if (!to) return false;
  const t = (title || 'Zuno Goal').slice(0, 200);
  const m = (message || '').replace(/\s+/g, ' ').slice(0, 800) || 'Open Zuno Goal for details.';
  try {
    // Business-started messages need an approved template; fall back to plain text.
    await whatsappSend({
      to,
      type: 'template',
      template: {
        name: env.whatsappTemplate(),
        language: { code: 'en' },
        components: [{ type: 'body', parameters: [{ type: 'text', text: t }, { type: 'text', text: m }] }],
      },
    });
    return true;
  } catch (err) {
    console.error((err as Error).message);
    try {
      await whatsappSend({ to, type: 'text', text: { body: `*${t}*\n${m}` } });
      return true;
    } catch (err2) {
      console.error((err2 as Error).message);
      return false;
    }
  }
}
