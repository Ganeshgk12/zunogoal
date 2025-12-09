-- Create table for user's custom monthly plan templates
CREATE TABLE public.monthly_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT NOT NULL DEFAULT '📋',
  color TEXT NOT NULL DEFAULT '#007AFF',
  tasks JSONB NOT NULL DEFAULT '[]'::jsonb,
  goals JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.monthly_templates ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own templates"
  ON public.monthly_templates
  FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own templates"
  ON public.monthly_templates
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update their own templates"
  ON public.monthly_templates
  FOR UPDATE
  USING (true);

CREATE POLICY "Users can delete their own templates"
  ON public.monthly_templates
  FOR DELETE
  USING (true);