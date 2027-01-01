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

## Vercel sozlamalari (qo'lda, UI orqali — production deploy egasi tomonidan)
1. Vercel'da **Add New Project** → shu GitHub repo'ni import qiling.
2. **Root Directory** = `vercel`.
3. **Framework Preset** = *Other*. **Build Command** = bo'sh. **Output Directory** = bo'sh (papkaning o'zi).
4. **Environment Variables** = hech narsa kerak emas (quyiga qarang).
5. **Deploy** bosing → Vercel **Preview URL** beradi (masalan `deutschlify-xxxx.vercel.app`).

## Environment variables va xavfsizlik
- **Sir env YO'Q.** Mini App faqat `SB_URL` va publishable (anon) key ishlatadi — ikkalasi ham ochiq, dizayn bo'yicha mijozda bo'ladi. Bot token va service role faqat **Supabase**'da qoladi; Vercel'ga umuman kerak emas.
- `vercel.json` CSP:
  - `frame-ancestors https://web.telegram.org https://*.telegram.org tg:` — faqat Telegram Mini App ichida ochiladi.
  - `connect-src` faqat Supabase host; `script-src` Telegram SDK + inline; `font-src` Google Fonts.
- `X-Frame-Options` qo'yilmaydi (Telegram iframe'iga xalal bermaslik uchun) — o'rniga CSP `frame-ancestors`.

## Preview'da sinash (DNS'siz)
1. Deploydan keyin Vercel Preview URL'ni oling.
2. Telegram'da sinash uchun BotFather Mini App URL'ini **vaqtincha** preview URL'ga qo'ying (ixtiyoriy) — yoki
   preview URL'ni to'g'ridan-to'g'ri brauzerda oching (auth faqat Telegram ichida ishlaydi; brauzerda dev rejimi).
3. Tekshiring: avtomatik kirish (`tg-auth`), dashboard, So'zlar/flashcard, Progress sinxron, `?s=` deep-link.

## tg.deutschkompass.uz subdomaini (keyingi qadam — DNS)
Tayyor bo'lganda:
1. Vercel project → **Settings → Domains** → `tg.deutschkompass.uz` qo'shing.
2. DNS provayderda **CNAME** `tg` → `cname.vercel-dns.com` (Vercel ko'rsatgan qiymat).
3. SSL avtomatik. Keyin BotFather Mini App URL'ini `https://tg.deutschkompass.uz` ga o'zgartiring.

> Bu sessiyada: production deploy, DNS va BotFather o'zgarishi **qilinmadi**.
