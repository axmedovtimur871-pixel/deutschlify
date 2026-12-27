/**
 * Echte Browseraufnahme der Szenen 1–4 (0–52s) des Wortschatz-Tutorials.
 *
 * Nimmt die ECHTE Wortschatz-Seite (index.html) in einem echten Browser auf und
 * speist dabei die PROJEKTEIGENEN Seed-Daten (supabase/seed/data/wortschatz_700.json)
 * per Request-Interception ein – es wird NICHTS in die Datenbank geschrieben und
 * nichts veröffentlicht. So erscheinen die 20 realen Themen und reale Wortkarten,
 * obwohl die Produktions-Tabelle `vocabulary` noch leer ist.
 *
 * Diese vier Szenen brauchen keinen Login (Gast-Ansicht). Szenen 5–7 (Speichern,
 * Lernmodus, Fortschritt) erfordern ein Testkonto – siehe capture-tutorial.mjs.
 *
 * Voraussetzung: index.html lokal servieren (gleiche Herkunft), z. B.:
 *   npx http-server . -p 8099    (oder ein beliebiger statischer Server mit Range-Support)
 *
 * Nutzung:
 *   BASE_URL=http://localhost:8099 node docs/wortschatz/capture-scenes-1-4.mjs
 *
 * Ergebnis: docs/wortschatz/out/<raw>.webm  → danach z. B.:
 *   ffmpeg -ss <vorlauf> -i <raw>.webm -c:v libx264 -pix_fmt yuv420p -crf 20 \
 *     -preset slow -movflags +faststart -an out/tutorial-raw-scenes1-4.mp4
 */
import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import fs from 'fs';
import path from 'path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const BASE = process.env.BASE_URL || 'http://localhost:8099';
const OUT = path.join(HERE, 'out');
fs.mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));

// --- projekteigene Seed-Daten in die REST-Antwortform bringen ---
const seed = JSON.parse(fs.readFileSync(path.join(ROOT, 'supabase/seed/data/wortschatz_700.json'), 'utf8'));
const stripArt = (lemma, _a) => { const m = (lemma || '').match(/^(der|die|das)\s+(.+)$/i); return m ? m[2] : lemma; };
const topics = JSON.stringify(seed.topics.map(t => ({ id: t.id, title_de: t.title_de, title_uz: t.title_uz, sort_order: t.sort_order, target_entries: t.target_entries })));
const entries = JSON.stringify(seed.entries.map(e => ({
  id: e.id, source_key: e.id, topic_id: e.topic_id, sort_order: e.sort_order,
  de_word: stripArt(e.lemma, e.article), article: e.article || '', plural: e.plural || '',
  pos: e.part_of_speech || '', uz_meaning: e.translation_uz || '', explanation_de: e.explanation_de || '',
  example_de: e.example_de || '', example_uz: e.example_uz || '', synonyms_de: e.synonyms_de || '',
  word_family: e.word_family || '', level: e.cefr || '', audio_text: e.audio_text || ''
})));

const run = async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, recordVideo: { dir: OUT, size: { width: 1920, height: 1080 } } });
  const p = await ctx.newPage();
  await p.route('**/rest/v1/vocabulary_topics*', r => r.fulfill({ status: 200, contentType: 'application/json', body: topics }));
  await p.route('**/rest/v1/vocabulary?*', r => r.fulfill({ status: 200, contentType: 'application/json', body: entries }));
  await p.route('**/rest/v1/user_vocabulary*', r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));

  let cx = 960, cy = 540;
  const moveTo = async (sel, opt) => { const el = await p.$(sel); if (!el) return; const b = await el.boundingBox(); if (!b) return; const tx = b.x + (opt?.dx ?? b.width / 2), ty = b.y + (opt?.dy ?? b.height / 2); for (let i = 1; i <= 22; i++) { await p.mouse.move(cx + (tx - cx) * i / 22, cy + (ty - cy) * i / 22); await wait(12); } cx = tx; cy = ty; };
  const clickSel = async (sel, opt) => { await moveTo(sel, opt); await wait(220); await p.click(sel); };

  await p.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof window.nav === 'function');
  try { await p.waitForSelector('[data-as="skip"]', { timeout: 4000 }); await p.click('[data-as="skip"]'); await p.waitForSelector('.as-ov', { state: 'detached', timeout: 4000 }); } catch (e) {}
  await p.evaluate(() => window.nav('vocab'));
  await p.waitForSelector('.wz-hero');
  await p.waitForSelector('.wz-topic', { timeout: 10000 });
  try { const sk = await p.$('[data-as="skip"]'); if (sk) { await sk.click(); await p.waitForTimeout(400); } } catch (e) {}
  await p.mouse.move(960, 540); await wait(500);
  const start = Date.now();

  // Szene 1 (0–10s): Einführung
  await wait(3200); await p.mouse.wheel(0, 120); await wait(2600); await p.mouse.wheel(0, -120); await wait(3200);
  // Szene 2 (10–22s): Themen
  await moveTo('.wz-grid .wz-topic:nth-child(2)'); await wait(700);
  await moveTo('.wz-grid .wz-topic:nth-child(3)'); await wait(700);
  await moveTo('.wz-grid .wz-topic:nth-child(4)'); await wait(700); await wait(900);
  await clickSel('.wz-grid .wz-topic:nth-child(2)'); await p.waitForSelector('.wz-row', { timeout: 8000 }); await wait(5600);
  // Szene 3 (22–42s): Wortkarte
  await clickSel('.wz-list .wz-row:nth-child(2) summary'); await wait(2600);
  await p.mouse.wheel(0, 220); await wait(4200); await p.mouse.wheel(0, 200); await wait(4200); await p.mouse.wheel(0, -180); await wait(2600);
  await clickSel('.wz-list .wz-row:nth-child(3) summary'); await wait(3800); await p.mouse.wheel(0, -260); await wait(1800);
  // Szene 4 (42–52s): Suche + CEFR
  await moveTo('.wz-sel'); await wait(250); await p.selectOption('.wz-sel', ''); await wait(800);
  await clickSel('.wz-search'); for (const ch of 'Umwelt') { await p.keyboard.type(ch); await wait(165); } await wait(3000);
  await p.evaluate(() => { const s = document.querySelector('.wz-search'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(900);
  const b1 = await p.$('.wz-chip:has-text("B1")'); await clickSel(b1 ? '.wz-chip:has-text("B1")' : '.wz-chip:nth-child(3)'); await wait(3800);

  console.log('TRIM_SECONDS=' + ((start - 0) ? ((Date.now() - start) / 1000).toFixed(1) : '?') + ' (content started ~' + ((start) / 1000).toFixed(1) + 's after context) — trim the pre-roll before this.');
  await ctx.close();
  await browser.close();
  console.log('Raw video in', OUT);
};
run().catch(e => { console.error(e); process.exit(1); });
