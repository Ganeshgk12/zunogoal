-- ZunoGoal public schema, final state, for a plain PostgreSQL database.
--
-- Sources (the live Lovable Cloud database was paused, so it could not be dumped):
--   * src/integrations/supabase/types.ts: generated from the live database; gives every
--     table, column, nullability, foreign key, enum and function signature
--   * supabase/migrations/*.sql and drizzle/migrations/*.sql: exact DDL for everything
--     added after the first build (copied below as written)
--   * app code (AppContext.tsx, usePushNotifications.ts, edge functions): upsert keys
--
-- "INFERRED" marks what types.ts cannot show: column defaults (only that one exists),
-- date vs text for date-like columns, and RLS policies on the original 15 tables.
-- When the Lovable Cloud database is running again, compare against a real dump
-- (pg_dump --schema-only) and correct anything marked INFERRED.
--
-- Requires 01_supabase_shims.sql first. Run as the database owner.

BEGIN;

-- Enums (types.ts Enums) --------------------------------------------------------------
CREATE TYPE public.goal_map_difficulty AS ENUM ('easy', 'medium', 'hard', 'legendary');
CREATE TYPE public.goal_map_level_status AS ENUM ('locked', 'available', 'in_progress', 'completed');
CREATE TYPE public.goal_map_status AS ENUM ('active', 'completed', 'archived');

-- Original tables (created by Lovable without a migration file in the repo) -----------

-- users.id is the Supabase auth user id (AppContext inserts id = authUser.id).
CREATE TABLE public.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL,
  email text,
  avatar text,
  bio text,
  theme text DEFAULT 'light',                          -- INFERRED default
  todays_focus text DEFAULT '',                        -- INFERRED default
  clock_widget_enabled boolean DEFAULT true,           -- INFERRED default
  clock_widget_type text DEFAULT 'digital',            -- INFERRED default
  clock_widget_style text,
  whatsapp_number text,                                -- drizzle 0008
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_whatsapp_number_format
    CHECK (whatsapp_number IS NULL OR whatsapp_number ~ '^\+[1-9][0-9]{7,14}$')  -- drizzle 0008
);

CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,  -- FK from types.ts; ON DELETE INFERRED
  title text NOT NULL,
  description text,
  date text NOT NULL,          -- text: my_pending_invites() returns it as text
  end_date text,               -- INFERRED text (same format as date)
  time text,                   -- text: returned as text by my_pending_invites()
  end_time text,               -- text: returned as text by my_pending_invites()
  all_day boolean NOT NULL DEFAULT false,             -- INFERRED default
  color text,
  tag text,
  priority text,
  completed boolean DEFAULT false,                    -- INFERRED default
  completed_at timestamptz,
  auto_complete boolean NOT NULL DEFAULT false,       -- supabase migration 2
  reminder_type text,                                 -- supabase migration 4
  reminder_minutes integer,
  reminder_at timestamptz,
  reminder_sent_at timestamptz,
  tone_type text NOT NULL DEFAULT 'default',          -- supabase migration 5
  voice_message text,
  voice_gender text,
  tone_audio_url text,
  alert_at timestamptz,                               -- drizzle 0000
  alert_sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tasks_tone_type_check CHECK (tone_type IN ('default','voice')),
  CONSTRAINT tasks_voice_gender_check CHECK (voice_gender IS NULL OR voice_gender IN ('male','female'))
);
CREATE INDEX tasks_reminder_due_idx ON public.tasks (reminder_at)
  WHERE reminder_at IS NOT NULL AND reminder_sent_at IS NULL;
CREATE INDEX tasks_alert_due_idx ON public.tasks (alert_at)
  WHERE alert_at IS NOT NULL AND alert_sent_at IS NULL;

CREATE TABLE public.daily_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  date text NOT NULL,                                 -- INFERRED text
  text text NOT NULL,
  completed boolean DEFAULT false,                    -- INFERRED default
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content text NOT NULL,
  pinned boolean DEFAULT false,                       -- INFERRED default
  color text NOT NULL DEFAULT 'lavender',             -- drizzle 0002
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT notes_color_allowed
    CHECK (color IN ('lavender', 'rose', 'peach', 'amber', 'sky', 'blue', 'slate', 'graphite'))
);

CREATE TABLE public.focus_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  duration integer NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.habits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  icon text NOT NULL,
  color text NOT NULL,
  frequency text DEFAULT 'daily',                     -- INFERRED default
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.habit_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id uuid NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  date text NOT NULL,                                 -- INFERRED text
  completed_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),      -- app upserts on id (deterministic ids)
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type text NOT NULL,
  month text,
  earned_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.long_term_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,                              -- no FK in types.ts
  title text NOT NULL,
  description text,
  start_date text NOT NULL,                           -- INFERRED text
  end_date text NOT NULL,                             -- INFERRED text
  status text NOT NULL DEFAULT 'active',              -- INFERRED default
  completion_percentage integer DEFAULT 0,            -- INFERRED type/default
  badge_earned boolean DEFAULT false,                 -- INFERRED default
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.goal_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id uuid NOT NULL REFERENCES public.long_term_goals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  update_date text NOT NULL,                          -- INFERRED text
  update_text text,
  is_completed boolean DEFAULT false,                 -- INFERRED default
  is_locked boolean DEFAULT false,                    -- INFERRED default
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.monthly_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  icon text NOT NULL DEFAULT 'calendar',              -- INFERRED default
  color text NOT NULL DEFAULT 'blue',                 -- INFERRED default
  goals jsonb NOT NULL DEFAULT '[]'::jsonb,
  tasks jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.goal_maps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  category text,
  final_destination text NOT NULL,
  theme text NOT NULL DEFAULT 'fantasy',            -- INFERRED default
  cover_color text,
  difficulty public.goal_map_difficulty NOT NULL DEFAULT 'medium',  -- INFERRED default
  status public.goal_map_status NOT NULL DEFAULT 'active',          -- INFERRED default
  xp_earned integer NOT NULL DEFAULT 0,
  due_date text,                                      -- INFERRED text
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.goal_map_levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  map_id uuid NOT NULL REFERENCES public.goal_maps(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  level_number integer NOT NULL,
  title text NOT NULL,
  description text,
  completion_criteria text,
  reward_badge text,
  notes text,
  status public.goal_map_level_status NOT NULL DEFAULT 'locked',    -- INFERRED default
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.goal_map_memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  map_id uuid,                                        -- no FK in types.ts (memory outlives the map)
  name text NOT NULL,
  theme text NOT NULL,
  difficulty public.goal_map_difficulty NOT NULL,
  total_levels integer NOT NULL,
  xp_earned integer NOT NULL DEFAULT 0,
  time_taken_days integer NOT NULL,
  started_at timestamptz NOT NULL,
  completed_at timestamptz NOT NULL,
  timeline jsonb NOT NULL DEFAULT '[]'::jsonb,
  achievement_card jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX push_subscriptions_endpoint_key ON public.push_subscriptions (endpoint);  -- supabase migration 4

-- Tables added later (DDL copied from drizzle migrations) ------------------------------

CREATE TABLE public.sticky_notes (                    -- drizzle 0001
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  content text NOT NULL,
  color text NOT NULL DEFAULT 'yellow',
  pinned_date text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.task_invites (                    -- drizzle 0003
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
CREATE INDEX task_invites_invitee_idx ON public.task_invites (invitee_id, status);

CREATE TABLE public.daily_nudges (                    -- drizzle 0007
  user_id uuid PRIMARY KEY,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  last_sent_date text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.dashboard_stickers (              -- drizzle 0009
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  image_path text NOT NULL CHECK (image_path LIKE user_id::text || '/%'),
  x double precision NOT NULL DEFAULT 0.5 CHECK (x BETWEEN 0 AND 1),
  y double precision NOT NULL DEFAULT 0.2 CHECK (y BETWEEN 0 AND 1),
  size integer NOT NULL DEFAULT 120 CHECK (size BETWEEN 64 AND 240),
  rotation integer NOT NULL DEFAULT 0 CHECK (rotation BETWEEN -45 AND 45),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Grants (supabase migration 1 + drizzle migrations) -----------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.users, public.tasks, public.daily_goals, public.notes, public.focus_sessions,
  public.habits, public.habit_completions, public.badges, public.long_term_goals,
  public.goal_updates, public.monthly_templates, public.goal_maps, public.goal_map_levels,
  public.goal_map_memories, public.push_subscriptions, public.sticky_notes,
  public.dashboard_stickers
TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.daily_nudges TO authenticated;
GRANT SELECT (id, task_id, inviter_id, invitee_id, status, created_at, responded_at)
  ON public.task_invites TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

-- Row level security ----------------------------------------------------------------------
-- INFERRED for the original 15 tables: "each user sees and changes only their own rows",
-- the rule the app code relies on. Exact policy names/clauses are unknown.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['tasks','daily_goals','notes','focus_sessions','habits',
    'habit_completions','badges','long_term_goals','goal_updates','monthly_templates',
    'goal_maps','goal_map_levels','goal_map_memories','push_subscriptions']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "own rows" ON public.%I FOR ALL TO authenticated
                    USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)', t);
  END LOOP;
END $$;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile" ON public.users FOR ALL TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Exact policies from the drizzle migrations
ALTER TABLE public.sticky_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own sticky select" ON public.sticky_notes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own sticky insert" ON public.sticky_notes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own sticky update" ON public.sticky_notes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own sticky delete" ON public.sticky_notes FOR DELETE TO authenticated USING (auth.uid() = user_id);

ALTER TABLE public.task_invites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants can view invites" ON public.task_invites
  FOR SELECT TO authenticated USING (auth.uid() = inviter_id OR auth.uid() = invitee_id);
CREATE POLICY "Invitees can view shared tasks" ON public.tasks
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.task_invites i
    WHERE i.task_id = tasks.id AND i.invitee_id = auth.uid() AND i.status = 'accepted'));

ALTER TABLE public.daily_nudges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own nudge select" ON public.daily_nudges FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own nudge insert" ON public.daily_nudges FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own nudge update" ON public.daily_nudges FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.dashboard_stickers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own dashboard stickers" ON public.dashboard_stickers FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Functions (drizzle 0003, 0004; copied as written) ------------------------------------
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

CREATE OR REPLACE FUNCTION public.my_task_participants()
RETURNS TABLE (task_id uuid, user_id uuid, username text, avatar text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH visible_tasks AS (
    SELECT t.id, t.user_id FROM public.tasks t
    WHERE t.user_id = auth.uid()
       OR EXISTS (SELECT 1 FROM public.task_invites viewer_invite
                  WHERE viewer_invite.task_id = t.id
                    AND viewer_invite.invitee_id = auth.uid()
                    AND viewer_invite.status = 'accepted')
  ), participants AS (
    SELECT vt.id AS task_id, vt.user_id FROM visible_tasks vt
    UNION
    SELECT i.task_id, i.invitee_id FROM public.task_invites i
    JOIN visible_tasks vt ON vt.id = i.task_id
    WHERE i.status = 'accepted'
  )
  SELECT p.task_id, u.id AS user_id, u.username, u.avatar
  FROM participants p JOIN public.users u ON u.id = p.user_id
  ORDER BY p.task_id, CASE WHEN u.id = auth.uid() THEN 0 ELSE 1 END, u.username;
$$;
REVOKE ALL ON FUNCTION public.my_task_participants() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_task_participants() TO authenticated;

-- Storage policies (supabase migrations 3, 6; drizzle 0005/0006, 0009; final state) ------
CREATE POLICY "Users can view own avatar" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users can upload own avatar" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users can update own avatar" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users can delete own avatar" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Authenticated users can view profile avatars" ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'avatars'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (
      SELECT 1 FROM public.task_invites i
      WHERE i.status IN ('pending', 'accepted')
        AND ((i.inviter_id = auth.uid() AND i.invitee_id::text = (storage.foldername(name))[1])
          OR (i.invitee_id = auth.uid() AND i.inviter_id::text = (storage.foldername(name))[1]))
    )
  )
);
CREATE POLICY "Users can read own reminder tones" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'reminder-tones' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can upload own reminder tones" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'reminder-tones' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can update own reminder tones" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'reminder-tones' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete own reminder tones" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'reminder-tones' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Read own face stickers" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'face-stickers' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Upload own face stickers" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'face-stickers' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Delete own face stickers" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'face-stickers' AND (storage.foldername(name))[1] = auth.uid()::text);

COMMIT;
