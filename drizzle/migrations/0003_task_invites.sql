CREATE TABLE public.task_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  inviter_id uuid NOT NULL,
  invitee_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined')),
  token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  UNIQUE (task_id, invitee_id)
);
GRANT SELECT (id, task_id, inviter_id, invitee_id, status, created_at, responded_at) ON public.task_invites TO authenticated;
GRANT ALL ON public.task_invites TO service_role;
ALTER TABLE public.task_invites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants can view invites" ON public.task_invites
  FOR SELECT TO authenticated USING (auth.uid() = inviter_id OR auth.uid() = invitee_id);
CREATE INDEX task_invites_invitee_idx ON public.task_invites (invitee_id, status);

CREATE POLICY "Invitees can view shared tasks" ON public.tasks
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.task_invites i
    WHERE i.task_id = tasks.id AND i.invitee_id = auth.uid() AND i.status = 'accepted'));

CREATE OR REPLACE FUNCTION public.search_app_users(q text)
RETURNS TABLE (id uuid, username text, avatar text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT u.id, u.username, u.avatar FROM public.users u
  WHERE auth.uid() IS NOT NULL AND length(trim(q)) >= 2 AND u.id <> auth.uid()
    AND (u.username ILIKE replace(replace(trim(q), '%', ''), '_', '\_') || '%'
         OR lower(u.email) = lower(trim(q)))
  ORDER BY u.username LIMIT 8;
$$;
REVOKE ALL ON FUNCTION public.search_app_users(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_app_users(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.my_pending_invites()
RETURNS TABLE (invite_id uuid, task_title text, task_date text, task_time text, task_end_time text, inviter_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT i.id, t.title, t.date, t.time, t.end_time, u.username
  FROM public.task_invites i
  JOIN public.tasks t ON t.id = i.task_id
  LEFT JOIN public.users u ON u.id = i.inviter_id
  WHERE i.invitee_id = auth.uid() AND i.status = 'pending'
  ORDER BY i.created_at DESC;
$$;
REVOKE ALL ON FUNCTION public.my_pending_invites() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_pending_invites() TO authenticated;

CREATE OR REPLACE FUNCTION public.set_shared_task_completed(_task_id uuid, _completed boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.task_invites
    WHERE task_id = _task_id AND invitee_id = auth.uid() AND status = 'accepted') THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  UPDATE public.tasks SET completed = _completed,
    completed_at = CASE WHEN _completed THEN now() ELSE NULL END
  WHERE id = _task_id;
END $$;
REVOKE ALL ON FUNCTION public.set_shared_task_completed(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_shared_task_completed(uuid, boolean) TO authenticated;