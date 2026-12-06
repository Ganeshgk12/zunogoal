export type VisualTheme = 'default' | 'mono' | 'golden';
export type HapticIntensity = 'off' | 'light' | 'medium' | 'strong';

export interface User {
  id: string;
  name: string;
  createdAt: string;
  theme: 'light' | 'dark' | 'system';
  todaysFocus: string;
  clockWidget?: ClockWidgetSettings;
  visualTheme?: VisualTheme;
  hapticIntensity?: HapticIntensity;
  avatar?: string;
  bio?: string;
  email?: string;
  whatsapp?: string;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm start time (optional)
  endTime?: string; // HH:mm end time (optional)
  endDate?: string; // YYYY-MM-DD (optional, for multi-day / timeline items)
  allDay?: boolean;
  autoComplete?: boolean;
  reminderType?: 'start' | 'end' | null;
  reminderMinutes?: number | null;
  reminderAt?: string | null;
  toneType?: 'default' | 'voice';
  voiceMessage?: string | null;
  voiceGender?: 'male' | 'female' | null;
  toneAudioUrl?: string | null;
  completed: boolean;

  priority: 'low' | 'medium' | 'high';
  color?: string;
  tag?: string;
  createdAt: string;
  completedAt?: string;
  /** True when this task belongs to someone else and was shared with you. */
  isShared?: boolean;
  /** Creator and accepted invitees shown on combined tasks. */
  participants?: TaskParticipant[];
}

export interface TaskParticipant {
  userId: string;
  name: string;
  avatar?: string | null;
}

export interface DailyGoal {
  id: string;
  userId: string;
  text: string;
  completed: boolean;
  date: string;
}

export type NoteColor = 'lavender' | 'rose' | 'peach' | 'amber' | 'sky' | 'blue' | 'slate' | 'graphite';

export interface Note {
  id: string;
  userId: string;
  content: string;
  pinned: boolean;
  color: NoteColor;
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
  type: 'monthly_streak' | 'weekly_streak' | 'first_task' | 'focus_master' | 'note_taker' | 'all_goals' | 'early_bird' | 'night_owl' | import('@/components/Rewards/achievementRules').NewAchievementType;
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

export type ViewType = 'calendar' | 'timeline' | 'tasks' | 'focus' | 'notes' | 'stats' | 'settings' | 'habits' | 'pomodoro' | 'quotes' | 'map' | 'templates' | 'stickies' | 'review';

export const TASK_COLORS: string[] = [
  '#007AFF', // iOS Blue
  '#34C759', // iOS Green
  '#FF9500', // iOS Orange
  '#AF52DE', // iOS Purple
  '#FF2D55', // iOS Pink
  '#5AC8FA', // iOS Teal
  '#FF3B30', // iOS Red
  '#FFCC00', // iOS Yellow
];

/**
 * Deterministic, rotating color assignment.
 * Colors are picked from the palette by rotation so consecutive tasks never
 * land on the same (or a visually adjacent) hue.
 */
export function pickTaskColor(index: number, avoid?: string | null): string {
  const step = 3; // co-prime-ish stride through the palette for maximum contrast
  let i = ((index * step) % TASK_COLORS.length + TASK_COLORS.length) % TASK_COLORS.length;
  if (avoid && TASK_COLORS[i] === avoid) {
    i = (i + 1) % TASK_COLORS.length;
  }
  return TASK_COLORS[i];
}


export const HABIT_ICONS = [
  '💧', '🏃', '📚', '🧘', '💪', '🥗', '💤', '🎯', '✍️', '🧠', '🎨', '🎵'
];

export const PRIORITY_COLORS = {
  low: '#34C759',
  medium: '#FF9500',
  high: '#FF3B30',
} as const;

export const VISUAL_THEMES: { id: VisualTheme; name: string; description: string }[] = [
  { id: 'default', name: 'Classic', description: 'Clean macOS-inspired design' },
  { id: 'mono', name: 'Mono', description: 'Minimal black & white iOS style' },
  { id: 'golden', name: 'Golden White', description: 'Light gold & white' },
];

export const HAPTIC_OPTIONS: { id: HapticIntensity; name: string; duration: number }[] = [
  { id: 'off', name: 'Off', duration: 0 },
  { id: 'light', name: 'Light', duration: 5 },
  { id: 'medium', name: 'Medium', duration: 15 },
  { id: 'strong', name: 'Strong', duration: 30 },
];
