import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOver, localEnd, type AutoTask } from './autoComplete';

const task = (extra: Partial<AutoTask>): AutoTask => ({
  date: '2026-12-31', end_date: null, time: null, end_time: null, all_day: false, ...extra,
});

test('the end follows the same rules as the app', () => {
  assert.equal(localEnd(task({ time: '07:00', end_time: '07:30' })), '2026-12-31T07:30');
  assert.equal(localEnd(task({ time: '23:30' })), '2027-01-01T00:30');
  assert.equal(localEnd(task({ time: '22:00', end_time: '01:00' })), '2027-01-01T01:00');
  assert.equal(localEnd(task({ all_day: true, time: '07:00' })), '2027-01-01T00:00');
  assert.equal(localEnd(task({})), '2027-01-01T00:00');
  assert.equal(localEnd(task({ time: '22:00', end_time: '01:00', end_date: '2027-01-02' })), '2027-01-02T01:00');
});

test('a task is over at its end, not before', () => {
  const t = task({ time: '07:00', end_time: '07:30' });
  assert.equal(isOver(t, '2026-12-31T07:29'), false);
  assert.equal(isOver(t, '2026-12-31T07:30'), true);
});

test('unusable dates and times are never completed', () => {
  for (const t of [task({ date: 'soon' }), task({ time: 'noon' })]) assert.equal(isOver(t, '2099-01-01T00:00'), false);
});
