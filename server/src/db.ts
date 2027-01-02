import { Pool } from 'pg';
import { attachDatabasePool } from '@neon/functions';
import { env } from './env';

// One small pool per isolate; the function connects as the database owner,
// so every query here must scope rows to the authenticated user itself.
export const pool = new Pool({ connectionString: env.databaseUrl(), max: 5 });
attachDatabasePool(pool);

export async function q<T = Record<string, any>>(text: string, values: unknown[] = []): Promise<T[]> {
  const res = await pool.query(text, values);
  return res.rows as T[];
}

export async function one<T = Record<string, any>>(text: string, values: unknown[] = []): Promise<T | null> {
  const rows = await q<T>(text, values);
  return rows[0] ?? null;
}

/** The sign-in address, never the one in public.users: that row can be edited by its owner. */
export async function userEmail(userId: string): Promise<{ email: string | null; name: string | null }> {
  const row = await one<{ email: string | null; name: string | null }>(
    `select a.email, coalesce(u.username, a.name) as name
       from neon_auth."user" a left join public.users u on u.id = a.id
      where a.id = $1`,
    [userId],
  );
  return row ?? { email: null, name: null };
}
