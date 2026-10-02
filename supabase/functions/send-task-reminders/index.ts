import { createClient } from 'npm:@supabase/supabase-js@2';
import { sendTaskAlertEmail } from '../_shared/task-alert-email.ts';
import { pushToUser, taskParticipants } from '../_shared/push.ts';

const APP_URL = 'https://goalpathplanner.lovable.app';

const CRON_SECRET = Deno.env.get('TASK_REMINDER_CRON_SECRET');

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
  if (!Deno.env.get('VAPID_PUBLIC_KEY') || !Deno.env.get('VAPID_PRIVATE_KEY')) {
    return new Response('VAPID keys not configured', { status: 500 });
  }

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
    const payload = {
      title: task.title,
      body: spoken || formatBody(task),
      tag: `task-${task.id}`,
      url: audioUrl ? `/?tone=${encodeURIComponent(audioUrl)}` : '/',
      audioUrl,
      spoken,
    };

    for (const uid of await taskParticipants(supabase, task.id, task.user_id)) {
      sent += await pushToUser(supabase, uid, payload, 3600);
    }

    await supabase
      .from('tasks')
      .update({ reminder_sent_at: new Date().toISOString() })
      .eq('id', task.id);
  }

  // ---- 5-minute-before-end alert for tasks that do NOT complete automatically ----
  const { data: alerts, error: alertError } = await supabase
    .from('tasks')
    .select('id, user_id, title, description, date, time, end_time, priority, tag, alert_at')
    .eq('auto_complete', false)
    .eq('completed', false)
    .not('alert_at', 'is', null)
    .is('alert_sent_at', null)
    .lte('alert_at', nowIso)
    .gte('alert_at', floorIso)
    .limit(200);

  if (alertError) console.error('Failed to load due alerts:', alertError.message);

  let emailed = 0;
  let alertPushes = 0;
  for (const task of alerts ?? []) {
    const payload = {
      title: task.title,
      body: `Ending in 5 min${task.end_time ? ` at ${task.end_time}` : ''}.`,
      tag: `task-alert-${task.id}`,
      url: '/',
    };

    for (const uid of await taskParticipants(supabase, task.id, task.user_id)) {
      alertPushes += await pushToUser(supabase, uid, payload, 1800);

      try {
        const { data: userRes, error: userErr } = await supabase.auth.admin.getUserById(uid);
        if (userErr) throw new Error(userErr.message);
        const email = userRes?.user?.email;
        if (email) {
          await sendTaskAlertEmail(email, {
            title: task.title as string,
            description: task.description as string | null,
            date: task.date as string,
            time: task.time as string | null,
            endTime: task.end_time as string | null,
            priority: task.priority as string | null,
            tag: task.tag as string | null,
            userName: (userRes?.user?.user_metadata?.name as string | undefined) ?? null,
            appUrl: APP_URL,
          });
          emailed++;
        }
      } catch (err) {
        console.error(`Alert email failed for task ${task.id}:`, (err as Error).message);
      }
    }

    await supabase
      .from('tasks')
      .update({ alert_sent_at: new Date().toISOString() })
      .eq('id', task.id);
  }

  return new Response(
    JSON.stringify({ due: tasks?.length ?? 0, sent, alerts: alerts?.length ?? 0, alertPushes, emailed }),
    { headers: { 'Content-Type': 'application/json' } },
  );
});
