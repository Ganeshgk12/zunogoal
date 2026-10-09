import type { Badge } from '@/types';
import gold from '@/assets/rewards/streak-gold.png.asset.json';
import emerald from '@/assets/rewards/focus-emerald.png.asset.json';
import firstStep from '@/assets/rewards/first-step.png';
import weekWarrior from '@/assets/rewards/week-warrior.png';
import noteTaker from '@/assets/rewards/note-taker.png';
import goalCrusher from '@/assets/rewards/goal-crusher.png';
import earlyBird from '@/assets/rewards/early-bird.png';
import nightOwl from '@/assets/rewards/night-owl.png';

export const badgeCatalog: { type: Badge['type']; label: string; category: string; image: string; tone: string; description: string }[] = [
  { type: 'monthly_streak', label: 'Monthly Champion', category: 'Gold • Consistency', image: gold.url, tone: 'gold', description: 'Complete at least one task every day for an entire calendar month.' },
  { type: 'focus_master', label: 'Focus Master', category: 'Emerald • Focus', image: emerald.url, tone: 'emerald', description: 'Complete 10 focus sessions.' },
  { type: 'first_task', label: 'First Step', category: 'Diamond • Milestone', image: firstStep, tone: 'diamond', description: 'Complete your first task.' },
  { type: 'weekly_streak', label: 'Week Warrior', category: 'Bronze • Consistency', image: weekWarrior, tone: 'bronze', description: 'Build a streak of 7 consecutive days with completed tasks.' },
  { type: 'note_taker', label: 'Note Taker', category: 'Sapphire • Creativity', image: noteTaker, tone: 'sapphire', description: 'Create 5 notes.' },
  { type: 'all_goals', label: 'Goal Crusher', category: 'Teal • Goals', image: goalCrusher, tone: 'teal', description: 'Complete every daily goal on a day with at least one goal.' },
  { type: 'early_bird', label: 'Early Bird', category: 'Gold • Momentum', image: earlyBird, tone: 'gold', description: 'Complete a task before 8 AM.' },
  { type: 'night_owl', label: 'Night Owl', category: 'Amethyst • Momentum', image: nightOwl, tone: 'amethyst', description: 'Complete a task after 10 PM.' },
];