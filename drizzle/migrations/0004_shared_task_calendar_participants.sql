CREATE OR REPLACE FUNCTION public.my_task_participants()
RETURNS TABLE (task_id uuid, user_id uuid, username text, avatar text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH visible_tasks AS (
    SELECT t.id, t.user_id
    FROM public.tasks t
    WHERE t.user_id = auth.uid()
       OR EXISTS (
         SELECT 1
         FROM public.task_invites viewer_invite
         WHERE viewer_invite.task_id = t.id
           AND viewer_invite.invitee_id = auth.uid()
           AND viewer_invite.status = 'accepted'
       )
  ), participants AS (
    SELECT vt.id AS task_id, vt.user_id
    FROM visible_tasks vt
    UNION
    SELECT i.task_id, i.invitee_id
    FROM public.task_invites i
    JOIN visible_tasks vt ON vt.id = i.task_id
    WHERE i.status = 'accepted'
  )
  SELECT p.task_id, u.id AS user_id, u.username, u.avatar
  FROM participants p
  JOIN public.users u ON u.id = p.user_id
  ORDER BY p.task_id, CASE WHEN u.id = auth.uid() THEN 0 ELSE 1 END, u.username;
$$;

REVOKE ALL ON FUNCTION public.my_task_participants() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_task_participants() TO authenticated;