# Telegram bot `/start` tizimi — audit va setup (owner runbook)

Deutsch Kompass botining `/start` va menyu tizimi. Hammasi **qo'shimcha** — mavjud funksiyalar va production web buzilmaydi. Deploy va `setWebhook` production qadamlari; tasdiqdan keyin bajariladi.

## Audit (mavjud holat)
- **Bot message/komanda backend'i yo'q edi.** `supabase/functions/` da Telegram bilan bog'liq yagona funksiya `tg-auth` — u faqat Mini App `initData` imzosini tekshiradi (`sendMessage`/webhook yo'q). Shuning uchun `/start` hech nima qaytarmaydi, faqat BotFather'dagi Mini App tugmasi ishlaydi.
- **Hosting:** production **Netlify** (statik) — bot webhook'ini host qila olmaydi. Dinamik webhook **Supabase Edge Function** sifatida quriladi.
- Mini App (`/tg`) PR #52 bilan `main`'ga qo'shilgan — "Ilovani ochish" manzili tirik.

## Arxitektura (shu sessiyada qurildi)
- **`supabase/functions/tg-bot/index.ts`** — Telegram webhook. `verify_jwt=false`; har bir so'rov `X-Telegram-Bot-Api-Secret-Token` header orqali tekshiriladi (`TELEGRAM_WEBHOOK_SECRET`).
- **`supabase/functions/tg-bot/lib.mjs`** — toza routing/render mantiq (Deno va Node'da bir xil; `reply.test.js` da sinovdan o'tgan: 28/28).
- **Mini App** (`frontend/tg/app.js`) — endi `?s=<bo'lim>` yoki Telegram `start_param` bo'yicha kerakli tabni ochadi (`lessons/vocab/exams/profile/home`). Sinov: `?s=vocab` → "So'zlar" ✓.

### `/start` nima qiladi
1. **Shaxsiy salomlashuv** — foydalanuvchi ismi bilan (`from.first_name`, HTML-escape qilingan).
2. **Premium ko'rinishdagi** xush kelibsiz matni (HTML `parse_mode`, emoji, qalin sarlavhalar).
3. **Custom emoji entity'lari** — `TG_PREMIUM_EMOJI_MAP` env (JSON `{"🧭":"<custom_emoji_id>"}`) o'rnatilsa, o'sha emoji'lar Telegram `custom_emoji` entity sifatida yuboriladi; o'rnatilmasa — oddiy emoji (har doim xavfsiz). UTF-16 offset'lar to'g'ri hisoblanadi.
4. **Reply Keyboard menyu** — doimiy (`is_persistent`), moslashuvchan (`resize_keyboard`):
   - Qator 1: 📚 Kurslar · 🗂 Wortschatz
   - Qator 2: 📝 Imtihonlar · 📊 Progress
   - Qator 3: 👤 Profil
   - Qator 4: 🚀 **Ilovani ochish** — `web_app` tugma, `https://deutschkompass.uz/tg` ni ochadi.
5. **Har bir tugma funksiyasi:**
   - Kurslar/Wortschatz/Imtihonlar → qisqa tavsif + inline `web_app` tugma, Mini App'ni mos tabda ochadi (`?s=lessons|vocab|exams`).
   - **Progress** → foydalanuvchining **haqiqiy** statistikasi (`telegram_id` → `profiles` → `user_data`): so'zlar, o'rganilgan, bugun takrorlash, streak. (Chat shaxsiy, faqat o'sha foydalanuvchiga.)
   - **Profil** → haqiqiy ism/daraja/maqsad + ilovada ochish tugmasi.
   - Agar foydalanuvchi hali ilovaga kirmagan bo'lsa (telegram_id bog'lanmagan) → ilovani ochishga taklif.

## Production qadamlari (tasdiq bilan)
Barcha qadamlar sekretni chatga chiqarmasdan.

1. **Webhook sekretini yarating** (tasodifiy string), uni Supabase'da `tg-bot` funksiyasi sekreti sifatida qo'ying:
   - Dashboard → **Edge Functions → Secrets** → `TELEGRAM_WEBHOOK_SECRET` = `<tasodifiy-uzun-string>`.
   - (`TELEGRAM_BOT_TOKEN` allaqachon o'rnatilgan — `tg-auth` ishlatadi; `tg-bot` ham shuni o'qiydi.)
2. **Funksiyani deploy qiling:** `supabase functions deploy tg-bot --no-verify-jwt --project-ref ajrblgdfumbjebdijrhj`
   (yoki MCP orqali `verify_jwt=false`).
3. **Webhook'ni ulang** (token va sekret bilan; buni api.telegram.org ga chiqa oladigan joydan bajaring):
   ```bash
   curl -s "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
     -H "Content-Type: application/json" \
     -d '{"url":"https://ajrblgdfumbjebdijrhj.supabase.co/functions/v1/tg-bot","secret_token":"<TELEGRAM_WEBHOOK_SECRET>","allowed_updates":["message"]}'
   ```
4. **Komandalar menyusi** (ixtiyoriy, chiroyli UX):
   ```bash
   curl -s "https://api.telegram.org/bot<BOT_TOKEN>/setMyCommands" \
     -H "Content-Type: application/json" \
     -d '{"commands":[{"command":"start","description":"Boshlash / menyu"},{"command":"menu","description":"Menyuni ko‘rsatish"}]}'
   ```
5. **Tavsif** (ixtiyoriy) — **oddiy matn, custom/premium emoji ishlatmang** (Telegram description/bio'da qo'llamaydi):
   ```bash
   curl -s "https://api.telegram.org/bot<BOT_TOKEN>/setMyDescription" \
     -H "Content-Type: application/json" \
     -d '{"description":"Deutsch Kompass — nemis tilini o‘rganishning aqlli yo‘li. Kurslar, Wortschatz, mock imtihonlar va progress. /start bosing."}'
   ```

### Custom emoji'ni yoqish (ixtiyoriy, premium ko'rinish uchun)
Bot `custom_emoji` entity yuborishi uchun emoji **bot o'zi egalik qiladigan custom emoji set**'dan bo'lishi kerak (aks holda API rad etadi). Set yaratgach:
- Har emoji uchun `custom_emoji_id` ni oling va `TG_PREMIUM_EMOJI_MAP` sekretiga JSON qilib qo'ying, masalan: `{"🧭":"5370870893167698944","🚀":"...“}`.
- Kod avtomatik ularni entity sifatida yuboradi; non-premium foydalanuvchilar oddiy emoji ko'radi (fallback).

## Xavfsizlik
- Webhook faqat to'g'ri `X-Telegram-Bot-Api-Secret-Token` bilan qabul qilinadi (begona so'rovlar 401).
- Bot token va webhook sekret faqat funksiya sekretida; clientga/logga chiqmaydi.
- Progress/Profil `telegram_id` bo'yicha service role bilan o'qiladi — chat shaxsiy, faqat o'sha foydalanuvchining ma'lumoti.
- `/tg` Mini App ichida auth baribir `tg-auth` imzosi orqali — bot faqat qulaylik (deep-link), haqiqiy sessiya emas.

## Tekshiruvlar (shu sessiyada, PASS)
- `reply.test.js` — 28/28 (routing, salomlashuv, keyboard, web_app URL, custom_emoji offset, quickStats).
- tg build reproduksiya ✓, Mini App E2E ✓, `?s=vocab` deep-link ✓.
