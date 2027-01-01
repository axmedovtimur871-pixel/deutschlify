// Pure logic for the Deutsch Kompass Telegram bot — no Deno, no network, no DB.
// Imported by index.ts (the Edge Function) AND by reply.test.js (Node), so the behavior is tested directly.

export const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

// Wrap mapped emoji in <tg-emoji>, Telegram's HTML form of a custom (animated, premium) emoji. It lives inside the
// HTML text, so bold and links keep working. Ids are digits only; anything else is ignored.
export function premium(html, map) {
  let out = html;
  for (const [emoji, id] of Object.entries(map || {})) {
    if (emoji && /^\d+$/.test(String(id))) out = out.split(emoji).join(`<tg-emoji emoji-id="${id}">${emoji}</tg-emoji>`);
  }
  return out;
}

export const MENU = [
  { intent: "kurslar", text: "📚 Kurslar", s: "lessons" },
  { intent: "wortschatz", text: "🧠 Wortschatz", s: "vocab" },
  { intent: "imtihonlar", text: "🎯 Imtihonlar", s: "exams" },
  { intent: "progress", text: "📊 Progress" },
  { intent: "profil", text: "👤 Profil" },
  { intent: "open", text: "🚀 Ilovani ochish", s: "home" },
];

export function makeRenderers(appUrl) {
  const tabUrl = (s) => `${appUrl}?s=${s}`;
  const app = (text, s, extra) => ({ text, web_app: { url: tabUrl(s) }, ...extra });
  const say = (text, rows) => ({ method: "sendMessage", payload: { text, parse_mode: "HTML", reply_markup: { inline_keyboard: rows } } });
  const back = { text: "⬅️ Menyu", callback_data: "menu" };

  // INLINE buttons on purpose: Telegram gives a Mini App the signed user identity when it is opened from an inline
  // button or the menu button, but not from a reply-keyboard button, and sign-in depends on that identity.
  const mainKeyboard = () => {
    const b = MENU.map((m) => (m.s ? app(m.text, m.s) : { text: m.text, callback_data: m.intent }));
    return [[{ ...b[5], style: "primary" }], [b[0], b[1]], [b[2], b[3]], [b[4]]];
  };

  function renderStart(firstName) {
    const name = esc(firstName) || "do‘stim";
    return say(
      `👋 <b>Salom, ${name}!</b>\n\n` +
      `🧭 <b>Deutsch Kompass</b> — nemis tilini tartibli o‘rganish uchun yo‘l ko‘rsatkichingiz.\n\n` +
      `📚 <b>Kurslar</b> — darajalar bo‘yicha darslar va testlar\n` +
      `🧠 <b>Wortschatz</b> — so‘zlaringiz va aqlli takrorlash\n` +
      `🎯 <b>Imtihonlar</b> — mock test natijalaringiz\n` +
      `📊 <b>Progress</b> — so‘zlar va kunlik ketma-ketlik\n` +
      `👤 <b>Profil</b> — daraja, maqsad va hisob\n\n` +
      `<i>deutschkompass.uz’da hisobingiz bormi? Ilovada Profil bo‘limidan ulang — progress ikkala joyda bitta bo‘ladi.</i>`,
      mainKeyboard(),
    );
  }

  const SECTION = {
    kurslar: ["📚 <b>Kurslar</b>\n\nDarajalar bo‘yicha darslar, har birida qisqa test.", "📚 Kurslarni ochish", "lessons"],
    wortschatz: ["🧠 <b>Wortschatz</b>\n\nSo‘zlaringiz, to‘plamlar va aqlli takrorlash.", "🧠 Wortschatz’ni ochish", "vocab"],
    imtihonlar: ["🎯 <b>Imtihonlar</b>\n\nMock test natijalaringiz tarixi.", "🎯 Imtihonlarni ochish", "exams"],
    open: ["🚀 <b>Deutsch Kompass</b>\n\nIlova Telegram ichida ochiladi, kirish avtomatik.", "🚀 Ilovani ochish", "home"],
  };
  const renderSection = (intent) => { const [text, btn, s] = SECTION[intent]; return say(text, [[app(btn, s)], [back]]); };

  const noAccount = (title, s) =>
    say(`${title}\n\nHali hisobingiz yo‘q. Ilovani oching — hisob avtomatik yaratiladi.`, [[app("🚀 Ilovani ochish", s)], [back]]);

  function renderProgress(stats) {
    if (!stats) return noAccount("📊 <b>Progress</b>", "home");
    return say(
      `📊 <b>Sizning progressingiz</b>\n\n` +
      `🧠 So‘zlar: <b>${stats.words}</b>\n` +
      `✅ O‘rganilgan: <b>${stats.learned}</b>\n` +
      `⏰ Bugun takrorlash: <b>${stats.due}</b>\n` +
      `🔥 Ketma-ketlik: <b>${stats.streak}</b> kun`,
      [[stats.due > 0 ? app("⏰ Takrorlashni boshlash", "vocab") : app("📊 Batafsil ko‘rish", "home")], [back]],
    );
  }

  function renderProfile(p) {
    if (!p) return noAccount("👤 <b>Profil</b>", "profile");
    return say(
      `👤 <b>Profil</b>\n\n` +
      `Ism: <b>${esc(p.name)}</b>\nDaraja: <b>${esc(p.level)}</b>\n` +
      (p.goal ? `Maqsad: ${esc(p.goal)}\n` : "") +
      (p.linked ? `🔗 deutschkompass.uz hisobi ulangan` : `🔗 Sayt hisobi ulanmagan. Uni ilovadagi Profil bo‘limida ulash mumkin.`),
      [[app("👤 Profilni ochish", "profile")], [back]],
    );
  }

  const renderError = () => say("⚠️ Ma’lumotni hozir olib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.", [[back]]);
  const renderUnknown = () => say("Kerakli bo‘limni tanlang 👇", mainKeyboard());

  return { tabUrl, mainKeyboard, renderStart, renderSection, renderProgress, renderProfile, renderError, renderUnknown };
}

// Classify an incoming update. null = ignore. Private chats only: web_app buttons and personal data belong there.
export function route(update) {
  const cb = update?.callback_query;
  const msg = cb ? cb.message : update?.message;
  if (!msg?.chat || msg.chat.type !== "private") return null;
  const from = (cb ?? msg).from ?? {};
  const base = { chatId: msg.chat.id, fromId: from.id, firstName: from.first_name ?? "" };
  if (cb) {
    const known = cb.data === "menu" || MENU.some((m) => m.intent === cb.data);
    return { ...base, callbackId: cb.id, intent: cb.data === "menu" ? "start" : known ? cb.data : "unknown" };
  }
  const t = (msg.text ?? "").trim();
  const cmd = /^\/([a-z]+)(?:@\w+)?(?:\s|$)/i.exec(t)?.[1].toLowerCase();
  if (cmd) {
    if (["start", "menu", "help"].includes(cmd)) return { ...base, intent: "start" };
    return { ...base, intent: MENU.some((m) => m.intent === cmd) ? cmd : "unknown" };
  }
  const word = t.toLowerCase();
  const hit = MENU.find((m) => word === m.text.toLowerCase() || word === m.text.toLowerCase().replace(/^\S+\s/, ""));
  return { ...base, intent: hit ? hit.intent : "unknown" };
}

// Progress from a user_data row, same fields and rules as the web SRS. Days are Tashkent days, like the app's users.
export function quickStats(data, now = new Date()) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent" }).format(now);
  const prev = (s) => new Date(Date.parse(s + "T00:00:00Z") - 864e5).toISOString().slice(0, 10);
  let words = 0, learned = 0, due = 0;
  for (const c of data?.fc?.cols || []) for (const k of c.cards || []) {
    words++;
    const s = k.srs;
    if (s && s.tries) { if (s.interval >= 21) learned++; if (s.due <= today) due++; }
  }
  const days = new Set((data?.log || []).map((e) => e.d));
  let streak = 0, d = days.has(today) ? today : prev(today);
  while (days.has(d)) { streak++; d = prev(d); }
  return { words, learned, due, streak };
}
