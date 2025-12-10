-- Create long_term_goals table
CREATE TABLE public.long_term_goals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- 'active', 'completed', 'partially_completed'
  completion_percentage INTEGER DEFAULT 0,
  badge_earned BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create goal_updates table for tracking weekly progress updates
CREATE TABLE public.goal_updates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id UUID NOT NULL REFERENCES public.long_term_goals(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  update_date TEXT NOT NULL, -- The date when update is due
  update_text TEXT, -- What the user did
  is_completed BOOLEAN DEFAULT false, -- If they submitted an update
  is_locked BOOLEAN DEFAULT false, -- If the date passed without update
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.long_term_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_updates ENABLE ROW LEVEL SECURITY;

-- RLS policies for long_term_goals
CREATE POLICY "Users can view own long_term_goals" 
ON public.long_term_goals 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own long_term_goals" 
ON public.long_term_goals 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own long_term_goals" 
ON public.long_term_goals 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own long_term_goals" 
ON public.long_term_goals 
FOR DELETE 
USING (auth.uid() = user_id);

-- RLS policies for goal_updates
CREATE POLICY "Users can view own goal_updates" 
ON public.goal_updates 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own goal_updates" 
ON public.goal_updates 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own goal_updates" 
ON public.goal_updates 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own goal_updates" 
ON public.goal_updates 
FOR DELETE 
USING (auth.uid() = user_id);