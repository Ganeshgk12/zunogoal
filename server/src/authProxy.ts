// Neon Auth through the app's own domain (Render rewrites /api/auth/* to /auth/* here).
// Neon Auth refuses requests that carry another site's forwarding headers, so, like the
// proxy in @neon/auth/server, only the headers listed here are passed on.
import { env } from './env';

const REQUEST_HEADERS = ['authorization', 'content-type', 'origin', 'referer', 'user-agent', 'x-neon-client-info'];
const RESPONSE_HEADERS = ['content-type', 'location', 'retry-after', 'set-auth-jwt', 'set-auth-token', 'x-neon-ret-request-id', 'x-retry-after'];
const COOKIE_PREFIX = '__Secure-neon-auth';
const MAX_BODY_BYTES = 64 * 1024;

const plain = (status: number, code: string, message: string) =>
  new Response(JSON.stringify({ code, message }), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

/** The cookie belongs to the app's domain now, so it can be an ordinary first-party cookie. */
const firstParty = (cookie: string) =>
  [...cookie.split(';').map((p) => p.trim()).filter((p) => p && !/^(domain=|samesite=|partitioned$|secure$)/i.test(p)), 'Secure', 'SameSite=Lax'].join('; ');

export async function authProxy(req: Request, url: URL): Promise<Response> {
  if (req.method !== 'GET' && req.method !== 'POST') return plain(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
  const path = url.pathname.slice('/auth/'.length);
  if (!/^[\w.-]+(\/[\w.-]+)*$/.test(path) || path.split('/').some((p) => p === '..' || p === '.')) {
    return plain(404, 'NOT_FOUND', 'Not found');
  }

  const headers = new Headers({ 'x-neon-auth-middleware': 'true' });
  for (const name of REQUEST_HEADERS) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }
  const cookies = (req.headers.get('cookie') ?? '').split(';').map((c) => c.trim()).filter((c) => c.startsWith(COOKIE_PREFIX));
  if (cookies.length) headers.set('cookie', cookies.join('; '));

  // Refuse an oversized request before reading it into memory.
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return plain(413, 'PAYLOAD_TOO_LARGE', 'Request is too large');
  const body = req.method === 'POST' ? await req.arrayBuffer() : undefined;
  if (body && body.byteLength > MAX_BODY_BYTES) return plain(413, 'PAYLOAD_TOO_LARGE', 'Request is too large');

  let upstream: Response;
  try {
    upstream = await fetch(`${env.authBaseUrl().replace(/\/+$/, '')}/${path}${url.search}`, {
      method: req.method, headers, body, redirect: 'manual', signal: AbortSignal.timeout(20_000),
    });
  } catch (err) {
    console.error('Auth proxy failed:', (err as Error).message);
    return plain(502, 'AUTH_UNREACHABLE', 'Sign-in is temporarily unavailable. Please try again.');
  }

  const out = new Headers({ 'Cache-Control': 'no-store' });
  for (const name of RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  for (const cookie of upstream.headers.getSetCookie()) out.append('Set-Cookie', firstParty(cookie));
  return new Response(upstream.body, { status: upstream.status, headers: out });
}
