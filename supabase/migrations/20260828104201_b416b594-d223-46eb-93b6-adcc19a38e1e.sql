ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS end_time text,
  ADD COLUMN IF NOT EXISTS end_date date,
  ADD COLUMN IF NOT EXISTS all_day boolean NOT NULL DEFAULT false;