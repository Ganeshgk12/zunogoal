/** Turns a path such as "/api/auth" into a full address on the current site; full URLs pass through. */
export function absoluteUrl(value: string | undefined): string {
  if (!value) return '';
  return new URL(value, window.location.origin).href.replace(/\/+$/, '');
}
