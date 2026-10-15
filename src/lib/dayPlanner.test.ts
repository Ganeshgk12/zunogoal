import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planDay } from './dayPlanner';
import type { Task } from '@/types';

const t = (id: string, p: Task['priority'], extra: Partial<Task> = {}): Task => ({
  id, userId: 'u', title: id, date: '2026-10-15', completed: false, priority: p, createdAt: id, ...extra,
});

test('schedules high priority first from 9:00', () => {
  const { planned } = planDay([t('a', 'low'), t('b', 'high')], '2026-10-15', null);
  assert.equal(planned[0].task.id, 'b');
  assert.equal(planned[0].time, '09:00');
  assert.equal(planned[0].endTime, '10:00');
});
test('skips around existing timed tasks', () => {
  const { planned } = planDay([t('x', 'low', { time: '09:00', endTime: '10:00' }), t('a', 'low')], '2026-10-15', null);
  assert.equal(planned[0].time, '10:10');
});
test('never plans before now', () => {
  const { planned } = planDay([t('a', 'low')], '2026-10-15', 14 * 60 + 7);
  assert.equal(planned[0].time, '14:15');
});
test('leaves tasks unplaced after 21:00', () => {
  const { unplaced } = planDay([t('a', 'high')], '2026-10-15', 20 * 60 + 30);
  assert.equal(unplaced.length, 1);
});
