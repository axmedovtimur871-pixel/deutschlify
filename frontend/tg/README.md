# Deutsch Kompass — Telegram Mini App

A separate, mobile-native Telegram Mini App that shares **one Supabase backend, one account and one
progress** with the production website (deutschkompass.uz). The production site is not touched.

## What it is

- Entry point: `public/tg/index.html` (generated — do not edit by hand). Firebase Hosting serves it at
  `https://deutschkompass.uz/tg` (`cleanUrls` is on).
- Sources live here in `frontend/tg/`:
  | file | role |
  |---|---|
  | `index.html` | HTML shell (loads Telegram SDK, Fira Sans, the built bundle) |
  | `app.css` | styles — Deutsch Kompass brand tokens, Telegram-adapted, safe areas, bottom bar |
  | `core.js` | Supabase config + `store`/`cloud`/`sbRest`/`loadMe`/`saveProfile` + `T()`/`el()` — **identical `dl_`-prefixed localStorage contract to the web** |
  | `srs.js` | flashcards + SM-2 **copied verbatim from the web** so `fc`/`log` data stays compatible |
  | `tg.js` | Telegram WebApp bridge (BackButton, theme, haptics, safe area) |
  | `auth.js` | Telegram `initData` → `tg-auth` edge function → real Supabase session (+ dev email fallback) |
  | `views.js` | the five tabs + flashcards + lesson quizzes |
  | `app.js` | boot + bottom tab bar |
  | `build.py` | assembles everything into `public/tg/index.html` |
- Reused **verbatim at build time** (single source of truth, no drift):
  `frontend/build/syncmerge.js`, `frontend/build/sync.js`, and the `LEVELS` lesson data sliced from
  `frontend/t/index.html`.

## How account + progress are shared

1. Inside Telegram the app sends the signed `initData` to the `tg-auth` edge function.
2. `tg-auth` verifies the HMAC signature **on the server** (bot token never reaches the client), finds/creates
   the Supabase user keyed by `profiles.telegram_id`, and mints a **real Supabase session**.
3. The session is stored in the same `dl_cloud` slot the web uses, so `sbRest`, `public.user_data` progress
   sync (`sync.js`) and `public.profiles` all work exactly as on the website — the same `user_data` row.

Because the localStorage contract and the sync/merge code are identical, a word added or a card reviewed in
Telegram shows up on deutschkompass.uz and vice versa. Local-only progress (made before signing in) is merged
idempotently by the existing `syncmerge` rules; nothing is deleted.

## Build

```bash
python3 frontend/tg/build.py public/tg/index.html
```

Verify reproducibility:

```bash
python3 frontend/tg/build.py /tmp/tg.html && cmp /tmp/tg.html public/tg/index.html && echo OK
```

## Tabs

Boshqaruv (Dashboard), Darslar (Lessons — real `course_levels` locks + lesson quizzes), So‘zlar (Vocabulary +
flashcards, real synced data), Imtihonlar (Prüfungen — real `exam_attempts` results + web hand-off), Profil
(real `profiles` edit, sign out). Telegram Back Button, safe areas, loading/empty/error states are covered.

## Go-live status

Done:
- **`TELEGRAM_BOT_TOKEN`** set by owner as a Supabase function secret (confirmed name-only).
- **`tg-auth` deployed** (`verify_jwt=false`, ACTIVE); live smoke test returns `401 invalid_init_data` for an
  unsigned request, confirming the secret is wired and signatures are enforced.
- **profiles migration applied** and verified (`20261230153959_profiles_telegram_id.sql`).

Remaining owner steps (external; not done from the dev session):
1. Deploy hosting so `public/tg/` is live: `firebase deploy --only hosting` → `https://deutschkompass.uz/tg`
   (needs Firebase credentials, which the Claude Cloud session does not have — run where you are logged in).
2. In **@BotFather**, set the bot's Menu Button / Mini App URL to `https://deutschkompass.uz/tg`.

See `docs/telegram-mini-app-deploy.md` for the detailed runbook.

## Known follow-ups

- **Account linking**: a Telegram user currently gets an account keyed by `telegram_id`. Linking it to an
  existing email/Google account (so a web user and their Telegram are literally the same row) needs a verified
  linking step — deliberately not auto-merged, to avoid hijacking an account.
- Lesson content and the full telc mock exam flow remain the richest in the web app; the Mini App reuses the
  shared progress and hands those deep flows off to the web under the same account.
