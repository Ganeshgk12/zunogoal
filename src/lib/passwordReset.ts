// Password reset with Neon Auth: the emailed link returns to the app with `?token=...`
// (or `?error=INVALID_TOKEN`), and the token is exchanged for a new password here.
const AUTH_URL = (import.meta.env.VITE_NEON_AUTH_URL ?? '').replace(/\/+$/, '');

export function getPasswordResetToken(): string | null {
  return new URLSearchParams(window.location.search).get('token');
}

export function clearPasswordResetParams(): void {
  window.history.replaceState(null, '', window.location.pathname);
}

/** Returns null on success, otherwise a message to show. */
export async function resetPasswordWithToken(newPassword: string): Promise<string | null> {
  const token = getPasswordResetToken();
  if (!token) return 'This reset link is not valid. Please request a new one.';
  const res = await fetch(`${AUTH_URL}/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ token, newPassword }),
  });
  if (res.ok) return null;
  const body = await res.json().catch(() => null);
  if (body?.code === 'INVALID_TOKEN') return 'This reset link has expired or was already used. Please request a new one.';
  return body?.message ?? 'Please try again.';
}
