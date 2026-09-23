import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import { sendTaskAlertEmail } from '../_shared/task-alert-email.ts';

const APP_URL = 'https://goalpathplanner.lovable.app';

const CRON_SECRET = Deno.env.get('TASK_REMINDER_CRON_SECRET');
const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY');
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY');
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:notifications@example.com';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

function formatBody(task: Record<string, unknown>): string {
  const minutes = Number(task.reminder_minutes ?? 0);
  const when = task.reminder_type === 'end' ? 'ends' : 'starts';
  const clock = (task.reminder_type === 'end' ? task.end_time : task.time) as string | null;
  const clockPart = clock ? ` at ${clock}` : '';
  if (minutes <= 0) return `Your task ${when} now${clockPart}.`;
  return `Starts in ${minutes} min — your task ${when}${clockPart}.`;
}

Deno.serve(async (req) => {
  if (!CRON_SECRET) {
    return new Response('Server configuration error', { status: 500 });
  }
  const auth = req.headers.get('authorization') ?? '';
  if (auth !== `Bearer ${CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    return new Response('VAPID keys not configured', { status: 500 });
  }

  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

  const nowIso = new Date().toISOString();
  const floorIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  const { data: tasks, error } = await supabase
    .from('tasks')
    .select(
      'id, user_id, title, time, end_time, reminder_type, reminder_minutes, reminder_at, tone_type, voice_message, tone_audio_url',
    )
    .not('reminder_at', 'is', null)
    .is('reminder_sent_at', null)
    .eq('completed', false)
    .lte('reminder_at', nowIso)
    .gte('reminder_at', floorIso)
    .limit(200);

  if (error) {
    console.error('Failed to load due reminders:', error.message);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  let sent = 0;
  for (const task of tasks ?? []) {
    const { data: subs } = await supabase
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .eq('user_id', task.user_id);

    let audioUrl: string | null = null;
    if (task.tone_type === 'voice' && task.tone_audio_url) {
      const { data: signed, error: signError } = await supabase.storage
        .from('reminder-tones')
        .createSignedUrl(task.tone_audio_url, 2 * 60 * 60);
      if (signError) {
        console.error(`Signing tone failed for task ${task.id}:`, signError.message);
      }
      audioUrl = signed?.signedUrl ?? null;
    }

    const spoken = task.tone_type === 'voice' ? (task.voice_message as string | null) : null;

    const payload = JSON.stringify({
      title: task.title,
      body: spoken || formatBody(task),
      tag: `task-${task.id}`,
      url: audioUrl ? `/?tone=${encodeURIComponent(audioUrl)}` : '/',
      audioUrl,
      spoken,
    });

    for (const sub of subs ?? []) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload,
          { TTL: 3600, urgency: 'high' },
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

    await supabase
      .from('tasks')
      .update({ reminder_sent_at: new Date().toISOString() })
      .eq('id', task.id);
  }

  return new Response(JSON.stringify({ due: tasks?.length ?? 0, sent }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
