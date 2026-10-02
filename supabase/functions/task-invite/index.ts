import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3.23.8';
import { pushToUser } from '../_shared/push.ts';
import { buildInviteHtml, sendHtmlEmail } from '../_shared/task-alert-email.ts';

const APP_URL = 'https://goalpathplanner.lovable.app';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('invite'), taskId: z.string().uuid(), inviteeId: z.string().uuid() }),
  z.object({ action: z.literal('respond'), inviteId: z.string().uuid(), accept: z.boolean() }),
  z.object({ action: z.literal('respond-token'), token: z.string().uuid(), accept: z.boolean() }),
]);

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

async function nameOf(userId: string): Promise<string> {
  const { data } = await admin.from('users').select('username').eq('id', userId).maybeSingle();
  return (data?.username as string) || 'A GoalPath user';
}

async function respond(invite: Record<string, any>, accept: boolean) {
  if (invite.status !== 'pending') return json({ ok: true, status: invite.status, already: true });
  const status = accept ? 'accepted' : 'declined';
  const { error } = await admin
    .from('task_invites')
    .update({ status, responded_at: new Date().toISOString() })
    .eq('id', invite.id)
    .eq('status', 'pending');
  if (error) return json({ error: error.message }, 500);

  const { data: task } = await admin.from('tasks').select('title').eq('id', invite.task_id).maybeSingle();
  const who = await nameOf(invite.invitee_id);
  await pushToUser(admin, invite.inviter_id, {
    title: accept ? 'Invitation accepted' : 'Invitation declined',
    body: `${who} ${accept ? 'joined' : 'declined'} “${task?.title ?? 'your task'}”.`,
    tag: `invite-reply-${invite.id}`,
    url: '/',
  });
  return json({ ok: true, status, title: task?.title ?? null });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
    const body = parsed.data;

    // Email links carry a private token — no sign-in required.
    if (body.action === 'respond-token') {
      const { data: invite } = await admin.from('task_invites').select('*').eq('token', body.token).maybeSingle();
      if (!invite) return json({ error: 'Invitation not found' }, 404);
      return respond(invite, body.accept);
    }

    const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data: auth } = await admin.auth.getUser(jwt);
    const me = auth?.user;
    if (!me) return json({ error: 'Unauthorized' }, 401);

    if (body.action === 'respond') {
      const { data: invite } = await admin.from('task_invites').select('*').eq('id', body.inviteId).maybeSingle();
      if (!invite || invite.invitee_id !== me.id) return json({ error: 'Invitation not found' }, 404);
      return respond(invite, body.accept);
    }

    // action === 'invite'
    if (body.inviteeId === me.id) return json({ error: 'You cannot invite yourself' }, 400);
    const { data: task } = await admin
      .from('tasks')
      .select('id, user_id, title, description, date, time, end_time')
      .eq('id', body.taskId)
      .maybeSingle();
    if (!task || task.user_id !== me.id) return json({ error: 'Task not found' }, 404);

    const { data: invite, error: insErr } = await admin
      .from('task_invites')
      .upsert(
        { task_id: task.id, inviter_id: me.id, invitee_id: body.inviteeId, status: 'pending', responded_at: null },
        { onConflict: 'task_id,invitee_id' },
      )
      .select('id, token')
      .single();
    if (insErr || !invite) return json({ error: insErr?.message ?? 'Could not create invite' }, 500);

    const inviterName = await nameOf(me.id);
    const pushes = await pushToUser(admin, body.inviteeId, {
      title: 'New task invitation',
      body: `${inviterName} invited you to “${task.title}”. Tap to respond.`,
      tag: `invite-${invite.id}`,
      url: '/?invites=1',
    });

    let emailed = false;
    try {
      const { data: u } = await admin.auth.admin.getUserById(body.inviteeId);
      const email = u?.user?.email;
      if (email) {
        const link = (accept: boolean) =>
          `${APP_URL}/?invite_token=${invite.token}&invite_action=${accept ? 'accept' : 'decline'}`;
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

    return json({ ok: true, inviteId: invite.id, pushes, emailed });
  } catch (err) {
    console.error('task-invite error:', (err as Error).message);
    return json({ error: (err as Error).message }, 500);
  }
});
