import type { Task, FocusSession, Note, DailyGoal, HabitCompletion } from '@/types';

export const newAchievementRules = [
  { type: 'task_ten', label: 'Getting Things Done', target: 10, unit: 'tasks completed', metric: 'tasks' },
  { type: 'task_twenty_five', label: 'Momentum Maker', target: 25, unit: 'tasks completed', metric: 'tasks' },
  { type: 'task_century', label: 'Century Champion', target: 100, unit: 'tasks completed', metric: 'tasks' },
  { type: 'focus_veteran', label: 'Focus Veteran', target: 25, unit: 'focus sessions', metric: 'sessions' },
  { type: 'focus_marathon', label: 'Deep Work Star', target: 600, unit: 'focus minutes', metric: 'minutes' },
  { type: 'idea_library', label: 'Idea Library', target: 25, unit: 'notes created', metric: 'notes' },
  { type: 'fortnight_streak', label: 'Summit Seeker', target: 14, unit: 'consecutive days', metric: 'streak' },
  { type: 'goal_fifty', label: 'Goal Getter', target: 50, unit: 'daily goals completed', metric: 'goals' },
  { type: 'habit_thirty', label: 'Habit Builder', target: 30, unit: 'habit check-ins', metric: 'habits' },
  { type: 'team_five', label: 'Better Together', target: 5, unit: 'combined tasks completed', metric: 'team' },
  { type: 'task_legend', label: 'Task Legend', target: 250, unit: 'tasks completed', metric: 'tasks' },
  { type: 'streak_inferno', label: 'Unbroken Flame', target: 30, unit: 'consecutive days', metric: 'streak' },
  { type: 'focus_timeless', label: 'Timeless Focus', target: 3000, unit: 'focus minutes', metric: 'minutes' },
  { type: 'priority_power', label: 'Priority Powerhouse', target: 50, unit: 'high-priority tasks completed', metric: 'priority' },
  { type: 'habit_evergreen', label: 'Evergreen Habits', target: 200, unit: 'habit check-ins', metric: 'habits' },
  { type: 'team_alliance', label: 'Grand Alliance', target: 25, unit: 'combined tasks completed', metric: 'team' },
] as const;

export type NewAchievementType = typeof newAchievementRules[number]['type'];
export interface AchievementInput {
  userId: string;
  tasks: Task[];
  focusSessions: FocusSession[];
  notes: Note[];
  dailyGoals: DailyGoal[];
  habitCompletions: HabitCompletion[];
  longestStreak: number;
}

/** Shared source of truth for progress and eligibility; saved records decide unlocked state. */
export function getNewAchievementProgress(input: AchievementInput) {
  const ownCompleted = input.tasks.filter(t => t.userId === input.userId && t.completed);
  const sessions = input.focusSessions.filter(s => s.userId === input.userId);
  const metrics = {
    tasks: ownCompleted.length,
    priority: ownCompleted.filter(t => t.priority === 'high').length,
    sessions: sessions.length,
    minutes: sessions.reduce((sum, s) => sum + Math.max(0, s.duration), 0) / 60,
    notes: input.notes.filter(n => n.userId === input.userId).length,
    streak: input.longestStreak,
    goals: input.dailyGoals.filter(g => g.userId === input.userId && g.completed).length,
    habits: new Set(input.habitCompletions.filter(c => c.userId === input.userId).map(c => `${c.habitId}:${c.date}`)).size,
    team: input.tasks.filter(t => t.completed && (t.userId === input.userId || t.participants?.some(p => p.userId === input.userId)) && (t.participants?.length ?? 0) > 1).length,
  };
  return newAchievementRules.map(rule => ({
    ...rule,
    current: Math.min(rule.target, metrics[rule.metric]),
    eligible: metrics[rule.metric] >= rule.target,
  }));
}