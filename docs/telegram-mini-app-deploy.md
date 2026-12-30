# Telegram Mini App — owner runbook: add TELEGRAM_BOT_TOKEN to Supabase

Owner-only steps to store the bot token securely as a **Supabase Edge Function secret** for the `tg-auth`
function. The token must **never** go into the Claude Cloud environment, into git, or into chat.

Scope of this page: the secret only. Deploying `tg-auth`, applying the `telegram_id` migration and deploying
hosting are **not** done yet (see "Remaining steps" at the end).

- Supabase project: `ajrblgdfumbjebdijrhj` (URL `https://ajrblgdfumbjebdijrhj.supabase.co`).
- Secret name the function reads: **`TELEGRAM_BOT_TOKEN`** (see `supabase/functions/tg-auth/index.ts`).
- You do **not** need to set `SUPABASE_URL`, `SUPABASE_ANON_KEY` or `SUPABASE_SERVICE_ROLE_KEY` — the Edge
  runtime injects those automatically.
- Optional, only if you want non-defaults: `TG_AUTH_MAX_AGE_SECONDS` (default `86400`), `TG_EMAIL_DOMAIN`
  (default `telegram.deutschkompass.uz`). These are not secret.

## Before you start
1. Get the bot token from **@BotFather** (`/newbot`, or `/token` for an existing bot). Keep it only in your
   password manager — do not paste it anywhere else.
2. Have access to the Supabase project as a member who can manage Edge Function secrets.

---

## Option A — Supabase Dashboard (preferred, no shell exposure)

1. Open the project: https://supabase.com/dashboard/project/ajrblgdfumbjebdijrhj
2. Left sidebar → **Edge Functions**.
3. Open **Secrets** (also labeled **Manage secrets** / **Function secrets**, depending on dashboard version).
4. **Add new secret**:
   - Key: `TELEGRAM_BOT_TOKEN`
   - Value: paste the token from your password manager.
5. Save. The dashboard stores it encrypted; the value is not shown again (only its name/updated time).
6. (Optional) Add `TG_EMAIL_DOMAIN` / `TG_AUTH_MAX_AGE_SECONDS` the same way if you want non-defaults.

That's it — no terminal, no history, no logs. The secret is available to the function the next time it runs
(after it is deployed).

---

## Option B — Supabase CLI (only if you cannot use the dashboard)

The risk with `supabase secrets set NAME=value` is that the value lands in your shell history and in the
process list (`ps`/`/proc`). Avoid typing the token as a command argument. Use an **env file** instead:

```bash
# 1) link the project (one time)
supabase link --project-ref ajrblgdfumbjebdijrhj

# 2) create a temporary, git-ignored env file WITHOUT putting the token in your shell history.
#    Open it in an editor and paste the token there (do not echo it on the command line):
cd "$(mktemp -d)"            # a temp dir outside the repo, so it can never be committed
: > tg-auth.env             # create empty file
chmod 600 tg-auth.env       # owner-only
${EDITOR:-nano} tg-auth.env  # add exactly one line:  TELEGRAM_BOT_TOKEN=<paste here>

# 3) load the secret from the file (the value never appears as a CLI argument)
supabase secrets set --env-file tg-auth.env --project-ref ajrblgdfumbjebdijrhj

# 4) destroy the file immediately
shred -u tg-auth.env 2>/dev/null || rm -P tg-auth.env 2>/dev/null || rm -f tg-auth.env
```

Notes to stay safe:
- Never run `echo "$TELEGRAM_BOT_TOKEN"`, `supabase secrets set TELEGRAM_BOT_TOKEN=123:abc`, or put the token in
  a repo `.env` — the env file above lives in a temp dir, outside the checkout.
- If your shell keeps history, the editor approach keeps the value out of it. (If you must type a command with
  the value, prefix it with a leading space only when `HISTCONTROL=ignorespace` is set — the file method is
  safer and preferred.)
- The CLI does not print the secret value; keep it that way.

### Verify without revealing the value
```bash
supabase secrets list --project-ref ajrblgdfumbjebdijrhj
```
This lists secret **names** and a **digest/updated time**, never the value. Confirm `TELEGRAM_BOT_TOKEN` is
listed. (The dashboard Secrets page shows the same: name present, value hidden.)

---

## Status (updated as steps complete)
- [x] **`TELEGRAM_BOT_TOKEN` secret** — set by owner in the dashboard; confirmed name-only, value never read.
- [x] **`tg-auth` deployed** (project `ajrblgdfumbjebdijrhj`, `verify_jwt=false`, ACTIVE). Live smoke test:
      unsigned request → `401 invalid_init_data` (secret is wired; a missing secret would return `503`).
- [ ] **DB migration `profiles.telegram_id`** — validated locally, **held for owner review** (see below). Not applied.
- [ ] **Hosting deploy** of `public/tg/` — pending (needs Firebase credentials; see note).
- [ ] **BotFather Mini App URL** — pending (manual owner step; see note).

## Remaining steps (still NOT done)
1. **Apply the DB migration (after review):** verify first with `supabase/checks/tg_auth_verify.sql` (read-only),
   then move `supabase/migrations/_drafts/20261230000001_profiles_telegram_id.sql` into `supabase/migrations/`
   and run it. Rollback: `supabase/rollback/20261230000001_profiles_telegram_id_down.sql`. Apply this **before
   go-live**: until then `tg-auth` matches users by their deterministic email instead of the telegram_id link.
2. **Deploy hosting** so `public/tg/` is live. This repo deploys via Firebase Hosting (`firebase.json`, serves
   `public/`). It needs Firebase credentials, which are **not** available in the Claude Cloud session, so run it
   from a machine that is logged in: `firebase deploy --only hosting` → serves `https://deutschkompass.uz/tg`.
   (Do not paste a `FIREBASE_TOKEN` into chat; run the deploy where you are already authenticated.)
3. **Point the bot** at the Mini App URL in **@BotFather** (manual, keeps the token off any machine here):
   `/mybots` → select the bot → **Bot Settings → Menu Button** (or **Configure Mini App**) → set URL to
   `https://deutschkompass.uz/tg`. Do this after step 2 so the URL resolves.

## Quick smoke test after deploy (does not expose the token)
```bash
# An UNSIGNED request must be rejected — proves the function requires a valid signature.
curl -s -X POST "https://ajrblgdfumbjebdijrhj.supabase.co/functions/v1/tg-auth" \
  -H "Content-Type: application/json" -H "apikey: sb_publishable_qEnXQqrmRsCDU1Yv8O8hog_hTUKZSBH" \
  --data '{"initData":"user=%7B%7D&auth_date=1&hash=bad"}'
# expect: {"error":"invalid_init_data",...}  (HTTP 401)
```
A real success path only happens from inside Telegram, where the client supplies genuinely signed `initData`.
