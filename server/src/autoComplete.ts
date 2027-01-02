// Decides when an auto-complete task is over. Same rules as the app (src/contexts/AppContext.tsx).

export interface AutoTask {
  date: string;
  end_date: string | null;
  time: string | null;
  end_time: string | null;
  all_day: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** The end as local wall-clock text, "YYYY-MM-DDTHH:MM", or null when the task's date or time is unusable. */
export function localEnd(task: AutoTask): string | null {
  const endDay = task.end_date && task.end_date > task.date ? task.end_date : task.date;
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(endDay);
  if (!day) return null;
  let hours = 24; // all day: over when the day is over
  let minutes = 0;
  const clock = task.end_time || task.time;
  if (!task.all_day && clock) {
    const parts = /^(\d{1,2}):(\d{2})/.exec(clock);
    if (!parts) return null;
    hours = Number(parts[1]);
    minutes = Number(parts[2]);
    if (!task.end_time) hours += 1; // only a start time: assume one hour
    else if (task.time && endDay === task.date && task.end_time < task.time) hours += 24; // crosses midnight
  }
  const end = new Date(Date.UTC(Number(day[1]), Number(day[2]) - 1, Number(day[3]), hours, minutes));
  return `${end.getUTCFullYear()}-${pad(end.getUTCMonth() + 1)}-${pad(end.getUTCDate())}T${pad(end.getUTCHours())}:${pad(end.getUTCMinutes())}`;
}

/** `localNow` is the owner's wall-clock time in the same format. */
export function isOver(task: AutoTask, localNow: string): boolean {
  const end = localEnd(task);
  return end !== null && localNow >= end;
}
