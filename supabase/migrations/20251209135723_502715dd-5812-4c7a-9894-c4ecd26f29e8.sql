-- First, drop all existing permissive policies on all tables

-- TASKS table
DROP POLICY IF EXISTS "Anyone can delete tasks" ON tasks;
DROP POLICY IF EXISTS "Anyone can insert tasks" ON tasks;
DROP POLICY IF EXISTS "Anyone can update tasks" ON tasks;
DROP POLICY IF EXISTS "Tasks are publicly readable" ON tasks;

CREATE POLICY "Users can view own tasks" ON tasks
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own tasks" ON tasks
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own tasks" ON tasks
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own tasks" ON tasks
  FOR DELETE USING (auth.uid() = user_id);

-- NOTES table
DROP POLICY IF EXISTS "Anyone can delete notes" ON notes;
DROP POLICY IF EXISTS "Anyone can insert notes" ON notes;
DROP POLICY IF EXISTS "Anyone can update notes" ON notes;
DROP POLICY IF EXISTS "Notes are publicly readable" ON notes;

CREATE POLICY "Users can view own notes" ON notes
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own notes" ON notes
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own notes" ON notes
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own notes" ON notes
  FOR DELETE USING (auth.uid() = user_id);

-- DAILY_GOALS table
DROP POLICY IF EXISTS "Anyone can delete daily goals" ON daily_goals;
DROP POLICY IF EXISTS "Anyone can insert daily goals" ON daily_goals;
DROP POLICY IF EXISTS "Anyone can update daily goals" ON daily_goals;
DROP POLICY IF EXISTS "Daily goals are publicly readable" ON daily_goals;

CREATE POLICY "Users can view own daily_goals" ON daily_goals
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own daily_goals" ON daily_goals
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own daily_goals" ON daily_goals
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own daily_goals" ON daily_goals
  FOR DELETE USING (auth.uid() = user_id);

-- HABITS table
DROP POLICY IF EXISTS "Anyone can delete habits" ON habits;
DROP POLICY IF EXISTS "Anyone can insert habits" ON habits;
DROP POLICY IF EXISTS "Habits are publicly readable" ON habits;

CREATE POLICY "Users can view own habits" ON habits
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own habits" ON habits
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own habits" ON habits
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own habits" ON habits
  FOR DELETE USING (auth.uid() = user_id);

-- HABIT_COMPLETIONS table
DROP POLICY IF EXISTS "Anyone can delete habit completions" ON habit_completions;
DROP POLICY IF EXISTS "Anyone can insert habit completions" ON habit_completions;
DROP POLICY IF EXISTS "Habit completions are publicly readable" ON habit_completions;

CREATE POLICY "Users can view own habit_completions" ON habit_completions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own habit_completions" ON habit_completions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own habit_completions" ON habit_completions
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own habit_completions" ON habit_completions
  FOR DELETE USING (auth.uid() = user_id);

-- FOCUS_SESSIONS table
DROP POLICY IF EXISTS "Anyone can insert focus sessions" ON focus_sessions;
DROP POLICY IF EXISTS "Focus sessions are publicly readable" ON focus_sessions;

CREATE POLICY "Users can view own focus_sessions" ON focus_sessions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own focus_sessions" ON focus_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own focus_sessions" ON focus_sessions
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own focus_sessions" ON focus_sessions
  FOR DELETE USING (auth.uid() = user_id);

-- BADGES table
DROP POLICY IF EXISTS "Anyone can insert badges" ON badges;
DROP POLICY IF EXISTS "Badges are publicly readable" ON badges;

CREATE POLICY "Users can view own badges" ON badges
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own badges" ON badges
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own badges" ON badges
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own badges" ON badges
  FOR DELETE USING (auth.uid() = user_id);

-- USERS table
DROP POLICY IF EXISTS "Users can insert their own record" ON users;
DROP POLICY IF EXISTS "Users can update their own record" ON users;
DROP POLICY IF EXISTS "Users table is publicly readable for username check" ON users;

CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

-- MONTHLY_TEMPLATES table
DROP POLICY IF EXISTS "Users can delete their own templates" ON monthly_templates;
DROP POLICY IF EXISTS "Users can insert their own templates" ON monthly_templates;
DROP POLICY IF EXISTS "Users can update their own templates" ON monthly_templates;
DROP POLICY IF EXISTS "Users can view their own templates" ON monthly_templates;

CREATE POLICY "Users can view own templates" ON monthly_templates
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own templates" ON monthly_templates
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own templates" ON monthly_templates
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own templates" ON monthly_templates
  FOR DELETE USING (auth.uid() = user_id);