CREATE TABLE public.daily_nudges (
  user_id uuid PRIMARY KEY,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  last_sent_date text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.daily_nudges TO authenticated;
GRANT ALL ON public.daily_nudges TO service_role;
ALTER TABLE public.daily_nudges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own nudge select" ON public.daily_nudges FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own nudge insert" ON public.daily_nudges FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own nudge update" ON public.daily_nudges FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);