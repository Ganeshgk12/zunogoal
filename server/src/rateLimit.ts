// Limits how often one user can trigger costly actions. Counts are kept in memory, so each running
// copy of the function counts separately and a restart clears them: it stops runaway use and simple
// abuse, and is not an exact quota.
const WINDOW_MS = 60 * 60 * 1000;
const MAX_KEYS = 10_000;

export const LIMITS = { invite: 30, tone: 20, upload: 60 } as const;

const hits = new Map<string, number[]>();

/** Counts one use. Returns 0 when allowed, otherwise the seconds to wait. */
export function takeSlot(action: keyof typeof LIMITS, userId: string, now = Date.now()): number {
  const key = `${action}:${userId}`;
  const recent = (hits.get(key) ?? []).filter((t) => t > now - WINDOW_MS);
  if (recent.length >= LIMITS[action]) {
    hits.set(key, recent);
    return Math.max(1, Math.ceil((recent[0] + WINDOW_MS - now) / 1000));
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > MAX_KEYS) {
    for (const [k, times] of hits) if (times[times.length - 1] <= now - WINDOW_MS) hits.delete(k);
  }
  return 0;
}
