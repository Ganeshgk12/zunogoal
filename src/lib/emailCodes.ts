// Password reset and email confirmation with Neon Auth by emailed code. A code is used instead of a link because the
// link opens a Neon address, which some networks cannot look up.
import { absoluteUrl } from './absoluteUrl';

const AUTH_URL = absoluteUrl(import.meta.env.VITE_NEON_AUTH_URL);

/** Returns null on success, otherwise a message to show. */
async function post(path: string, body: Record<string, string>): Promise<string | null> {
  const res = await fetch(`${AUTH_URL}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  });
  if (res.ok) return null;
  if (res.status === 429) return 'Too many attempts. Please wait a minute and try again.';
  const payload = await res.json().catch(() => null);
  switch (payload?.code) {
    case 'INVALID_OTP':
      return 'That code is not correct.';
    case 'OTP_EXPIRED':
    case 'TOO_MANY_ATTEMPTS':
      return 'That code can no longer be used. Please request a new one.';
    default:
      return payload?.message ?? 'Please try again.';
  }
}

export const requestPasswordResetCode = (email: string) =>
  post('email-otp/request-password-reset', { email: email.trim().toLowerCase() });

export const resetPasswordWithCode = (email: string, otp: string, password: string) =>
  post('email-otp/reset-password', { email: email.trim().toLowerCase(), otp: otp.trim(), password });

export const sendVerificationCode = (email: string) =>
  post('email-otp/send-verification-otp', { email: email.trim().toLowerCase(), type: 'email-verification' });

export const verifyEmailWithCode = (email: string, otp: string) =>
  post('email-otp/verify-email', { email: email.trim().toLowerCase(), otp: otp.trim() });
