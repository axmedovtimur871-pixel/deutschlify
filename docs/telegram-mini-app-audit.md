# Telegram Mini App — audit (read-only)

**Loyiha:** Deutsch Kompass (deutschkompass.uz) · **Repo:** `axmedovtimur871-pixel/deutschlify`
**Sana:** 2026-12-30 · **Branch:** `claude/pensive-mendel-7q96of`
**Maqsad:** deutschkompass.uz bilan bitta backend (Supabase), bitta akkaunt va bitta progressdan foydalanadigan Telegram Mini App. Mavjud production sayt o‘zgarmaydi.

> Bu hujjat faqat repo ichidagi dalillarga asoslanadi (fayl va qator raqamlari ko‘rsatilgan). Production Supabase bazasiga ulanmagan holda yozildi; bazaga tegishli ba’zi faktlar faqat repodagi fixture/kod orqali tasdiqlangan va shu tarzda belgilab o‘tilgan.

---

## 0. Repo maqsadga mosligi — tasdiqlangan

Bu repo aynan Deutsch Kompass sayti ekani quyidagilar bilan tasdiqlandi:

- `capacitor.config.json`: `appId: "uz.deutschkompass.app"`, `appName: "Deutsch Kompass"`.
- `frontend/build/build.py` (`head`): `<title>DEUTSCH KOMPASS …</title>`, `og:image = https://deutschkompass.uz/assets/brand/dk-og-image.png`.
- `frontend/build/ai.js:6`: `SB_URL='https://ajrblgdfumbjebdijrhj.supabase.co'` — bu host sessiya network allowlistida (`ajrblgdfumbjebdijrhj.supabase.co`).
- Git tarixi: "Deutsch Kompass v2.0 design system", "Wortschatz" PR'lari.

**Xulosa:** o‘zgartirish kiritish xavfsiz. Ish `claude/pensive-mendel-7q96of` branchida (harness talabi); working tree toza, yo‘qotiladigan lokal o‘zgarish yo‘q.

---

## 1. Frontend arxitekturasi va routing

### 1.1 Qurilish quvuri (build pipeline) — MUHIM
Production sayt — bitta **monolit** `public/index.html` (~959k belgi). U **generatsiya qilinadi**, qo‘lda tahrirlanmaydi:

- Manba: `frontend/t/index.html` (asosiy shell, qator 298–2080) + `frontend/build/*.js` + `frontend/build/*.css` modullari.
- Build skripti: `frontend/build/build.py` — barcha CSS/JS modullarni bitta HTMLga ulaydi.
- `frontend/README.md`: *"Edit the sources here, not the generated file."*
- **Reproduksiya tekshirildi:** `python3 frontend/build/build.py <out>` natijasi `public/index.html` bilan bayt-ba-bayt bir xil. Root `index.html` ham `public/index.html` bilan aynan bir xil (DEPLOY.md bo‘yicha deploy oldidan `public/` ga nusxalanadi).
- Hosting: Firebase Hosting (`firebase.json`, `public/`). Android: Capacitor shell (`capacitor.config.json`, `webDir: public`).

> **Mini App uchun ta’siri:** production chiqishni (`public/index.html`) buzmaslik uchun Mini App alohida kirish nuqtasi sifatida qilinadi; `build.py` va `frontend/t/index.html` dagi mavjud shell'ga tegilmaydi.

### 1.2 Routing
- Hamma narsa bitta sahifada. Sahifalar — `.page` div'lari; `openPage(id)` (`frontend/t/index.html:495`) faqat ko‘rinadigan `.page`ni almashtiradi.
- Markaziy navigatsiya: `window.nav(key,arg)` (`frontend/build/shell.js`). Kalit→sahifa jadvallari: `PAGE`, `PK`, `GROUP`, `TITLE`.
- App "MVP" rejimida: `MVP_ONLY=true` (`shell.js`). Navigatsiyada faqat 5 bo‘lim: `home` (Bosh sahifa), `lessons` (Deutsch lernen), `vocab` (Wortschatz), `stats` (Mening progressim), `profile` (Profil) + pastki panelda `mock` (Mock Test). Qolgan kod (teacher, speak, flash, translate, admin, LMS) saqlangan, lekin menyuda ko‘rsatilmaydi.
- Mobil pastki panel (`#bar`) va `visualViewport` bo‘yicha "bar-lift" allaqachon bor (`shell.js`) — ya’ni mobil/iOS toolbar bilan ishlash tajribasi kodda mavjud.

### 1.3 Interfeys tili
- `frontend/build/i18n.js`: manba matn — **inglizcha**, `T()` orqali **o‘zbekcha**ga (`UZ`/`UZP` jadvallari) tarjima qilinadi. Default til — `uz`.
- Til `dl_prefs.ui` da saqlanadi. `h()` helperi avtomatik `T()` qo‘llaydi — yangi UI matni faqat `UZ` ga yozilsa bas.

---

## 2. Auth (autentifikatsiya) — Supabase Auth

Barcha dalillar: `frontend/build/ai.js`, `accounts.js`, `auth.js`.

- **Provayder:** Supabase Auth (GoTrue), to‘g‘ridan-to‘g‘ri `fetch` orqali. Email/parol + Google OAuth.
  - Kirish: `POST /auth/v1/token?grant_type=password` (`ai.js:17`).
  - Ro‘yxatdan o‘tish: `POST /auth/v1/signup` (`ai.js:18`).
  - Token yangilash: `POST /auth/v1/token?grant_type=refresh_token` (`ai.js:20-21`).
  - Google: `/auth/v1/authorize?provider=google` + fragmentdagi token (`auth.js:520-546`).
- **Publishable key** mijozda: `SB_KEY='sb_publishable_qEnXQqrmRsCDU1Yv8O8hog_hTUKZSBH'` (`ai.js:6`). Bu dizayni bo‘yicha ochiq (anon) kalit — maxfiy emas. **Service role kaliti repoda yo‘q** (to‘g‘ri).
- **Sessiya saqlash:** `cloud` obyekti (`ai.js:10-24`) sessiyani `dl_cloud` da `{at, rt, exp, email}` ko‘rinishida saqlaydi. `cloud.token()` muddati tugaganda jim yangilaydi.
- **Joriy foydalanuvchi:** `curUser()` (`accounts.js:7`) — `dl_me` keshidan; `loadMe()` (`accounts.js:8-27`) `/auth/v1/user` + `public.profiles` dan yuklaydi.
- **Profil:** `public.profiles` (`id, email, full_name, level, goal, role`) + auth user metadata (`first, last, username, avatar, level`) — `accounts.js:31-45`.

> **Mini App uchun eng muhim nuqta:** butun mijoz kodi (profil, progress, sbRest, sync) **Supabase access_token**ga tayanadi. Shuning uchun Telegram foydalanuvchisiga **haqiqiy Supabase sessiya** berilsa, mavjud kod o‘zgarishsiz ishlaydi.

---

## 3. Supabase: schema, RLS, funksiyalar

### 3.1 Migratsiyalar
`supabase/migrations/` da ~20 migratsiya. Ular bilan yaratilgan jadvallar (CREATE TABLE): `exam_profiles, assessments, assessment_events, rubric_*, submissions, writing_*, source_*, expert_reviews, benchmark_samples, user_error_patterns, learning_recommendations, mock_test_*, ai_runs, usage_daily, tts_daily, coupons, wheel_*, groups, group_members, group_teachers, assignments, attendance, lesson_plans, live_sessions, recordings, user_roles, vocabulary_topics` (to‘liq ro‘yxat migratsiyalarda).

### 3.2 Pre-existing (migratsiyasiz) jadvallar — MUHIM
Quyidagilar **production bazasida allaqachon mavjud**, lekin repodagi migratsiyalarda CREATE qilinmaydi:

- `public.profiles` va `public.user_profiles` — `20261113000001_examiner_core.sql:11`: *"The database already has public.profiles and public.user_profiles; this migration leaves them untouched."*
- `public.user_data` — progress sync jadvali. Migratsiya **yo‘q**; yagona repodagi manba — lokal test fixture `tests/sync-local/init.sql`.

**`user_data` strukturasi (fixture bo‘yicha, "production bilan aynan bir xil" deb belgilangan):**
```sql
create table public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.user_data enable row level security;
-- RLS: har bir foydalanuvchi faqat o‘z qatorini o‘qiydi/yozadi
policy insert: auth.uid() = user_id
policy select: auth.uid() = user_id
policy update: auth.uid() = user_id
```
Ya’ni **progress ownership RLS bilan himoyalangan** (`auth.uid() = user_id`). ✓

> **Tekshirilishi kerak (production):** bu audit repo fixture'iga tayanadi. Haqiqiy bazadagi `user_data`, `profiles`, `user_profiles` ustunlari/RLS'i production'da MCP orqali tasdiqlanishi lozim (o‘zgartirmasdan, faqat `list_tables`/`get_advisors`).

### 3.3 Edge funksiyalar (`supabase/functions/`)
`ai`, `voice`, `tts`, `livekit-token`, `mock-generate`, `realtime`, `send-email`. Umumiy naqsh (`ai/index.ts`, `send-email/index.ts`):
- `Deno.serve`, CORS preflight, `SUPABASE_URL`/`SUPABASE_ANON_KEY`/`SUPABASE_SERVICE_ROLE_KEY` env.
- Maxfiylar faqat funksiya sekretida (`ANTHROPIC_API_KEY`, `RESEND_API_KEY`) — mijozga chiqmaydi.
- Chaqiruvchi JWT bilan autentifikatsiya qilinadi (gateway tekshiradi, funksiya `auth.uid()` ni o‘qiydi).

> **Mini App uchun:** bu naqsh Telegram `initData` ni serverda tekshiradigan yangi `tg-auth` funksiyasi uchun aynan mos shablon.

---

## 4. Kurslar va darslar

- Kurs ma’lumotlari: `const LEVELS` (`dash.js` da) — A1..C1 darajalar va darslar. `showLesson(code,i)` dars ochadi; oxirgi dars `dl_last` da eslanadi (`build.py` `store.set('last',…)`).
- Lesson management: `lm.js` (admin), video/materiallar Supabase Storage (`lesson-videos`, `lesson-materials` buckets) dan (`course_ui.js:248-260`, `lm.js`).
- Student darslar oqimi: `stu.js`, `studash.js`, `courses.js`, `course_a1.js`, `wb_*` (Arbeitsbuch/workbook).
- Kurs metasi Supabase'dan: `course_levels` (`courses.js:13`), `lesson_videos` (`course_ui.js:248`).

---

## 5. Progress, statistika va mashqlar

- **Statistika:** `computeStats(cards, log, today)`, `streakInfo`, `getTests`, `getLog`, `allCards` (`dash.js`). "Bosh sahifa jonli raqamlari" `shell.js:live()` da — so‘zlar soni, testlar, streak.
- **Flashcards / Wortschatz:** `word.js` (mashq oqimi) + `dash.js` (kolleksiyalar, SRS). Ma’lumot `dl_fc` (kolleksiyalar+kartalar).
- **AI Lehrer progressi:** `dl_lprog` (`ai.js:136-138`): `{checked, correct, topics}`.
- **AI Sprecher:** `dl_spkh` (urinishlar), `dl_spk` (`{n, ok}`).
- **Mock test:** `exam.js`, `exam_sim.js` — `mock_tests`/`mock_test_*` jadvallari, `sbRest` orqali.

---

## 6. localStorage kalitlar va sync

`store` abstraksiyasi (`frontend/t/index.html:383`): barcha kalitlar `dl_` prefiksi bilan saqlanadi.
```
store.get('me')   -> dl_me     (joriy foydalanuvchi keshi)
store.get('cloud')-> dl_cloud  (Supabase sessiya: at, rt, exp, email)
dl_fc, dl_goals, dl_lprog, dl_tests, dl_ach, dl_log, dl_sync_tomb  (sync qilinadigan progress)
dl_prefs (ui tili, theme), dl_persona, dl_tlevel, dl_boards, dl_lehrer, dl_spkh, dl_last, ...
dk_coupon, dk_winter, dk_guest_token, dk_intro, dk_wx_in  (dk_ prefiksli, UI/aksiya holatlari)
```

### 6.1 Cloud sync (progress) — yaxshi qurilgan
`frontend/build/sync.js` + `syncmerge.js`:
- **Model:** `public.user_data` da har bir foydalanuvchiga **bitta qator**; `data` JSONB ichida kalitlar: `['fc','goals','lprog','tests','ach','log','sync_tomb']` (`sync.js:9`).
- **Oqim:** pull → merge (syncmerge qoidalari) → push. Compare-and-set (`updated_at` bo‘yicha optimistik qulf, `sync.js:44-62`): boshqa qurilma oralaWda yozsa, merge qaytadan ishlaydi.
- **O‘chirish:** tombstone (`sync_tomb`) — o‘chirilgan karta/kolleksiya/maqsad qaytib kelmaydi; o‘chirish edit'dan ustun.
- **Hooklar:** `store.set` o‘raladi — har bir sync kaliti yozilganda `syncSchedule()` (2.5s debounce); `cloud.set` access_token kelganda darhol sync; `load`, `online`, `visibilitychange` eventlarida ham.
- **Offline:** lokal o‘zgarishlar saqlanadi, 30s'da qayta urinadi.
- Faqat "bizning" kalitlar yoziladi; `user_data.data` dagi boshqa maydonlar tegilmaydi (`smBuildPayload`).

> **Mini App uchun:** Telegram sessiyasi `dl_cloud` ga haqiqiy `access_token`/`refresh_token` qo‘yilsa, **progress sync avtomatik ishlaydi** — bitta akkaunt, bitta progress veb bilan bo‘lishiladi. Hech qanday ikkinchi oqim shart emas.

### 6.2 Local-only ma’lumot va migratsiya
Agar foydalanuvchi avval veb/Telegramda **tizimga kirmasdan** ishlagan bo‘lsa, `dl_fc/goals/lprog/tests/ach/log` faqat o‘sha brauzerda (lokal) bo‘ladi. Kirgandan so‘ng `syncRun` lokal + remote'ni **merge** qiladi (syncmerge qoidalari: id bo‘yicha birlashtirish, yangi nusxa yutadi, tombstone hurmat qilinadi). Ya’ni **idempotent va xavfsiz migratsiya mexanizmi allaqachon mavjud** — Mini App faqat kirishdan oldingi lokal ma’lumotni o‘chirmasligi kerak.

---

## 7. Responsive / UI holati
- Pastki panel + sidebar drawer (`shell.js`), `viewport-fit=cover` (safe-area'ga tayyor meta), `visualViewport` bilan bar siljishi.
- Reduced-motion hurmat qilinadi (`shell.js` IntersectionObserver reveal).
- Loading: `skel` (skeleton) class'lari; empty/error holatlari ko‘plab modullarda (`assets/empty-states/*`).

---

## 8. Dizayn tizimi (brend)

Manba: `frontend/build/v2.css` (Deutsch Kompass v2.0 tokenlari, oxirgi yuklanadi, boshqa CSS'ni override qiladi) + `a.css`, `sd.css`, `kompass.css`, `logo.css`.

**Ranglar (light tema, `v2.css:4-21`):**
| Token | Qiymat | Rol |
|---|---|---|
| `--navy` | `#0B1E3D` | asosiy brend rangi (dominant) |
| `--cta` / `--cta-d` | `#D72631` / `#B51F28` | asosiy harakat tugmasi (qizil) |
| `--hl` | `#FFC107` | urg‘u/gold (fokus outline) |
| `--ok`/`--gold` | `#16A34A` | muvaffaqiyat (yashil) |
| `--ink` / `--muted` | `#0B1E3D` / `#5B6B82` | matn / ikkilamchi |
| `--bg` / `--card` / `--line` | `#F8FAFC` / `#FFFFFF` / `#E2E8F0` | fon / karta / chegara |

Dark tema ham to‘liq (`v2.css:31-48`, deep navy). Brend — Germaniya bayrog‘i ruhida (qora/navy, qizil, gold). Logo embedded (`logo.css`), favicon/og `public/assets/brand/`.

**Shrift:** Fira Sans (400–800), Google Fonts (`fonts.googleapis.com` allowlistda).
**Soyalar:** `--sh-1/2/3` tokenlari. **Komponentlar:** `.card`, `.b`/`.b.alt`/`.b.lg`, `.pc` (promo card), `.chip`, `.segc` (segment control), `.fld` (form field), `.mic`, `.skel`.

> **Mini App uchun:** aynan shu tokenlar va komponent uslublari qayta ishlatiladi (navy fon, qizil CTA, gold urg‘u, Fira Sans), Telegram `themeParams` bilan moslashtiriladi.

---

## 9. Xavfsizlik holati (joriy)
- ✅ Service role / maxfiy kalitlar repoda yo‘q; faqat publishable key mijozda.
- ✅ `user_data` RLS per-user (fixture bo‘yicha).
- ✅ Edge funksiyalar maxfiylarni faqat serverda saqlaydi.
- ✅ Self-service akkaunt o‘chirish (`delete_my_account`, SECURITY DEFINER, staff himoyasi).
- ⚠️ `user_data`, `profiles`, `user_profiles` uchun repoda migratsiya yo‘q — schema/RLS production'da tasdiqlanishi kerak (faqat o‘qish, `get_advisors`).
- ⚠️ Telegram hali umuman yo‘q — `initData` imzosini tekshirish server tomonida qurilishi shart.

---

## 10. Test / build bazaviy holati (o‘lchangan)
| Nimalar | Holat |
|---|---|
| `python3 frontend/build/build.py` → `public/index.html` | ✅ reproduksiya (bayt-ba-bayt) |
| `frontend/build/syncmerge.test.js` | ✅ 14/14 pass |
| `frontend/build/workbook.test.js` | ✅ 10/10 pass |
| `tests/sync-local/` , `tests/vocab-local/` | Docker (Postgres+PostgREST) integratsiya testlari — bu sessiyada ishga tushirilmadi |
| Root `*.test.js` (auth, content, dash, import, learn, parser, phase4, ui-smoke) | ❌ FAIL — `__dirname/../index.html` root'dan `/home/user/index.html` ga chiqib ketadi (ular `tests/` ichida ishlashga mo‘ljallangan; header: "node tests/auth.test.js"). Legacy/joy nomuvofiqligi, mening o‘zgarishimdan emas. |
| `package.json` | `test` skripti yo‘q; faqat `cap:sync`, `cap:open`. |
| CI | `.github/` yo‘q. |

---

## 11. Mini App uchun tavsiya etilgan arxitektura (audit xulosasi)

**Tamoyil:** production `public/index.html` ga tegilmaydi. Mini App alohida yengil, Telegram-native mobil kirish nuqtasi bo‘ladi, lekin **bir xil Supabase backend, akkaunt va `user_data` progressi**dan foydalanadi.

1. **Server (draft, deploy QILINMAYDI):** yangi Edge funksiya `supabase/functions/tg-auth` —
   - `initData` HMAC imzosini **faqat serverda** bot token (`TELEGRAM_BOT_TOKEN` sekret) bilan tekshiradi (`auth_date` muddati bilan).
   - Service role bilan Telegram foydalanuvchiga mos Supabase auth user'ni topadi/yaratadi (masalan, `profiles.telegram_id` yoki deterministik email), so‘ng **haqiqiy Supabase sessiya** (access+refresh token) chiqaradi (admin `generateLink` → `/auth/v1/verify` naqshi).
2. **Migratsiya (draft, production'da QO‘LLANMAYDI):** `profiles` ga `telegram_id bigint unique` qo‘shuvchi additiv, idempotent migratsiya; `user_data` o‘zgarmaydi.
3. **Frontend:** `frontend/tg/` manbalari + alohida build → `public/tg/` (yoki `/tg`). Telegram WebApp SDK, Back Button, safe-area, kichik ekran. Olingan sessiya `dl_cloud` formatida saqlanadi → mavjud `sbRest`/`sync.js`/`profiles` o‘zgarishsiz ishlaydi.
4. **UI tili:** o‘zbekcha (mavjud `i18n.js` yondashuvi), Deutsch Kompass tokenlari + Telegram `themeParams`.
5. **Bo‘limlar:** Dashboard, Lernen (kurslar), Dars/mashqlar, Wortschatz/Flashcards, Prüfungen (mock), Profil — ma’lumot/mantiq qayta ishlatiladi.
6. **Migratsiya (local→cloud):** mavjud `syncmerge` merge oqimi ishlatiladi; kirishdan oldingi lokal ma’lumot o‘chirilmaydi (idempotent).

**Tashqi/production amallar (mening ruxsatimdan tashqarida — foydalanuvchidan so‘raladi):** Telegram botni yaratish/sozlash, `TELEGRAM_BOT_TOKEN` sekreti, `tg-auth` funksiyasini deploy qilish, production migratsiyani qo‘llash, domen/host va e’lon. Bu sessiyada bular DRAFT sifatida tayyorlanadi, qo‘llanmaydi.

---

## 12. Shu sessiyada bajarilgan ish (implementation)

Hammasi **qo‘shimcha fayl** — production manbalari (`public/index.html`, `index.html`, `frontend/t/`, `frontend/build/`) o‘zgarmagan (git bilan tasdiqlandi).

### Server (deploy va migratsiya qo‘llandi)
> Yangilanish (2026-12-30): `tg-auth` Supabase'ga deploy qilindi (`verify_jwt=false`, ACTIVE) va `TELEGRAM_BOT_TOKEN` sekreti ulandi (jonli smoke-test: imzosiz → 401); `profiles.telegram_id` migratsiyasi production'ga qo‘llandi va tasdiqlandi. Hosting deploy va BotFather URL hali egasida.
- `supabase/functions/tg-auth/index.ts` — Telegram `initData` HMAC imzosini **faqat serverda** bot token bilan tekshiradi (`auth_date` muddati bilan), `profiles.telegram_id` bo‘yicha Supabase user topadi/yaratadi va **haqiqiy Supabase sessiya** chiqaradi (admin `generateLink` → `verifyOtp` naqshi). Mavjud edge funksiyalar (ai, send-email) uslubiga mos.
- `supabase/migrations/20261230153959_profiles_telegram_id.sql` — `profiles` ga `telegram_id bigint` (NULLable, partial unique) qo‘shuvchi additiv, idempotent migratsiya. **Production'ga qo‘llandi (2026-12-30)** va tasdiqlandi: ustun+indeks bor, 76 ta mavjud qator o‘zgarmagan, RLS/policy va `user_data` tegilmagan.
- `supabase/checks/tg_auth_verify.sql` — faqat o‘qiydigan oldin/keyin tekshiruvi (ustun, indeks, RLS, `user_data` policy'lari joyida ekani).
- `supabase/rollback/20261230153959_profiles_telegram_id_down.sql` — rollback (migratsiyani qaytaradi).

### Frontend (ishlaydigan, build qilingan)
- `frontend/tg/` manbalari + `frontend/tg/build.py` → `public/tg/index.html` (reproduksiya tekshirildi).
- **Bitta akkaunt / bitta progress:** `core.js` web bilan **aynan bir xil** `dl_` localStorage kontrakti va `dl_cloud` sessiya formatidan foydalanadi; `sync.js` va `syncmerge.js` **o‘zgarishsiz** qayta ishlatiladi; `LEVELS` darslar ma’lumoti web manbasidan build vaqtida kesib olinadi (drift yo‘q). Shuning uchun Telegram va vebdagi faollik bir xil `user_data` qatoriga yoziladi.
- **SRS:** `srs.js` — SM-2 jadvali va flashcard ma’lumot modeli webdan **so‘zma-so‘z** ko‘chirildi; shuning uchun `fc`/`log` strukturasi mos, umumiy progress buzilmaydi.
- **Telegram-native UX:** `tg.js` — Back Button, `themeParams`, haptics, safe-area, `expand()`. `app.css` — brend tokenlari (navy/qizil/gold, Fira Sans), pastki tab panel, loading/empty/error holatlari.
- **Bo‘limlar:** Boshqaruv (real sinxron statistika + 7 kunlik grafik), Darslar (real `course_levels` qulf holati + dars viktorinalari → natija `tests`/`log` ga sinxron), So‘zlar + Flashcards (real sinxron `fc`, SM-2 takrorlash), Imtihonlar (real `exam_attempts` natijalari + web hand-off), Profil (real `profiles` tahriri, chiqish).

### Tekshiruvlar (shu sessiyada bajarilgan va o‘tgan)
- Main sayt build reproduksiyasi: ✓ (o‘zgarmagan). tg build reproduksiyasi: ✓.
- `syncmerge.test.js` 14/14 ✓, `workbook.test.js` 10/10 ✓. tg bundle `node --check`: ✓.
- Headless (Playwright) E2E — Telegram SDK va Supabase mock qilingan holda: boot → `tg-auth` sessiya → dashboard → so‘z qo‘shish (`dl_fc` yoziladi) → flashcard takrorlash (`dl_log` yoziladi) → `user_data` sinxron chaqiruvlari (GET+POST) → dars viktorinasi. **PASS**, sahifa xatolarsiz. Skrinshotlar (light/dark, lessons, flashcard, profil) olindi.

### Keyingi qadamlar / ochiq savollar
- **Akkauntni bog‘lash:** hozir Telegram foydalanuvchi `telegram_id` bo‘yicha alohida akkaunt oladi. Uni mavjud email/Google akkaunt bilan **bitta qatorga** bog‘lash uchun tasdiqlangan linking qadami kerak (xavfsizlik uchun avtomatik birlashtirilmaydi).
- Chuqur dars kontenti va to‘liq telc mock imtihon oqimi hozircha web’da eng boy; Mini App umumiy progressdan foydalanadi va bu oqimlarni bir xil akkaunt ostida web’ga uzatadi.
- Production: bot sozlash, `TELEGRAM_BOT_TOKEN`, `tg-auth` deploy, migratsiyani qo‘llash, hosting deploy — egasi tomonidan (yuqoridagi 11-bo‘lim).
