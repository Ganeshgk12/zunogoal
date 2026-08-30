GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.users,
  public.tasks,
  public.daily_goals,
  public.notes,
  public.focus_sessions,
  public.habits,
  public.habit_completions,
  public.badges,
  public.long_term_goals,
  public.goal_updates,
  public.monthly_templates,
  public.goal_maps,
  public.goal_map_levels,
  public.goal_map_memories,
  public.push_subscriptions
TO authenticated;

GRANT ALL ON TABLE
  public.users,
  public.tasks,
  public.daily_goals,
  public.notes,
  public.focus_sessions,
  public.habits,
  public.habit_completions,
  public.badges,
  public.long_term_goals,
  public.goal_updates,
  public.monthly_templates,
  public.goal_maps,
  public.goal_map_levels,
  public.goal_map_memories,
  public.push_subscriptions
TO service_role;