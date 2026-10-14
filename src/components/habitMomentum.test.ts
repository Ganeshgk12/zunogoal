import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getHabitMomentum } from './habitMomentumRules';
import type { Habit, HabitCompletion } from '@/types';

const habits: Habit[] = [{ id: 'water', userId: 'me', name: 'Water', icon: '💧', color: '', frequency: 'daily', createdAt: '' }];
const completion = (id: string, date: string, habitId = 'water'): HabitCompletion => ({ id, date, habitId, userId: 'me', completedAt: '' });
test('check-in only counts today and suggests an unfinished habit', () => {
  const result = getHabitMomentum(habits, [completion('yesterday', '2026-10-13')], new Date(2026, 9, 14));
  assert.equal(result.completedCount, 0);
  assert.equal(result.pending[0]?.id, 'water');
  assert.equal(result.days[0].key, '2026-10-08');
  assert.equal(result.days[5].count, 1);
  assert.equal(result.days[6].count, 0);
});
test('duplicate and removed habit records do not inflate progress', () => {
  const result = getHabitMomentum(habits, [completion('one', '2026-10-14'), completion('two', '2026-10-14'), completion('other', '2026-10-14', 'removed')], new Date(2026, 9, 14));
  assert.equal(result.completedCount, 1);
  assert.equal(result.pending.length, 0);
  assert.equal(result.days[6].count, 1);
});