-- Applied to the Neon database on 2027-01-02.
--
-- Every table is read by owner, both by the app and by the access rules, but only the primary keys
-- were indexed. The last statement also stops one habit from being marked twice on the same day;
-- it fails safely, changing nothing, if such duplicates exist (there were none on 2027-01-02).
-- To undo: DROP INDEX public.<name>.
CREATE INDEX IF NOT EXISTS tasks_user_date_idx ON public.tasks (user_id, date);
CREATE INDEX IF NOT EXISTS tasks_auto_complete_idx ON public.tasks (date) WHERE auto_complete AND completed IS NOT TRUE;
CREATE INDEX IF NOT EXISTS daily_goals_user_idx ON public.daily_goals (user_id);
CREATE INDEX IF NOT EXISTS notes_user_idx ON public.notes (user_id);
CREATE INDEX IF NOT EXISTS focus_sessions_user_idx ON public.focus_sessions (user_id);
CREATE INDEX IF NOT EXISTS habits_user_idx ON public.habits (user_id);
CREATE INDEX IF NOT EXISTS habit_completions_user_idx ON public.habit_completions (user_id);
CREATE INDEX IF NOT EXISTS badges_user_idx ON public.badges (user_id);
CREATE INDEX IF NOT EXISTS long_term_goals_user_idx ON public.long_term_goals (user_id);
CREATE INDEX IF NOT EXISTS goal_updates_user_idx ON public.goal_updates (user_id);
CREATE INDEX IF NOT EXISTS goal_updates_goal_idx ON public.goal_updates (goal_id);
CREATE INDEX IF NOT EXISTS monthly_templates_user_idx ON public.monthly_templates (user_id);
CREATE INDEX IF NOT EXISTS goal_maps_user_idx ON public.goal_maps (user_id);
CREATE INDEX IF NOT EXISTS goal_map_levels_map_idx ON public.goal_map_levels (map_id);
CREATE INDEX IF NOT EXISTS goal_map_memories_user_idx ON public.goal_map_memories (user_id);
CREATE INDEX IF NOT EXISTS sticky_notes_user_idx ON public.sticky_notes (user_id);
CREATE INDEX IF NOT EXISTS dashboard_stickers_user_idx ON public.dashboard_stickers (user_id);
CREATE INDEX IF NOT EXISTS push_subscriptions_user_idx ON public.push_subscriptions (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS habit_completions_habit_date_key ON public.habit_completions (habit_id, date);
