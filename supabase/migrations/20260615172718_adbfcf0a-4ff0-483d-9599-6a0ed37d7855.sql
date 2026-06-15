
-- Enums
DO $$ BEGIN
  CREATE TYPE public.goal_map_difficulty AS ENUM ('easy','medium','hard','legendary');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.goal_map_status AS ENUM ('active','completed','archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.goal_map_level_status AS ENUM ('locked','available','in_progress','completed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- updated_at helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

-- goal_maps
CREATE TABLE public.goal_maps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  final_destination text NOT NULL,
  due_date date,
  category text,
  difficulty public.goal_map_difficulty NOT NULL DEFAULT 'medium',
  theme text NOT NULL DEFAULT 'fantasy',
  cover_color text,
  status public.goal_map_status NOT NULL DEFAULT 'active',
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  xp_earned integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.goal_maps TO authenticated;
GRANT ALL ON public.goal_maps TO service_role;
ALTER TABLE public.goal_maps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own maps select" ON public.goal_maps FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own maps insert" ON public.goal_maps FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own maps update" ON public.goal_maps FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own maps delete" ON public.goal_maps FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER goal_maps_updated_at BEFORE UPDATE ON public.goal_maps FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- goal_map_levels
CREATE TABLE public.goal_map_levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  map_id uuid NOT NULL REFERENCES public.goal_maps(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  level_number integer NOT NULL,
  title text NOT NULL,
  description text,
  reward_badge text,
  notes text,
  completion_criteria text,
  status public.goal_map_level_status NOT NULL DEFAULT 'locked',
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (map_id, level_number)
);
CREATE INDEX goal_map_levels_map_idx ON public.goal_map_levels(map_id, level_number);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.goal_map_levels TO authenticated;
GRANT ALL ON public.goal_map_levels TO service_role;
ALTER TABLE public.goal_map_levels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own levels select" ON public.goal_map_levels FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own levels insert" ON public.goal_map_levels FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own levels update" ON public.goal_map_levels FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own levels delete" ON public.goal_map_levels FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER goal_map_levels_updated_at BEFORE UPDATE ON public.goal_map_levels FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- goal_map_memories
CREATE TABLE public.goal_map_memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  map_id uuid,
  name text NOT NULL,
  theme text NOT NULL,
  difficulty public.goal_map_difficulty NOT NULL,
  started_at timestamptz NOT NULL,
  completed_at timestamptz NOT NULL,
  total_levels integer NOT NULL,
  time_taken_days integer NOT NULL,
  xp_earned integer NOT NULL DEFAULT 0,
  achievement_card jsonb NOT NULL DEFAULT '{}'::jsonb,
  timeline jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.goal_map_memories TO authenticated;
GRANT ALL ON public.goal_map_memories TO service_role;
ALTER TABLE public.goal_map_memories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own memories select" ON public.goal_map_memories FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own memories insert" ON public.goal_map_memories FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own memories update" ON public.goal_map_memories FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own memories delete" ON public.goal_map_memories FOR DELETE TO authenticated USING (auth.uid() = user_id);
