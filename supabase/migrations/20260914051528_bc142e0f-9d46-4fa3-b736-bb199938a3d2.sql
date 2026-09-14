ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS tone_type text NOT NULL DEFAULT 'default',
  ADD COLUMN IF NOT EXISTS voice_message text,
  ADD COLUMN IF NOT EXISTS voice_gender text,
  ADD COLUMN IF NOT EXISTS tone_audio_url text;

ALTER TABLE public.tasks
  ADD CONSTRAINT tasks_tone_type_check CHECK (tone_type IN ('default','voice'));

ALTER TABLE public.tasks
  ADD CONSTRAINT tasks_voice_gender_check CHECK (voice_gender IS NULL OR voice_gender IN ('male','female'));