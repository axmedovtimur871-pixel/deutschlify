// Routing and rendering of the Telegram bot (no network, no DB).
// Run: node --test supabase/functions/tg-bot/
import test from "node:test";
import assert from "node:assert/strict";
import { MENU, makeRenderers, premium, quickStats, route } from "./lib.mjs";

const APP = "https://app.example/";
const R = makeRenderers(APP);
const chat = { id: 9, type: "private" }, from = { id: 777, first_name: "Aziza" };
const msg = (text) => ({ message: { chat, from, text } });
const press = (data) => ({ callback_query: { id: "q", from, data, message: { chat, from: { id: 1, first_name: "Bot" } } } });

test("commands, typed words and menu labels reach their section", () => {
  for (const t of ["/start", "/start@DkBot", "/start ref", "/menu", "/help"]) assert.equal(route(msg(t)).intent, "start");
  for (const m of MENU) {
    assert.equal(route(msg(m.text)).intent, m.intent);
    assert.equal(route(msg(m.text.replace(/^\S+\s/, ""))).intent, m.intent);
  }
  assert.equal(route(msg("/progress")).intent, "progress");
  assert.equal(route(msg("/startx")).intent, "unknown");
  assert.equal(route(msg("salom")).intent, "unknown");
  assert.equal(route({ message: { chat, from } }).intent, "unknown");
});

test("groups, edits and other updates are ignored", () => {
  assert.equal(route({ message: { chat: { id: 1, type: "group" }, from, text: "/start" } }), null);
  assert.equal(route({ edited_message: { chat, from, text: "/start" } }), null);
  assert.equal(route({ my_chat_member: {} }), null);
});

test("every main-menu button does something the bot or the app handles", () => {
  const buttons = R.renderStart("T").payload.reply_markup.inline_keyboard.flat();
  assert.deepEqual(buttons.map((b) => b.text).sort(), MENU.map((m) => m.text).sort());
  for (const b of buttons) {
    if (b.web_app) assert.match(b.web_app.url, /^https:\/\/app\.example\/\?s=(home|lessons|vocab|exams)$/);
    else assert.equal(route(press(b.callback_data)).intent, b.callback_data);
  }
});

test("a button press identifies the person who pressed, not the bot", () => {
  const r = route(press("progress"));
  assert.equal(r.fromId, 777); assert.equal(r.callbackId, "q");
  assert.equal(route(press("menu")).intent, "start");
  assert.equal(route(press("bogus")).intent, "unknown");
});

test("user text is escaped", () => {
  assert.ok(R.renderStart("<b>x").payload.text.includes("&lt;b&gt;x"));
  assert.ok(R.renderProfile({ name: "<i>", level: "A1", goal: "a&b" }).payload.text.includes("a&amp;b"));
});

test("premium emoji keep the HTML formatting; bad ids are ignored", () => {
  const html = premium("🧭 <b>Hi</b>", { "🧭": "123" });
  assert.equal(html, '<tg-emoji emoji-id="123">🧭</tg-emoji> <b>Hi</b>');
  assert.equal(premium("🧭", { "🧭": '"><x' }), "🧭");
});

test("quickStats counts like the web, with Tashkent days", () => {
  const now = new Date("2027-01-01T20:30:00Z"); // already 2 January in Tashkent
  const s = quickStats({ fc: { cols: [{ cards: [
    { srs: { tries: 2, interval: 30, due: "2027-01-02" } }, { srs: { tries: 1, interval: 2, due: "2027-01-03" } }, { srs: { tries: 0 } }, {},
  ] }] }, log: [{ d: "2027-01-02" }, { d: "2027-01-01" }, { d: "2026-12-30" }] }, now);
  assert.deepEqual(s, { words: 4, learned: 1, due: 1, streak: 2 });
  assert.deepEqual(quickStats({}), { words: 0, learned: 0, due: 0, streak: 0 });
});
