/// <reference types="node" />
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { getNewAchievementProgress, newAchievementRules, type AchievementInput } from './achievementRules';
import type { Task } from '@/types';

const task = (i: number): Task => ({ id: String(i), userId: 'me', title: 'Task', date: '2026-10-09', createdAt: '2026-10-09', completed: true, priority: 'medium' });
const empty = (): AchievementInput => ({ userId: 'me', tasks: [], focusSessions: [], notes: [], dailyGoals: [], habitCompletions: [], longestStreak: 0 });
function fixture(metric: string, amount: number): AchievementInput {
  const input = empty();
  if (metric === 'tasks') input.tasks = Array.from({ length: amount }, (_, i) => task(i));
  if (metric === 'priority') input.tasks = Array.from({ length: amount }, (_, i) => ({ ...task(i), priority: 'high' as const }));
  if (metric === 'sessions') input.focusSessions = Array.from({ length: amount }, (_, i) => ({ id: String(i), userId: 'me', duration: 60, completedAt: '2026-10-09' }));
  if (metric === 'minutes') input.focusSessions = [{ id: 's', userId: 'me', duration: amount * 60, completedAt: '2026-10-09' }];
  if (metric === 'notes') input.notes = Array.from({ length: amount }, (_, i) => ({ id: String(i), userId: 'me', content: 'Note', color: 'lavender', pinned: false, createdAt: '', updatedAt: '' }));
  if (metric === 'streak') input.longestStreak = amount;
  if (metric === 'goals') input.dailyGoals = Array.from({ length: amount }, (_, i) => ({ id: String(i), userId: 'me', text: 'Goal', completed: true, date: '2026-10-09' }));
  if (metric === 'habits') input.habitCompletions = Array.from({ length: amount }, (_, i) => ({ id: String(i), userId: 'me', habitId: String(i), date: '2026-10-09', completedAt: '' }));
  if (metric === 'team') input.tasks = Array.from({ length: amount }, (_, i) => ({ ...task(i), participants: [{ userId: 'me', name: 'Me' }, { userId: 'friend', name: 'Friend' }] }));
  return input;
}

describe('collectible achievement thresholds', () => {
  // Concrete thresholds ensure a changed rule cannot silently pass its own test.
  const thresholds = [10, 25, 100, 25, 600, 25, 14, 50, 30, 5, 250, 30, 3000, 50, 200, 25];
  newAchievementRules.forEach((rule, i) => {
    test(rule.type, () => {
      const target = thresholds[i];
      const below = getNewAchievementProgress(fixture(rule.metric, target - 1)).find(r => r.type === rule.type);
      const met = getNewAchievementProgress(fixture(rule.metric, target)).find(r => r.type === rule.type);
      assert.equal(below?.eligible, false);
      assert.equal(met?.target, target);
      assert.equal(met?.eligible, true);
      assert.equal(met?.current, target);
    });
  });
  test('other users, unchecked tasks and duplicate habit days do not count', () => {
    const input = fixture('tasks', 10);
    input.tasks[0].completed = false;
    input.tasks[1].userId = 'other';
    assert.equal(getNewAchievementProgress(input).find(r => r.type === 'task_ten')?.current, 8);
    const habits = fixture('habits', 29);
    habits.habitCompletions.push({ ...habits.habitCompletions[0], id: 'duplicate' });
    assert.equal(getNewAchievementProgress(habits).find(r => r.type === 'habit_thirty')?.eligible, false);
  });
  test('combined tasks require accepted participants and include invitees', () => {
    const input = fixture('team', 5);
    input.tasks.forEach(t => { t.userId = 'friend'; });
    assert.equal(getNewAchievementProgress(input).find(r => r.type === 'team_five')?.eligible, true);
    input.tasks[0].participants = [{ userId: 'me', name: 'Me' }];
    assert.equal(getNewAchievementProgress(input).find(r => r.type === 'team_five')?.eligible, false);
  });
});
test('priority powerhouse ignores medium-priority tasks', () => {
  const input = fixture('priority', 49);
  input.tasks.push(task(99));
  assert.equal(getNewAchievementProgress(input).find(r => r.type === 'priority_power')?.eligible, false);
});
