// Neon backend (branch neon-migration). Replaces the Lovable Cloud / Supabase client.
// The export keeps the name `supabase` so every existing caller works unchanged:
// - `supabase.auth.*` is Neon Auth (Managed Better Auth) through its Supabase-compatible adapter.
// - `supabase.from()` / `supabase.rpc()` go to the Neon Data API (PostgREST-compatible).
// - `supabase.storage` and `supabase.functions` go to the ZunoGoal API (a Neon Function in
//   server/), which stores files in Neon Object Storage and runs the old edge functions.
import { createClient } from '@neon/neon-js/supabase';
import { absoluteUrl } from '@/lib/absoluteUrl';
import type { Database } from './types';

// In production these are paths on the app's own domain (see .env.production and render.yaml).
const NEON_AUTH_URL = absoluteUrl(import.meta.env.VITE_NEON_AUTH_URL);
const NEON_DATA_API_URL = absoluteUrl(import.meta.env.VITE_NEON_DATA_API_URL);

if (!NEON_AUTH_URL || !NEON_DATA_API_URL) {
  throw new Error('VITE_NEON_AUTH_URL and VITE_NEON_DATA_API_URL must be set (see .env.example).');
}

const neon = createClient<Database>({
  auth: { url: NEON_AUTH_URL },
  dataApi: { url: NEON_DATA_API_URL },
});

// `storage` and `functions` call the ZunoGoal API, a Neon Function (see server/).
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

type Result<T> = Promise<{ data: T | null; error: Error | null }>;

async function api<T>(path: string, init: RequestInit = {}): Result<T> {
  if (!API_URL) return { data: null, error: new Error('VITE_API_URL is not set (see .env.example).') };
  try {
    const { data } = await neon.auth.getSession();
    const token = data.session?.access_token;
    const headers = new Headers(init.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const res = await fetch(`${API_URL}${path}`, { ...init, headers });
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      const message = typeof payload?.error === 'string' ? payload.error : `Request failed (${res.status})`;
      return { data: null, error: new Error(message) };
    }
    return { data: payload as T, error: null };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err : new Error(String(err)) };
  }
}

const postJson = <T>(path: string, body: unknown) =>
  api<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) });

type SignedUrl = { path: string | null; signedUrl: string; error: string | null };

const storage = {
  from: (bucket: string) => ({
    upload: (path: string, file: Blob | File, options?: { contentType?: string; upsert?: boolean }): Result<{ path: string }> =>
      api<{ path: string }>(
        `/storage/upload?bucket=${encodeURIComponent(bucket)}&path=${encodeURIComponent(path)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': options?.contentType || file.type || 'application/octet-stream' },
          body: file,
        },
      ),
    createSignedUrl: async (path: string, expiresIn: number): Result<{ signedUrl: string }> => {
      const { data, error } = await postJson<SignedUrl[]>('/storage/sign', { bucket, paths: [path], expiresIn });
      const first = data?.[0];
      if (error || !first || first.error) return { data: null, error: error ?? new Error(first?.error ?? 'Not found') };
      return { data: { signedUrl: first.signedUrl }, error: null };
    },
    createSignedUrls: (paths: string[], expiresIn: number): Result<SignedUrl[]> =>
      postJson<SignedUrl[]>('/storage/sign', { bucket, paths, expiresIn }),
    remove: (paths: string[]): Result<{ name: string }[]> =>
      postJson<{ name: string }[]>('/storage/remove', { bucket, paths }),
  }),
};

const functions = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  invoke: <T = any>(name: string, options?: { body?: unknown }): Result<T> =>
    postJson<T>(`/functions/${encodeURIComponent(name)}`, options?.body ?? {}),
};

// Import the client like this:
// import { supabase } from "@/integrations/supabase/client";
export const supabase = Object.assign(neon, { storage, functions });
