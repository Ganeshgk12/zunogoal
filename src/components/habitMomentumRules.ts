import { format, subDays } from 'date-fns';
import type { Habit, HabitCompletion } from '@/types';

export function getHabitMomentum(habits: Habit[], completions: HabitCompletion[], today: Date) {
  const ids = new Set(habits.map(habit => habit.id));
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = subDays(today, 6 - index);
    const key = format(date, 'yyyy-MM-dd');
    const completedIds = new Set(completions.filter(item => item.date === key && ids.has(item.habitId)).map(item => item.habitId));
    return { date, key, count: completedIds.size };
  });
  const todayKey = format(today, 'yyyy-MM-dd');
  const completedToday = new Set(completions.filter(item => item.date === todayKey && ids.has(item.habitId)).map(item => item.habitId));
  const pending = habits.filter(habit => !completedToday.has(habit.id));
  return { days, pending, completedCount: completedToday.size };
}