ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS alert_at timestamptz,
  ADD COLUMN IF NOT EXISTS alert_sent_at timestamptz;

CREATE INDEX IF NOT EXISTS tasks_alert_due_idx
  ON public.tasks (alert_at)
  WHERE alert_at IS NOT NULL AND alert_sent_at IS NULL;