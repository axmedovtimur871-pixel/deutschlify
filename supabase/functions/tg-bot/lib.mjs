// Pure logic for the Deutsch Kompass Telegram bot — no Deno, no network, no DB.
// Imported by index.ts (the Edge Function) AND by reply.test.js (Node), so the behavior is tested directly.

export const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

// Telegram custom_emoji entities for every mapped emoji occurrence. UTF-16 offsets = JS string indices,
// exactly what the Bot API expects. Empty map -> [] (plain emoji, always valid for all users).
export function buildEntities(text, map) {
  const ents = [];
  for (const [emoji, id] of Object.entries(map || {})) {
    if (!id) continue;
    let from = 0;
    for (;;) {
      const i = text.indexOf(emoji, from);
      if (i < 0) break;
      ents.push({ type: "custom_emoji", offset: i, length: emoji.length, custom_emoji_id: id });
      from = i + emoji.length;
    }
  }
  return ents.sort((a, b) => a.offset - b.offset);
}

export function makeRenderers(appUrl) {
  const tabUrl = (s) => `${appUrl}?s=${s}`;
  const mainKeyboard = () => ({
    keyboard: [
      [{ text: "📚 Kurslar" }, { text: "🗂 Wortschatz" }],
      [{ text: "📝 Imtihonlar" }, { text: "📊 Progress" }],
      [{ text: "👤 Profil" }],
      [{ text: "🚀 Ilovani ochish", web_app: { url: appUrl } }],
    ],
    resize_keyboard: true,
    is_persistent: true,
    input_field_placeholder: "Menyudan tanlang yoki /start",
  });
  const openBtn = (label, s) => ({ inline_keyboard: [[{ text: label, web_app: { url: tabUrl(s) } }]] });

  function renderStart(firstName, emojiMap) {
    const name = esc(firstName) || "do‘stim";
    const text =
      `👋 Salom, <b>${name}</b>!\n\n` +
      `🧭 <b>Deutsch Kompass</b> — nemis tilini o‘rganishning aqlli yo‘li.\n\n` +
      `📚 <b>Kurslar</b> — A1’dan C1’gacha darslar\n` +
      `🗂 <b>Wortschatz</b> — shaxsiy so‘z boyligingiz va flashcardlar\n` +
      `📝 <b>Imtihonlar</b> — telc uslubidagi mock testlar\n` +
      `📊 <b>Progress</b> — har kungi o‘sishingiz\n\n` +
      `Hisobingiz va progressingiz <b>deutschkompass.uz</b> bilan bitta — hamma joyda sinxron. 🔄\n\n` +
      `Pastdagi menyudan boshlang yoki ilovani oching 👇`;
    const entities = buildEntities(text, emojiMap || {});
    const payload = { text, parse_mode: "HTML", reply_markup: mainKeyboard() };
    if (entities.length) { payload.entities = entities; delete payload.parse_mode; }
    return { method: "sendMessage", payload };
  }

  function renderSection(intent) {
    const M = {
      kurslar: { s: "lessons", btn: "📚 Kurslarni ochish", text: "📚 <b>Kurslar</b>\n\nA1’dan C1’gacha bosqichma-bosqich darslar, har darsda qisqa viktorina. Daraja ochilishi web bilan bir xil." },
      wortschatz: { s: "vocab", btn: "🗂 Wortschatz’ni ochish", text: "🗂 <b>Wortschatz</b>\n\nShaxsiy so‘zlaringiz, to‘plamlar va SM-2 bo‘yicha aqlli takrorlash (flashcardlar). Hammasi hisobingizga sinxron." },
      imtihonlar: { s: "exams", btn: "📝 Imtihonlarni ochish", text: "📝 <b>Imtihonlar</b>\n\ntelc uslubidagi mock testlar va natijalaringiz tarixi." },
    };
    const m = M[intent];
    return { method: "sendMessage", payload: { text: m.text, parse_mode: "HTML", reply_markup: openBtn(m.btn, m.s) } };
  }

  function renderProgress(stats) {
    if (!stats) {
      return { method: "sendMessage", payload: {
        text: "📊 <b>Progress</b>\n\nHali ma’lumot yo‘q. Ilovani oching — avtomatik ro‘yxatdan o‘tasiz va birinchi so‘zlaringizni qo‘shasiz. 👇",
        parse_mode: "HTML", reply_markup: openBtn("🚀 Ilovani ochish", "home"),
      } };
    }
    const text =
      `📊 <b>Sizning progressingiz</b>\n\n` +
      `🗂 So‘zlar: <b>${stats.words}</b>\n` +
      `✅ O‘rganilgan: <b>${stats.learned}</b>\n` +
      `⏰ Bugun takrorlash: <b>${stats.due}</b>\n` +
      `🔥 Ketma-ketlik: <b>${stats.streak}</b> kun\n\n` +
      `Davom eting — har kuni oz-ozdan. 💪`;
    return { method: "sendMessage", payload: { text, parse_mode: "HTML", reply_markup: openBtn("📊 Batafsil ko‘rish", "home") } };
  }

  function renderProfile(profile) {
    if (!profile) {
      return { method: "sendMessage", payload: {
        text: "👤 <b>Profil</b>\n\nHali profilingiz yo‘q. Ilovani oching — avtomatik hisob ochiladi. 👇",
        parse_mode: "HTML", reply_markup: openBtn("🚀 Ilovani ochish", "profile"),
      } };
    }
    const text =
      `👤 <b>Profil</b>\n\n` +
      `Ism: <b>${esc(profile.name)}</b>\n` +
      `Daraja: <b>${esc(profile.level)}</b>\n` +
      (profile.goal ? `🎯 Maqsad: ${esc(profile.goal)}\n` : "") +
      `\nProfilni ilovada tahrirlashingiz mumkin.`;
    return { method: "sendMessage", payload: { text, parse_mode: "HTML", reply_markup: openBtn("👤 Profilni ochish", "profile") } };
  }

  return { tabUrl, mainKeyboard, openBtn, renderStart, renderSection, renderProgress, renderProfile };
}

// Classify an incoming update into an intent. null = ignore.
export function route(update) {
  const msg = update?.message ?? update?.edited_message;
  if (!msg || !msg.chat) return null;
  const chatId = msg.chat.id;
  const fromId = msg.from?.id;
  const firstName = msg.from?.first_name ?? "";
  const t = (msg.text ?? "").trim();
  if (!t) return null;
  if (/^\/start\b/.test(t)) return { intent: "start", chatId, firstName, fromId };
  const map = {
    "📚 Kurslar": "kurslar", "Kurslar": "kurslar",
    "🗂 Wortschatz": "wortschatz", "Wortschatz": "wortschatz",
    "📝 Imtihonlar": "imtihonlar", "Imtihonlar": "imtihonlar",
    "📊 Progress": "progress", "Progress": "progress",
    "👤 Profil": "profil", "Profil": "profil",
    "🚀 Ilovani ochish": "open", "Ilovani ochish": "open",
  };
  const intent = map[t];
  if (intent) return { intent, chatId, firstName, fromId };
  if (/^\/(help|menu)\b/.test(t)) return { intent: "start", chatId, firstName, fromId };
  return { intent: "unknown", chatId, firstName, fromId };
}

// Lightweight progress from a user_data JSON row (same fields as the web SRS, no import).
export function quickStats(data) {
  const today = new Date().toISOString().slice(0, 10);
  const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const cols = (data?.fc?.cols) || [];
  let words = 0, learned = 0, due = 0;
  for (const c of cols) for (const k of (c.cards || [])) {
    words++;
    const s = k.srs;
    if (s && s.tries) { if (s.interval >= 21) learned++; if (s.due <= today) due++; }
  }
  const days = new Set(((data?.log) || []).map((e) => e.d));
  let streak = 0, d = days.has(today) ? today : addDays(today, -1);
  while (days.has(d)) { streak++; d = addDays(d, -1); }
  return { words, learned, due, streak };
}
