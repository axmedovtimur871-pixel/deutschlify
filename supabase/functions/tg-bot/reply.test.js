// Token-free unit test for the Telegram bot's routing/rendering (no network, no DB, no deploy).
// Run: node supabase/functions/tg-bot/reply.test.js
import { makeRenderers, route, quickStats, buildEntities } from "./lib.mjs";
import assert from "node:assert";

const APP = "https://deutschkompass.uz/tg";
const R = makeRenderers(APP);
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log("ok  -", name); } catch (e) { fail++; console.log("FAIL-", name, "\n   ", e.message); } };

const msg = (text, first = "Timur", id = 12345) => ({ message: { chat: { id: 999 }, from: { id, first_name: first }, text } });

// routing
t("/start routed", () => assert.equal(route(msg("/start")).intent, "start"));
t("/start@bot routed", () => assert.equal(route(msg("/start@DeutschKompassBot")).intent, "start"));
t("Kurslar button routed", () => assert.equal(route(msg("📚 Kurslar")).intent, "kurslar"));
t("Wortschatz routed", () => assert.equal(route(msg("🗂 Wortschatz")).intent, "wortschatz"));
t("Imtihonlar routed", () => assert.equal(route(msg("📝 Imtihonlar")).intent, "imtihonlar"));
t("Progress routed", () => assert.equal(route(msg("📊 Progress")).intent, "progress"));
t("Profil routed", () => assert.equal(route(msg("👤 Profil")).intent, "profil"));
t("plain text -> unknown", () => assert.equal(route(msg("salom")).intent, "unknown"));
t("non-message ignored", () => assert.equal(route({ my_chat_member: {} }), null));
t("carries fromId + firstName", () => { const r = route(msg("/start", "Aziza", 777)); assert.equal(r.fromId, 777); assert.equal(r.firstName, "Aziza"); });

// start message
t("start greets by name", () => assert.ok(R.renderStart("Aziza", {}).payload.text.includes("Aziza")));
t("start escapes HTML in name", () => assert.ok(R.renderStart("<b>x", {}).payload.text.includes("&lt;b&gt;x")));
t("start has reply keyboard with 4 rows", () => assert.equal(R.renderStart("T", {}).payload.reply_markup.keyboard.length, 4));
t("start has web_app Open button -> app url", () => {
  const kb = R.renderStart("T", {}).payload.reply_markup.keyboard;
  const open = kb.flat().find((b) => b.web_app);
  assert.equal(open.web_app.url, APP);
  assert.ok(open.text.includes("Ilovani ochish"));
});
t("start keyboard is persistent + resized", () => {
  const rm = R.renderStart("T", {}).payload.reply_markup;
  assert.equal(rm.is_persistent, true); assert.equal(rm.resize_keyboard, true);
});
t("start default uses HTML parse_mode, no entities", () => {
  const p = R.renderStart("T", {}).payload;
  assert.equal(p.parse_mode, "HTML"); assert.ok(!p.entities);
});

// custom emoji entities
t("custom emoji map -> entities, drops parse_mode", () => {
  const p = R.renderStart("T", { "🧭": "5370870893167698944" }).payload;
  assert.ok(Array.isArray(p.entities) && p.entities.length >= 1);
  assert.equal(p.entities[0].type, "custom_emoji");
  assert.equal(p.entities[0].custom_emoji_id, "5370870893167698944");
  assert.ok(!p.parse_mode, "parse_mode must be removed when sending entities");
});
t("entity offset is correct UTF-16 index", () => {
  const text = "ab🧭cd🧭";
  const ents = buildEntities(text, { "🧭": "id" });
  assert.equal(ents.length, 2);
  assert.equal(ents[0].offset, 2);
  assert.equal(ents[0].length, 2); // 🧭 is a surrogate pair
  assert.equal(text.indexOf("🧭"), ents[0].offset);
});
t("empty map -> no entities", () => assert.equal(buildEntities("🧭x", {}).length, 0));

// section buttons open the right tab via web_app
for (const [intent, s] of [["kurslar", "lessons"], ["wortschatz", "vocab"], ["imtihonlar", "exams"]]) {
  t(`${intent} opens ?s=${s}`, () => {
    const btn = R.renderSection(intent).payload.reply_markup.inline_keyboard[0][0];
    assert.equal(btn.web_app.url, `${APP}?s=${s}`);
  });
}

// progress / profile
t("progress(null) prompts to open app", () => assert.ok(R.renderProgress(null).payload.text.includes("Ilovani oching")));
t("progress shows stats", () => {
  const txt = R.renderProgress({ words: 12, learned: 3, due: 4, streak: 5 }).payload.text;
  assert.ok(txt.includes("12") && txt.includes("5"));
});
t("profile(null) prompts open", () => assert.ok(R.renderProfile(null).payload.reply_markup.inline_keyboard[0][0].web_app.url.includes("s=profile")));
t("profile shows name/level", () => {
  const txt = R.renderProfile({ name: "Aziza", level: "B1", goal: "" }).payload.text;
  assert.ok(txt.includes("Aziza") && txt.includes("B1"));
});

// quickStats from a user_data row (matches web fc/log shape)
t("quickStats counts words/learned/due", () => {
  const today = new Date().toISOString().slice(0, 10);
  const data = { fc: { cols: [{ cards: [
    { srs: { tries: 2, interval: 30, due: today } },      // learned + due
    { srs: { tries: 1, interval: 2, due: today } },        // due, not learned
    { srs: { tries: 0 } },                                  // fresh
    {},                                                     // fresh
  ] }] }, log: [{ d: today }] };
  const s = quickStats(data);
  assert.equal(s.words, 4); assert.equal(s.learned, 1); assert.equal(s.due, 2); assert.equal(s.streak, 1);
});
t("quickStats empty safe", () => { const s = quickStats({}); assert.deepEqual(s, { words: 0, learned: 0, due: 0, streak: 0 }); });

console.log("\n" + (fail === 0 ? "ALL PASS" : "FAILURES: " + fail) + ` (${pass}/${pass + fail})`);
process.exit(fail === 0 ? 0 : 1);
