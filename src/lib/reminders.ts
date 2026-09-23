export type ReminderType = 'start' | 'end';

export const REMINDER_OFFSETS = [0, 5, 10, 15, 30, 60] as const;

const DEFAULT_ALL_DAY_START = '09:00';
const DEFAULT_ALL_DAY_END = '18:00';

/**
 * Turns a task's date/time + reminder preference into an absolute instant
 * (in the user's own timezone) at which the push notification should fire.
 */
export function computeReminderAt(opts: {
  date: string; // yyyy-MM-dd
  time?: string; // HH:mm
  endTime?: string; // HH:mm
  allDay?: boolean;
  reminderType?: ReminderType | null;
  reminderMinutes?: number | null;
}): string | null {
  const { date, time, endTime, allDay, reminderType } = opts;
  if (!reminderType || !date) return null;

  const clock =
    reminderType === 'end'
      ? endTime || (allDay ? DEFAULT_ALL_DAY_END : time) || DEFAULT_ALL_DAY_END
      : time || (allDay ? DEFAULT_ALL_DAY_START : undefined) || DEFAULT_ALL_DAY_START;

  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = clock.split(':').map(Number);
  if (!y || !m || !d || Number.isNaN(hh)) return null;

  const target = new Date(y, m - 1, d, hh, mm || 0, 0, 0);
  const minutes = opts.reminderMinutes ?? 10;
  target.setMinutes(target.getMinutes() - minutes);
  return target.toISOString();
}

export function reminderLabel(type?: ReminderType | null, minutes?: number | null): string {
  if (!type) return 'No reminder';
  const when = type === 'end' ? 'end' : 'start';
  if (!minutes) return `At ${when}`;
  return `${minutes} min before ${when}`;
}

/**
 * Tasks that do not complete automatically get an extra alert
 * (email + push) five minutes before they start.
 */
export const ALERT_LEAD_MINUTES = 5;

export function computeAlertAt(opts: {
  date: string;
  time?: string;
  allDay?: boolean;
  autoComplete?: boolean;
}): string | null {
  const { date, time, allDay, autoComplete } = opts;
  if (autoComplete || !date) return null;

  const clock = time || (allDay ? DEFAULT_ALL_DAY_START : undefined);
  if (!clock) return null;

  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = clock.split(':').map(Number);
  if (!y || !m || !d || Number.isNaN(hh)) return null;

  const target = new Date(y, m - 1, d, hh, mm || 0, 0, 0);
  target.setMinutes(target.getMinutes() - ALERT_LEAD_MINUTES);
  return target.toISOString();
}
