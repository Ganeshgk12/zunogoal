-- ZunoGoal local database: minimal stand-ins for the Supabase platform objects
-- that the app schema refers to (roles, auth.uid(), auth.users, storage.objects).
-- On a real Supabase/Lovable Cloud database these already exist; this file is only
-- for a plain PostgreSQL server. Run as a superuser, connected to the zunogoal database.

-- Roles that Supabase's PostgREST switches to. NOLOGIN: nobody signs in with them.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    BEGIN
      CREATE ROLE service_role NOLOGIN BYPASSRLS;
    EXCEPTION WHEN insufficient_privilege THEN
      -- Managed hosts such as Neon do not let the owner grant BYPASSRLS.
      CREATE ROLE service_role NOLOGIN;
    END;
  END IF;
END $$;

CREATE EXTENSION IF NOT EXISTS pgcrypto;  -- gen_random_uuid() (built in since PG13; harmless)

-- auth schema: users table + uid() exactly as Supabase resolves it (from the JWT claim
-- that PostgREST puts in request.jwt.claim(s)). Locally you can simulate a user with:
--   SET request.jwt.claim.sub = '<uuid>'; SET ROLE authenticated;
CREATE SCHEMA IF NOT EXISTS auth;

CREATE TABLE IF NOT EXISTS auth.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid
LANGUAGE sql STABLE AS $$
  SELECT coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;

GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;

-- storage schema: just enough for the bucket policies (files themselves are not stored here).
CREATE SCHEMA IF NOT EXISTS storage;

CREATE TABLE IF NOT EXISTS storage.buckets (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE,
  public boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS storage.objects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id text REFERENCES storage.buckets(id),
  name text,
  owner uuid,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION storage.foldername(name text) RETURNS text[]
LANGUAGE sql IMMUTABLE AS $$
  SELECT (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1]
$$;

GRANT USAGE ON SCHEMA storage TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON storage.objects TO authenticated;
GRANT ALL ON storage.objects, storage.buckets TO service_role;
GRANT SELECT ON storage.buckets TO authenticated;

-- Buckets the app uses (src: avatars, face-stickers; edge functions: reminder-tones).
INSERT INTO storage.buckets (id, name, public) VALUES
  ('avatars', 'avatars', false),
  ('face-stickers', 'face-stickers', false),
  ('reminder-tones', 'reminder-tones', false)
ON CONFLICT (id) DO NOTHING;
