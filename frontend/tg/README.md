# Deutsch Kompass — Telegram Mini App

A separate, mobile-native Telegram Mini App that shares **one Supabase backend, one account and one
progress** with the production website (deutschkompass.uz). The production site is not touched.

## What it is

- Entry point: `public/tg/index.html` (generated — do not edit by hand). `https://deutschkompass.uz/tg` returned 404 on
  2027-01-01, so the Mini App is hosted by the separate Vercel project (`vercel/`).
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

## Go-live

See `docs/telegram-bot-start.md`.

## Account linking

A Telegram user starts with a Telegram-only account. In Profil they can link their existing deutschkompass.uz
account (email + password); local progress is merged by `syncmerge.js`. Accounts are never merged automatically.
Trust model and tests: `supabase/functions/tg-auth/core.mjs`.

## Known follow-ups

- The full telc mock exam flow lives in the web app; the Mini App shows its results and links to it.
