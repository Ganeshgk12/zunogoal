import type { Task } from '@/types';

export const PLANNER_DAY_START = 9 * 60;
export const PLANNER_DAY_END = 21 * 60;
export const PRIORITY_MINUTES: Record<Task['priority'], number> = { high: 60, medium: 45, low: 30 };
const PRIORITY_RANK: Record<Task['priority'], number> = { high: 0, medium: 1, low: 2 };
const GAP = 10;

const toMin = (t?: string) => {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};
export const fromMin = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export interface PlannedSlot { task: Task; time: string; endTime: string }

/** Places unscheduled, unfinished tasks for a day into free slots, highest priority first. */
export function planDay(tasks: Task[], date: string, nowMinutes: number | null): { planned: PlannedSlot[]; unplaced: Task[] } {
  const dayTasks = tasks.filter((t) => t.date === date && !t.isShared);
  const busy = dayTasks
    .map((t) => ({ s: toMin(t.time), e: toMin(t.endTime) }))
    .filter((b): b is { s: number; e: number } => b.s !== null)
    .map((b) => ({ s: b.s, e: b.e !== null && b.e > b.s ? b.e : b.s + 30 }));

  const pending = dayTasks
    .filter((t) => !t.completed && !t.allDay && !t.time)
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.createdAt.localeCompare(b.createdAt));

  let cursor = PLANNER_DAY_START;
  if (nowMinutes !== null) cursor = Math.max(cursor, Math.ceil(nowMinutes / 15) * 15);

  const planned: PlannedSlot[] = [];
  const unplaced: Task[] = [];
  for (const task of pending) {
    const len = PRIORITY_MINUTES[task.priority];
    let start = cursor;
    let moved = true;
    while (moved) {
      moved = false;
      for (const b of busy) {
        if (start < b.e + GAP && start + len + GAP > b.s) {
          start = Math.ceil((b.e + GAP) / 5) * 5;
          moved = true;
        }
      }
    }
    if (start + len > PLANNER_DAY_END) { unplaced.push(task); continue; }
    planned.push({ task, time: fromMin(start), endTime: fromMin(start + len) });
    busy.push({ s: start, e: start + len });
    cursor = start + len + GAP;
  }
  return { planned, unplaced };
}
