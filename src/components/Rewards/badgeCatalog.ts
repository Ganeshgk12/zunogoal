import type { Badge } from '@/types';
import gold from '@/assets/rewards/streak-gold.png.asset.json';
import emerald from '@/assets/rewards/focus-emerald.png.asset.json';
import firstStep from '@/assets/rewards/first-step.webp';
import weekWarrior from '@/assets/rewards/week-warrior.webp';
import noteTaker from '@/assets/rewards/note-taker.webp';
import goalCrusher from '@/assets/rewards/goal-crusher.webp';
import earlyBird from '@/assets/rewards/early-bird.webp';
import nightOwl from '@/assets/rewards/night-owl.webp';
import taskTen from '@/assets/rewards/task-ten.webp';
import taskTwentyFive from '@/assets/rewards/task-twenty-five.webp';
import taskCentury from '@/assets/rewards/task-century.webp';
import focusVeteran from '@/assets/rewards/focus-veteran.webp';
import focusMarathon from '@/assets/rewards/focus-marathon.webp';
import ideaLibrary from '@/assets/rewards/idea-library.webp';
import fortnightStreak from '@/assets/rewards/fortnight-streak.webp';
import goalFifty from '@/assets/rewards/goal-fifty.webp';
import habitThirty from '@/assets/rewards/habit-thirty.webp';
import teamFive from '@/assets/rewards/team-five.webp';
import taskLegend from '@/assets/rewards/task-legend.png.asset.json';
import streakInferno from '@/assets/rewards/streak-inferno.png.asset.json';
import focusTimeless from '@/assets/rewards/focus-timeless.png.asset.json';
import priorityPower from '@/assets/rewards/priority-power.png.asset.json';
import habitEvergreen from '@/assets/rewards/habit-evergreen.png.asset.json';
import teamAlliance from '@/assets/rewards/team-alliance.png.asset.json';
import { newAchievementRules } from './achievementRules';

const newArtwork = [taskTen, taskTwentyFive, taskCentury, focusVeteran, focusMarathon, ideaLibrary, fortnightStreak, goalFifty, habitThirty, teamFive, taskLegend.url, streakInferno.url, focusTimeless.url, priorityPower.url, habitEvergreen.url, teamAlliance.url];
const newTones = ['diamond', 'amethyst', 'gold', 'diamond', 'amethyst', 'sapphire', 'emerald', 'amethyst', 'teal', 'gold', 'gold', 'bronze', 'sapphire', 'amethyst', 'emerald', 'teal'];
const newDescriptions = [
  'Complete 10 tasks.', 'Complete 25 tasks.', 'Complete 100 tasks.',
  'Complete 25 focus sessions.', 'Accumulate 10 hours of focus time.',
  'Create 25 notes.', 'Build a streak of 14 consecutive days with completed tasks.',
  'Complete 50 daily goals.', 'Log 30 habit check-ins, each on a distinct habit and day.',
  'Complete 5 combined tasks with an accepted participant.',
  'Complete 250 tasks.', 'Build a streak of 30 consecutive days with completed tasks.',
  'Accumulate 50 hours of focus time.', 'Complete 50 high-priority tasks.',
  'Log 200 habit check-ins, each on a distinct habit and day.', 'Complete 25 combined tasks with an accepted participant.',
];

export const badgeCatalog: { type: Badge['type']; label: string; category: string; image: string; tone: string; description: string }[] = [
  { type: 'monthly_streak', label: 'Monthly Champion', category: 'Gold • Consistency', image: gold.url, tone: 'gold', description: 'Complete at least one task every day for an entire calendar month.' },
  { type: 'focus_master', label: 'Focus Master', category: 'Emerald • Focus', image: emerald.url, tone: 'emerald', description: 'Complete 10 focus sessions.' },
  { type: 'first_task', label: 'First Step', category: 'Diamond • Milestone', image: firstStep, tone: 'diamond', description: 'Complete your first task.' },
  { type: 'weekly_streak', label: 'Week Warrior', category: 'Bronze • Consistency', image: weekWarrior, tone: 'bronze', description: 'Build a streak of 7 consecutive days with completed tasks.' },
  { type: 'note_taker', label: 'Note Taker', category: 'Sapphire • Creativity', image: noteTaker, tone: 'sapphire', description: 'Create 5 notes.' },
  { type: 'all_goals', label: 'Goal Crusher', category: 'Teal • Goals', image: goalCrusher, tone: 'teal', description: 'Complete every daily goal on a day with at least one goal.' },
  { type: 'early_bird', label: 'Early Bird', category: 'Gold • Momentum', image: earlyBird, tone: 'gold', description: 'Complete a task before 8 AM.' },
  { type: 'night_owl', label: 'Night Owl', category: 'Amethyst • Momentum', image: nightOwl, tone: 'amethyst', description: 'Complete a task after 10 PM.' },
  ...newAchievementRules.map((rule, i) => ({ type: rule.type, label: rule.label, category: i >= 10 ? 'Legendary • Challenge' : 'Enamel • Milestone', image: newArtwork[i], tone: newTones[i], description: newDescriptions[i] })),
];