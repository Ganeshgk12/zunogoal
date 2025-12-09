export interface User {
  id: string;
  name: string;
  createdAt: string;
  theme: 'light' | 'dark' | 'system';
  todaysFocus: string;
  clockWidget?: ClockWidgetSettings;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  color?: string;
  tag?: string;
  createdAt: string;
  completedAt?: string;
}

export interface DailyGoal {
  id: string;
  userId: string;
  text: string;
  completed: boolean;
  date: string;
}

export interface Note {
  id: string;
  userId: string;
  content: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FocusSession {
  id: string;
  userId: string;
  taskId?: string;
  duration: number; // in seconds
  completedAt: string;
}

export interface Badge {
  id: string;
  userId: string;
  type: 'monthly_streak' | 'weekly_streak' | 'first_task' | 'focus_master' | 'note_taker' | 'all_goals' | 'early_bird' | 'night_owl';
  earnedAt: string;
  month?: string; // For monthly badges, e.g., "2024-01"
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
}

export interface Habit {
  id: string;
  userId: string;
  name: string;
  icon: string;
  color: string;
  frequency: 'daily' | 'weekly';
  createdAt: string;
}

export interface HabitCompletion {
  id: string;
  habitId: string;
  userId: string;
  date: string;
  completedAt: string;
}

export interface ClockWidgetSettings {
  enabled: boolean;
  type: 'digital' | 'analog';
  style: 'minimal' | 'classic' | 'modern' | 'neon' | 'retro';
}

export type ViewType = 'calendar' | 'tasks' | 'focus' | 'notes' | 'stats' | 'settings' | 'habits' | 'pomodoro' | 'quotes';

export const TASK_COLORS: string[] = [
  '#007AFF', // iOS Blue
  '#34C759', // iOS Green
  '#FF9500', // iOS Orange
  '#FF3B30', // iOS Red
  '#AF52DE', // iOS Purple
  '#FF2D55', // iOS Pink
  '#FFCC00', // iOS Yellow
  '#5AC8FA', // iOS Teal
];

export const HABIT_ICONS = [
  '💧', '🏃', '📚', '🧘', '💪', '🥗', '💤', '🎯', '✍️', '🧠', '🎨', '🎵'
];

export const PRIORITY_COLORS = {
  low: '#34C759',
  medium: '#FF9500',
  high: '#FF3B30',
} as const;