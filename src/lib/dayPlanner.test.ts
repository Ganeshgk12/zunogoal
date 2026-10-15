import { describe, expect, it } from 'bun:test';
import { planDay } from './dayPlanner';
import type { Task } from '@/types';

const t = (id: string, p: Task['priority'], extra: Partial<Task> = {}): Task => ({
  id, userId: 'u', title: id, date: '2026-10-15', completed: false, priority: p, createdAt: id, ...extra,
});

describe('planDay', () => {
  it('schedules high priority first from 9:00', () => {
    const { planned } = planDay([t('a', 'low'), t('b', 'high')], '2026-10-15', null);
    expect(planned[0].task.id).toBe('b');
    expect(planned[0].time).toBe('09:00');
    expect(planned[0].endTime).toBe('10:00');
  });
  it('skips around existing timed tasks', () => {
    const { planned } = planDay([t('x', 'low', { time: '09:00', endTime: '10:00' }), t('a', 'low')], '2026-10-15', null);
    expect(planned[0].time).toBe('10:10');
  });
  it('never plans before now', () => {
    const { planned } = planDay([t('a', 'low')], '2026-10-15', 14 * 60 + 7);
    expect(planned[0].time).toBe('14:15');
  });
  it('leaves tasks unplaced after 21:00', () => {
    const { unplaced } = planDay([t('a', 'high')], '2026-10-15', 20 * 60 + 30);
    expect(unplaced).toHaveLength(1);
  });
});
