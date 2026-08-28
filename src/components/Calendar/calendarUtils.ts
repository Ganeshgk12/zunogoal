import type { Task } from '@/types';

export const START_HOUR = 6;
export const END_HOUR = 23;
export const SLOT_HEIGHT = 60; // px per hour

export const HOURS = Array.from(
  { length: END_HOUR - START_HOUR + 1 },
  (_, i) => START_HOUR + i
);

export function hourLabel(h: number) {
  const suffix = h < 12 ? 'AM' : 'PM';
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display} ${suffix}`;
}

export function toMinutes(value?: string | null): number | null {
  if (!value) return null;
  const [h, m] = value.split(':').map(Number);
  if (Number.isNaN(h)) return null;
  return h * 60 + (m || 0);
}

export function formatTimeLabel(value?: string | null) {
  const mins = toMinutes(value);
  if (mins === null) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const suffix = h < 12 ? 'AM' : 'PM';
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** A task is all-day when explicitly flagged or when it has no start time. */
export function isAllDay(task: Task) {
  return task.allDay === true || !task.time;
}

export function taskStart(task: Task) {
  return toMinutes(task.time);
}

export function taskEnd(task: Task) {
  const start = taskStart(task);
  if (start === null) return null;
  const end = toMinutes(task.endTime);
  if (end === null || end <= start) return start + 60;
  return end;
}

export interface PositionedTask {
  task: Task;
  start: number;
  end: number;
  column: number;
  columns: number;
}

/** Lays out overlapping timed tasks into side-by-side columns. */
export function layoutTimedTasks(tasks: Task[]): PositionedTask[] {
  const items = tasks
    .filter((t) => !isAllDay(t))
    .map((task) => ({ task, start: taskStart(task)!, end: taskEnd(task)! }))
    .filter((i) => i.start !== null)
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const result: PositionedTask[] = [];
  let cluster: typeof items = [];
  let clusterEnd = -1;

  const flush = () => {
    if (!cluster.length) return;
    const columnEnds: number[] = [];
    const placed = cluster.map((item) => {
      let col = columnEnds.findIndex((end) => end <= item.start);
      if (col === -1) {
        col = columnEnds.length;
        columnEnds.push(item.end);
      } else {
        columnEnds[col] = item.end;
      }
      return { ...item, column: col };
    });
    placed.forEach((p) => result.push({ ...p, columns: columnEnds.length }));
    cluster = [];
    clusterEnd = -1;
  };

  items.forEach((item) => {
    if (cluster.length && item.start >= clusterEnd) flush();
    cluster.push(item);
    clusterEnd = Math.max(clusterEnd, item.end);
  });
  flush();

  return result;
}
