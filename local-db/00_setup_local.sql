-- Creates the separate local database "zunogoal_local" and loads the ZunoGoal schema.
-- Run from the local-db folder as a PostgreSQL superuser (it creates roles):
--   psql -h localhost -U postgres -d postgres -v ON_ERROR_STOP=1 -f 00_setup_local.sql
-- Re-running after a failure: 01 is idempotent and 02 runs in one transaction, so a failed
-- 02 leaves nothing behind; only the CREATE DATABASE line must be skipped (it will error).

CREATE DATABASE zunogoal_local;
\connect zunogoal_local

\ir 01_supabase_shims.sql
\ir 02_schema.sql

-- Read-only access for the claude_mcp inspection user used by Claude Code (if it exists).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'claude_mcp') THEN
    EXECUTE 'GRANT CONNECT ON DATABASE zunogoal_local TO claude_mcp';
    EXECUTE 'GRANT USAGE ON SCHEMA public, auth, storage TO claude_mcp';
    EXECUTE 'GRANT SELECT ON ALL TABLES IN SCHEMA public, auth, storage TO claude_mcp';
  END IF;
END $$;

\echo 'zunogoal_local is ready.'
