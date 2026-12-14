-- Loads the ZunoGoal schema into an existing Neon database (e.g. the default "neondb").
-- Schema only: no data, and the hosted app is not switched to it.
--   psql "<Neon connection string>" -v ON_ERROR_STOP=1 -f 00_setup_neon.sql

\ir 01_supabase_shims.sql
\ir 02_schema.sql

\echo 'ZunoGoal schema loaded into Neon.'
