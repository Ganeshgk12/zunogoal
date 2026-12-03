// Sends a web push payload to every registered device of a user.
import webpush from 'npm:web-push@3.6.7';
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { whatsappToUser } from './whatsapp.ts';

let configured = false;
function configure(): boolean {
  if (configured) return true;
  const pub = Deno.env.get('VAPID_PUBLIC_KEY');
  const priv = Deno.env.get('VAPID_PRIVATE_KEY');
  if (!pub || !priv) return false;
  webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') ?? 'mailto:notifications@example.com', pub, priv);
  configured = true;
  return true;
}

export async function pushToUser(
  supabase: SupabaseClient,
  userId: string,
  payload: Record<string, unknown>,
  ttl = 3600,
): Promise<number> {
  // Every app notification is mirrored to WhatsApp when the user saved a number.
  const wa = whatsappToUser(supabase, userId, String(payload.title ?? ''), String(payload.body ?? ''))
    .catch((e) => { console.error('WhatsApp error:', e); return false; });
  if (!configure()) { await wa; return 0; }
  const { data: subs } = await supabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('user_id', userId);
  let sent = 0;
  for (const sub of subs ?? []) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify(payload),
        { TTL: ttl, urgency: 'high' },
      );
      sent++;
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      console.error(`Push failed [${status}]:`, (err as Error).message);
      if (status === 404 || status === 410) {
        await supabase.from('push_subscriptions').delete().eq('id', sub.id);
      }
    }
  }
  await wa;
  return sent;
}

/** Owner plus everyone who accepted an invite to the task. */
export async function taskParticipants(
  supabase: SupabaseClient,
  taskId: string,
  ownerId: string,
): Promise<string[]> {
  const { data } = await supabase
    .from('task_invites')
    .select('invitee_id')
    .eq('task_id', taskId)
    .eq('status', 'accepted');
  return [ownerId, ...(data ?? []).map((r) => r.invitee_id as string)];
}
