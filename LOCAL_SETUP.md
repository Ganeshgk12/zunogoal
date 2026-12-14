# ZunoGoal — Local Setup

Local development guide for this repository (`https://github.com/Ganeshgk12/zunogoal`), written from an inspection of the code as of commit `49e1759` on `main`.

## Project overview

ZunoGoal ("Zuno Goal") is a Lovable-generated productivity web app: calendar-based tasks, habits, focus sessions, notes and sticky board, goal maps, stats/badges, shared tasks and invites, reminders and push notifications, and dashboard face stickers. It is an installable PWA.

| Area | What the project uses |
|---|---|
| Language | TypeScript (`.ts` / `.tsx`) |
| UI framework | React 18.3.1 (`react`, `react-dom`) |
| Build tool / dev server | Vite 5.4.19 with `@vitejs/plugin-react-swc` 3.11.0; `lovable-tagger` in development mode only |
| Package manager | **Bun** (`bun.lockb` is the up-to-date lockfile, see notes) |
| Entry point | `index.html` → `src/main.tsx` → `src/App.tsx` |
| Routing | `react-router-dom` 7.17.0, `BrowserRouter` in `src/App.tsx`: `/` → `src/pages/Index.tsx` (landing page, sign-in or dashboard), `*` → `NotFound`. In-app views (calendar, tasks, focus, notes, stats, settings, …) are switched inside `Dashboard`, not by URL. |
| Components | `src/components/` by feature (`Calendar/`, `GoalMap/`, `Profile/`, `Rewards/`, `Stickers/`, plus top-level views); shadcn/ui primitives in `src/components/ui/` (`components.json`) |
| State management | React Context (`src/contexts/AppContext.tsx`) plus TanStack Query 5.83.0 (`QueryClientProvider`); some data in `localStorage` |
| Styling | Tailwind CSS 3.4.17 (`tailwind.config.ts`, `postcss.config.js`, `tailwindcss-animate`, `@tailwindcss/typography`), global CSS in `src/index.css` / `src/App.css`, Radix UI primitives, `framer-motion` |
| Backend / API | Supabase via `@supabase/supabase-js` (`src/integrations/supabase/client.ts`, generated types in `types.ts`). Hosted on Lovable Cloud. Supabase Edge Functions (Deno) in `supabase/functions/` |
| Database | Supabase PostgreSQL. Migrations in `supabase/migrations/` and in `drizzle/migrations/` (drizzle-kit, `drizzle.config.ts`) |
| Tests | Node's built-in test runner (`node:test`) in `src/**/*.test.ts`. There is no `test` script in `package.json` |

Architecture decisions are recorded in `AGENTS.md`; `README.md` holds the original product brief.

## Prerequisites

- **Git**
- **Node.js** — no version is pinned (no `engines`, `.nvmrc` or `.node-version`). Vite 5 needs Node 18+. Verified with Node 24.11.0 and npm 11.6.1.
- **Bun** — verified with Bun 1.4.5. Install it with `npm install -g bun`, or use the official installer from https://bun.sh.

## Installation

```powershell
git clone https://github.com/Ganeshgk12/zunogoal ZunoGoal
cd ZunoGoal
bun install --frozen-lockfile
```

`--frozen-lockfile` installs exactly what `bun.lockb` records and never rewrites it.

Bun blocks some dependency `postinstall` scripts by default (`esbuild`, `@swc/core`, `protobufjs`; list them with `bun pm untrusted`). The dev server, build and tests all work without them. Do not run `bun pm trust` unless something actually fails, because it edits `package.json`.

## Environment configuration

The frontend reads two variables (`src/integrations/supabase/client.ts`). Both are in the committed `.env`:

| Variable | Purpose |
|---|---|
| `VITE_SUPABASE_URL` | Supabase (Lovable Cloud) API URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable (client-side) key |
| `VITE_SUPABASE_PROJECT_ID` | Supabase project id (present in `.env`, not read by the frontend code) |

- `.env` is **tracked in Git on purpose** (Lovable manages it) and is not listed in `.gitignore`. It holds only values that are public by design: they are bundled into the browser build. Never put secrets in it: every `VITE_*` variable ends up in client JavaScript.
- There is no `.env.example`. No extra local `.env` file is needed. `.gitignore` ignores `*.local`, so put any personal overrides in `.env.local`.
- Server-side secrets are used only by the Supabase Edge Functions and live in the Supabase/Lovable Cloud project, never in this repository: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `LOVABLE_API_KEY`, `LOVABLE_CRON_SECRET`, `LOVABLE_CRON_SECRET_PREVIOUS`, `TASK_REMINDER_CRON_SECRET`, `GOOGLE_MAIL_API_KEY`, `WHATSAPP_API_KEY`.
- `drizzle.config.ts` reads `LOVABLE_DB_MIGRATION_URL`. You only need it to run drizzle-kit migrations, not to run the app.

## Run locally

```powershell
bun run dev
```

(`npm run dev` works too; it only runs the `vite` binary from `node_modules`.)

Local URL: **http://localhost:8080/** (`vite.config.ts`: host `::`, port 8080; also reachable on the machine's LAN addresses).

## Production build

```powershell
bun run build
```

The output goes to `dist/`, which is git-ignored. Preview it with `bun run preview`. `bun run build:dev` builds in development mode.

## Lint and tests

```powershell
bun run lint
```

```powershell
node --import tsx --test src/components/habitMomentum.test.ts src/components/Rewards/achievementRules.test.ts src/lib/dayPlanner.test.ts src/lib/faceStickers.test.ts
```

`tsx` is already installed as a transitive dependency (via `drizzle-kit`).

## Important notes

- **Two lockfiles.** `package-lock.json` is stale: it was last updated in December 2025, and its root is missing `@dnd-kit/*`, `@imgly/background-removal`, `framer-motion`, `drizzle-*`, `postgres` and the `@lovable.dev/*` plugins, and pins `react-router-dom` ^6 while `package.json` asks for ^7. `bun.lockb` matches `package.json`. Use Bun. `npm install` would rewrite `package-lock.json`.
- **Backend reachability (checked 2026-12-15).** The Supabase URL in `.env` answered with a Cloudflare 1016 (origin DNS) error, and `<project-id>.supabase.co` did not resolve. The app's landing page renders locally, but sign-in and all data calls need that backend. If it is still unreachable, check the project's Cloud/backend status in Lovable and update `.env` from there (Lovable regenerates it).
- **Lint.** `bun run lint` currently exits with 49 errors and 25 warnings that come from the existing code, not from setup: mostly `@typescript-eslint/no-explicit-any` (43), plus `react-refresh/only-export-components` and `react-hooks/exhaustive-deps` warnings. The production build does not run ESLint and succeeds.
- **Build warning.** The main JS chunk is about 1.3 MB, and the lazy-loaded background-removal model (ONNX runtime wasm) is about 24 MB. Vite warns about the chunk size, but this does not stop the build.
- **Service worker.** `index.html` registers `/sw.js` (from `public/`). Some embedded browsers refuse service workers; use a normal browser to test push notifications and PWA features.
- **Port 8080.** Other local projects that use port 8080 will conflict with the dev server.
- **Lovable sync.** This repo is synced with Lovable. Changes pushed to `main` show up in the Lovable editor, and edits made in Lovable are committed here.
