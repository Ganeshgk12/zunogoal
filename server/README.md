# ZunoGoal API (Neon Function)

This folder replaces the Lovable/Supabase edge functions and Supabase Storage with one Neon Function, `api`, on the Neon project `zunogoal` (`gentle-union-53603896`), branch `main` (`br-calm-dust-bikj2ty7`).

- **URL:** `https://br-calm-dust-bikj2ty7-api.compute.c-5.ap-southeast-1.aws.neon.tech`
- **Frontend setting:** `VITE_API_URL` in the root `.env`.
- **Frontend client:** `src/integrations/supabase/client.ts` sends `supabase.storage.*` and `supabase.functions.invoke()` here, so no component changed.

| Route | Replaces | Auth |
|---|---|---|
| `POST /functions/get-vapid-public-key` | edge function `get-vapid-public-key` | none |
| `POST /functions/task-invite` | edge function `task-invite` | Neon Auth JWT (`respond-token` needs only the emailed token) |
| `POST /functions/generate-reminder-tone` | edge function `generate-reminder-tone` | Neon Auth JWT |
| `POST /storage/upload?bucket=&path=` | `storage.from(b).upload()` | JWT; `path` must start with the caller's user id |
| `POST /storage/sign` | `createSignedUrl(s)` | JWT; own files only |
| `POST /storage/remove` | `storage.from(b).remove()` | JWT; own files only |
| `POST /cron/reminders` | cron job calling `send-task-reminders` | Neon trigger `task-reminders`, every minute |
| `POST /cron/nudge` | cron job calling `daily-task-nudge` | Neon trigger `daily-task-nudge`, every 30 minutes |
| `GET /health` | (new) | none; shows which optional services are configured |

**Files:** private Neon Object Storage buckets `avatars`, `face-stickers` and `reminder-tones`. The rules are the same as the old Supabase storage policies: you can only touch objects under your own user-id folder. Browsers get presigned links, valid for at most 7 days.

## Secrets

Secrets live in `server/.env.local`, which git ignores, and on the function deployment.

| Variable | Status | Used for |
|---|---|---|
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | set (newly generated) | Web push |
| `CRON_SECRET` | set | Lets you run the cron routes by hand: `Authorization: Bearer <secret>` |
| `APP_URL`, `ALLOWED_ORIGINS` | set | Email links and CORS |
| `RESEND_API_KEY`, `EMAIL_FROM` | **missing** | Invite, end-of-task and daily-nudge emails. Without them, emails are skipped. |
| `OPENAI_API_KEY` | **missing** | Spoken reminder tones. Without it, the app says voice is not configured. |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | **missing** | WhatsApp copies of notifications (Meta Cloud API). |

Neon injects `DATABASE_URL`, `NEON_AUTH_*` and `AWS_*`, so don't set those yourself.

**To add a missing key:** put it in `server/.env.local`, then redeploy with:

```bash
neon functions deploy api --src src/index.ts --project-id gentle-union-53603896 --branch br-calm-dust-bikj2ty7 --env RESEND_API_KEY=... --env EMAIL_FROM="GoalPath <noreply@yourdomain>"
```

Keys you don't mention keep their values.

## Develop

```bash
cd server
npm install
npm run build        # bundle check (the Neon CLI bundles again on deploy)
```

The Lovable Gmail, WhatsApp and AI gateways do not work outside Lovable, so they are replaced by:

- Resend for email
- Meta's WhatsApp Cloud API
- OpenAI for text-to-speech
