-- Create users table (public usernames must be unique)
CREATE TABLE public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  theme TEXT DEFAULT 'system',
  todays_focus TEXT DEFAULT '',
  clock_widget_enabled BOOLEAN DEFAULT true,
  clock_widget_type TEXT DEFAULT 'digital',
  clock_widget_style TEXT DEFAULT 'modern',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create tasks table
CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  date TEXT NOT NULL,
  completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  priority TEXT DEFAULT 'medium',
  color TEXT,
  tag TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create daily_goals table
CREATE TABLE public.daily_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  text TEXT NOT NULL,
  completed BOOLEAN DEFAULT false,
  date TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create notes table
CREATE TABLE public.notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  pinned BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create focus_sessions table
CREATE TABLE public.focus_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  duration INTEGER NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create habits table
CREATE TABLE public.habits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  frequency TEXT DEFAULT 'daily',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create habit_completions table
CREATE TABLE public.habit_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id UUID REFERENCES public.habits(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  date TEXT NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  UNIQUE(habit_id, date)
);

-- Create badges table
CREATE TABLE public.badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL,
  month TEXT,
  earned_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.focus_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;

-- Since we're using anonymous username-based system (no auth), 
-- we need policies that allow public access to user's own data
-- The app will filter by user_id in queries

CREATE POLICY "Users table is publicly readable for username check" 
ON public.users FOR SELECT 
USING (true);

CREATE POLICY "Users can insert their own record" 
ON public.users FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Users can update their own record" 
ON public.users FOR UPDATE 
USING (true);

-- Tasks policies
CREATE POLICY "Tasks are publicly readable" 
ON public.tasks FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert tasks" 
ON public.tasks FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can update tasks" 
ON public.tasks FOR UPDATE 
USING (true);

CREATE POLICY "Anyone can delete tasks" 
ON public.tasks FOR DELETE 
USING (true);

-- Daily goals policies
CREATE POLICY "Daily goals are publicly readable" 
ON public.daily_goals FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert daily goals" 
ON public.daily_goals FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can update daily goals" 
ON public.daily_goals FOR UPDATE 
USING (true);

CREATE POLICY "Anyone can delete daily goals" 
ON public.daily_goals FOR DELETE 
USING (true);

-- Notes policies
CREATE POLICY "Notes are publicly readable" 
ON public.notes FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert notes" 
ON public.notes FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can update notes" 
ON public.notes FOR UPDATE 
USING (true);

CREATE POLICY "Anyone can delete notes" 
ON public.notes FOR DELETE 
USING (true);

-- Focus sessions policies
CREATE POLICY "Focus sessions are publicly readable" 
ON public.focus_sessions FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert focus sessions" 
ON public.focus_sessions FOR INSERT 
WITH CHECK (true);

-- Habits policies
CREATE POLICY "Habits are publicly readable" 
ON public.habits FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert habits" 
ON public.habits FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can delete habits" 
ON public.habits FOR DELETE 
USING (true);

-- Habit completions policies
CREATE POLICY "Habit completions are publicly readable" 
ON public.habit_completions FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert habit completions" 
ON public.habit_completions FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can delete habit completions" 
ON public.habit_completions FOR DELETE 
USING (true);

-- Badges policies
CREATE POLICY "Badges are publicly readable" 
ON public.badges FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert badges" 
ON public.badges FOR INSERT 
WITH CHECK (true);