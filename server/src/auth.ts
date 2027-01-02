import { createRemoteJWKSet, jwtVerify } from 'jose';
import { env } from './env';

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

/** Returns the Neon Auth user id of a valid bearer token, or null. */
export async function userFromRequest(req: Request): Promise<string | null> {
  const header = req.headers.get('authorization') ?? '';
  if (!/^bearer\s+/i.test(header)) return null;
  const token = header.replace(/^bearer\s+/i, '');
  try {
    jwks ??= createRemoteJWKSet(new URL(env.authJwksUrl()));
    const { payload } = await jwtVerify(token, jwks, {
      issuer: new URL(env.authBaseUrl()).origin,
      algorithms: ['EdDSA'],
    });
    return typeof payload.sub === 'string' && payload.sub ? payload.sub : null;
  } catch {
    return null;
  }
}
