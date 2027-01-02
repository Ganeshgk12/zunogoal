/** The focus timer stores when it ends, not a countdown, so it stays right while nothing is ticking. */
export interface FocusTimerState {
  /** Chosen length, in seconds. */
  duration: number;
  /** Seconds left while paused. */
  remaining: number;
  /** End time in milliseconds while running, otherwise null. */
  endsAt: number | null;
  taskId: string | null;
}

export const DEFAULT_FOCUS_SECONDS = 25 * 60;
const MAX_FOCUS_SECONDS = 180 * 60;

export const newFocusTimer = (duration = DEFAULT_FOCUS_SECONDS, taskId: string | null = null): FocusTimerState => ({
  duration,
  remaining: duration,
  endsAt: null,
  taskId,
});

export const secondsLeft = (timer: FocusTimerState, now: number): number =>
  timer.endsAt === null ? timer.remaining : Math.min(timer.duration, Math.max(0, Math.ceil((timer.endsAt - now) / 1000)));

/** Starting a finished timer begins a new full session. */
export const startTimer = (timer: FocusTimerState, now: number): FocusTimerState =>
  timer.endsAt !== null ? timer : { ...timer, endsAt: now + (timer.remaining || timer.duration) * 1000 };

export const pauseTimer = (timer: FocusTimerState, now: number): FocusTimerState =>
  ({ ...timer, remaining: secondsLeft(timer, now), endsAt: null });

/** Reads a stored timer; anything unreadable gives a fresh one. */
export function parseFocusTimer(raw: string | null): FocusTimerState {
  try {
    const v = JSON.parse(raw ?? '');
    const seconds = (n: unknown, min: number) => typeof n === 'number' && n >= min && n <= MAX_FOCUS_SECONDS;
    if (!seconds(v.duration, 1) || !seconds(v.remaining, 0) || v.remaining > v.duration) return newFocusTimer();
    if (v.endsAt !== null && !Number.isFinite(v.endsAt)) return newFocusTimer();
    return { duration: v.duration, remaining: v.remaining, endsAt: v.endsAt, taskId: typeof v.taskId === 'string' ? v.taskId : null };
  } catch {
    return newFocusTimer();
  }
}
