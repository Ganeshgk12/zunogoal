CREATE TABLE public.sticky_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  content text NOT NULL,
  color text NOT NULL DEFAULT 'yellow',
  pinned_date text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sticky_notes TO authenticated;
GRANT ALL ON public.sticky_notes TO service_role;
ALTER TABLE public.sticky_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own sticky select" ON public.sticky_notes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own sticky insert" ON public.sticky_notes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own sticky update" ON public.sticky_notes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own sticky delete" ON public.sticky_notes FOR DELETE TO authenticated USING (auth.uid() = user_id);