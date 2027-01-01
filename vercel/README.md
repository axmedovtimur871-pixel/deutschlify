# Deutsch Kompass — Telegram Mini App (Vercel loyihasi)

Bu papka Telegram Mini App'ni **alohida Vercel project** sifatida deploy qilish uchun. Asosiy sayt
(`deutschkompass.uz`, Netlify) bunga umuman bog'liq emas va tegilmaydi. Supabase backend bir xil bo'lib qoladi.

## Tarkibi
- `index.html` — **self-contained** Mini App (CSS/JS/favicon ichida; tashqi fayl talab qilmaydi).
  `frontend/tg/build.py` tomonidan generatsiya qilinadi — qo'lda tahrirlamang.
- `vercel.json` — statik hosting + xavfsizlik sarlavhalari (CSP, `frame-ancestors` Telegram uchun).

## Qayta build qilish
```bash
python3 frontend/tg/build.py vercel/index.html
```

## Vercel sozlamalari (`deutsch-kompass-tg` loyihasi)
- **Root Directory** = `vercel`, **Framework Preset** = *Other*, Build/Output = bo'sh, Environment Variables = yo'q.
- `claude/tg-vercel` ga har push Preview yaratadi. Preview URL'lar Vercel login bilan himoyalangan, Telegram ularni ocha
  olmaydi. Bot uchun ochiq manzil: `https://deutsch-kompass-tg.vercel.app` (Preview tekshirilgach *Promote* qilinadi).

## Environment variables va xavfsizlik
- **Sir env YO'Q.** Mini App faqat `SB_URL` va publishable (anon) key ishlatadi — ikkalasi ham ochiq, dizayn bo'yicha mijozda bo'ladi. Bot token va service role faqat **Supabase**'da qoladi; Vercel'ga umuman kerak emas.
- `vercel.json` CSP:
  - `frame-ancestors https://web.telegram.org https://*.telegram.org tg:` — faqat Telegram Mini App ichida ochiladi.
  - `connect-src` faqat Supabase host; `script-src` Telegram SDK + inline; `font-src` Google Fonts.
- `X-Frame-Options` qo'yilmaydi (Telegram iframe'iga xalal bermaslik uchun) — o'rniga CSP `frame-ancestors`.

## Preview'da sinash
Preview URL'ni Vercel'ga kirgan brauzerda oching. Telegram'dan tashqarida avtomatik kirish ishlamaydi, kirish formasi
chiqadi. To'liq sinov: bot tugmasi orqali Telegram ichida.

## tg.deutschkompass.uz subdomaini (keyingi qadam — DNS)
Tayyor bo'lganda:
1. Vercel project → **Settings → Domains** → `tg.deutschkompass.uz` qo'shing.
2. DNS provayderda **CNAME** `tg` → `cname.vercel-dns.com` (Vercel ko'rsatgan qiymat).
3. SSL avtomatik. Keyin BotFather Mini App URL'ini `https://tg.deutschkompass.uz` ga o'zgartiring.
