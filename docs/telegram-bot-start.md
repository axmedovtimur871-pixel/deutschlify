# Telegram bot — ishlashi va ishga tushirish

## Tarkib
| Funksiya | Vazifa | `verify_jwt` |
|---|---|---|
| `tg-auth` | Mini App'ga kirish, sayt hisobini ulash va uzish | `false` (o'zi `initData` imzosini tekshiradi) |
| `tg-bot` | Webhook: `/start`, buyruqlar, tugmalar | `false` (webhook sekret header'i) |
| `tg-setup` | Bir martalik sozlash: holat, matnlar, rasm, webhook, menyu tugmasi | `false` (bir martalik kalit) |

Bot token faqat Supabase sekretida (`TELEGRAM_BOT_TOKEN`). Webhook sekreti tokendan hisoblanadi, alohida saqlanmaydi.

## Tugmalar
Hammasi **inline**. Telegram reply-keyboard tugmasidan ochilgan Mini App'ga foydalanuvchi ma'lumotini bermaydi,
shuning uchun u yerdan avtomatik kirish ishlamaydi.
- Kurslar, Wortschatz, Imtihonlar, Ilovani ochish: Mini App'ni kerakli bo'limda ochadi (`?s=`).
- Progress, Profil: foydalanuvchining o'z ma'lumotini chatda ko'rsatadi.

## Hisoblarni bog'lash
- Ishonch manbai: `auth.users.app_metadata.telegram_id` (faqat service role yozadi). `profiles.telegram_id` — faqat
  qidirish uchun; foydalanuvchi o'z qatorini tahrirlay olgani uchun unga yolg'iz ishonilmaydi.
- Ulash: Mini App → Profil → Ulash → saytdagi email va parol. Parol to'g'ridan-to'g'ri Supabase Auth'ga boradi.

## Ishga tushirish tartibi (production, egasining tasdig'i bilan)
1. `tg-auth`, keyin `tg-bot` ni deploy qiling.
2. `tg-setup` ni `SETUP_KEY_SHA256` to'ldirilgan holda deploy qiling (kalitning o'zini saqlamang va commit qilmang).
3. `status` → mavjud sozlamalar. Boshqa webhook bo'lsa, `webhook` uni almashtirmaydi.
4. `texts`, `photo` (`assets/telegram/bot-photo.jpg`), `webhook`.
5. `menu_button` — faqat egasi URL'ni tasdiqlagach. 2027-01-02: API `true` qaytardi, lekin BotFather'da qo'lda
   o'rnatilgan tugma o'zgarmadi. Bunday holda URL @BotFather → Bot Settings → Menu Button orqali almashtiriladi.
6. `tg-setup` ni bo'sh kalit bilan qayta deploy qiling (o'chiriladi).

## Premium emoji
`TG_PREMIUM_EMOJI_MAP` sekreti, masalan `{"🧭":"<custom_emoji_id>"}`. Bot egasida Telegram Premium bo'lishi kerak
(Bot API 9.4). Telegram rad etsa, xabar oddiy emoji bilan qayta yuboriladi. BIO va Description'da faqat oddiy emoji.

## Testlar
```bash
node --test supabase/functions/tg-auth/*.test.mjs supabase/functions/tg-bot/*.test.js
```
