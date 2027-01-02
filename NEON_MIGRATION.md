# Neon migration (branch `neon-migration`)

The app moves off Lovable Cloud (Supabase) to Neon:

| Concern | Before (Lovable Cloud) | Now (Neon project `zunogoal`, `gentle-union-53603896`) |
|---|---|---|
| Database | Supabase Postgres | Neon Postgres 18, `neondb` (schema: `local-db/02_schema.sql`) |
| Sign-in | Supabase Auth | Neon Auth (Managed Better Auth): email/password, Google |
| Data API | Supabase PostgREST | Neon Data API (PostgREST-compatible) |
| Client | `@supabase/supabase-js` | `@neon/neon-js/supabase` (same `supabase.*` call shapes) |
| File storage | Supabase Storage | **not migrated yet** |
| Server functions | Supabase Edge Functions | **not migrated yet** |

Only `src/integrations/supabase/client.ts` changed for the switch; the export is still named
`supabase`, so callers did not change. Configuration is two public URLs in `.env`
(see `.env.example`): `VITE_NEON_AUTH_URL`, `VITE_NEON_DATA_API_URL`.

Existing Lovable users and data are not migrated (password hashes cannot move between
auth systems); everyone signs up again.

## Issues found and fixed

| # | Issue | Cause | Fix |
|---|---|---|---|
| 1 | App could stay on "Loading..." forever | Neon's session request is cancelled when the tab loses focus; the app ended loading only after `getSession()` resolved | `AppContext`: loading also ends on `INITIAL_SESSION`, on error, and after 8 s |
| 2 | Name typed at sign-up was ignored | Neon Auth reads and returns the name as `displayName`, the app used `name` | `AuthPage` sends `displayName` (and `name`); `AppContext` reads `displayName` first |
| 3 | Profile email stayed empty, so invite-by-email (`search_app_users`) could not find the user | Nothing fills `users.email` on Neon | Profile creation now stores the sign-in email |
| 4 | Goal maps defaulted to theme `adventure`, which does not exist | Inferred schema default | Default is `fantasy` (Neon and `local-db/02_schema.sql`) |
| 5 | Neon's Data API refused to start (`authenticated role already exists`) | The Supabase-compatibility roles from `01_supabase_shims.sql` clashed with Neon's own | Dropped the shim roles on Neon, let the Data API create `authenticated`/`anonymous`, re-applied all grants and 37 row-level security policies |

## Verified working on Neon (signed in, Chrome)

Session restore after reload and in a new tab; dashboard; calendar, timeline, tasks,
habits, plans, goal map, focus, notes, stickies, review, stats, settings screens; creating
and completing tasks; checking habits; completing daily goals; creating sticky notes;
saving the profile; completing goal-map quests (level and map updates, XP, `HEAD` count
queries); RPCs `my_task_participants`; `daily_nudges` upsert. No console errors.

## Backend services (done)

| Area | Now |
|---|---|
| Images | The 50 Lovable images are copied into `public/__l5e/assets-v1/...` (same paths), so the existing references work unchanged. |
| Files | Neon Object Storage buckets `avatars`, `face-stickers`, `reminder-tones` (private, owner-folder rule). Avatar upload, signing and reload were verified in Chrome. |
| Server functions | One Neon Function `api` (`server/`, see `server/README.md`) replaces the five edge functions; it verifies Neon Auth JWTs. |
| Scheduled jobs | Neon triggers: `task-reminders` every minute, `daily-task-nudge` every 30 minutes. |
| Push | New VAPID keys, so devices must turn notifications on again. |

## Still open

| Area | What it needs |
|---|---|
| Sign-in emails and email verification | Resend as custom SMTP in Neon Auth, then turn on "require verification" **after** the site with the code step is live |
| Spoken reminder tones | An OpenAI API key (`OPENAI_API_KEY`) |
| WhatsApp copies | Meta WhatsApp Cloud API token and phone number id |
| Google sign-in | Not offered for now. To bring it back: own Google OAuth app, then restore the button in `AuthPage.tsx` |
| Production hosting | Host the built app on `zozunogoal.zozuno.space` and add it as a Neon Auth trusted domain |

## Mock data

The test account holds mock tasks, goals, notes, habits, a long-term goal, a goal map,
sticky notes, a template, focus sessions and a badge (inserted with SQL on Neon).

## Lovable data import (2027-01-01)

- The five real accounts were recreated in Neon Auth with their original user ids, and all of their rows and files were copied from the Lovable database and storage.
- Not copied: the `agent-test+…` profiles (no login exists for them) and the old push subscriptions (they only work with Lovable's push key).
- Lovable passwords cannot be carried over. Those users choose a new one with "Forgot password?" on the sign-in page, which emails a code (`src/lib/emailCodes.ts`).
- Neon branch `backup-before-lovable-import` holds the state from before the import.

## Backend through the app's own domain (2027-01-01)

Some routers and providers (seen on Jio fibre) refuse to look up `*.aws.neon.tech`, so browsers there could not sign in or load data. Production builds (`.env.production`) now use paths on the app's domain, and `render.yaml` rewrites them:

| Path | Goes to |
|---|---|
| `/api/auth/*` | `/auth/*` on the ZunoGoal API, which proxies Neon Auth (`server/src/authProxy.ts`) |
| `/api/rest/*` | Neon Data API |
| `/api/app/*` | ZunoGoal API |
| `/api/files/*` | Neon Object Storage (presigned links only) |

Google sign-in still passes through a Neon address on the way back, so it does not work on networks that refuse those lookups; email and password does.
