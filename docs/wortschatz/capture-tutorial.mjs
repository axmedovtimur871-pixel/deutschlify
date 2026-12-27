/**
 * Rohaufnahme (B-Roll) für das Wortschatz-Tutorial.
 *
 * Erzeugt eine echte Browseraufnahme der live Wortschatz-Seite mit Playwright,
 * choreografiert nach docs/wortschatz/TUTORIAL_STORYBOARD.md. Die Datei liefert nur
 * das Bild (ohne Stimme/Musik); Ton + Untertitel werden anschließend gemischt
 * (siehe assets/wortschatz/README.md).
 *
 * Voraussetzungen:
 *   - node + playwright (im Projekt vorhanden)
 *   - eine erreichbare URL der Seite (lokal serviert oder live)
 *   - für die Szenen 5–7 ein Testkonto (keine echten Nutzerdaten!)
 *
 * Nutzung:
 *   BASE_URL=http://localhost:8080 \
 *   TEST_EMAIL=... TEST_PASSWORD=... \
 *   node docs/wortschatz/capture-tutorial.mjs
 *
 * Ergebnis: docs/wortschatz/out/tutorial-raw.webm (1920x1080)
 * Danach nach MP4 wandeln, siehe assets/wortschatz/README.md.
 */
import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import path from 'path';

const BASE = process.env.BASE_URL || 'http://localhost:8080';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out');
const wait = ms => new Promise(r => setTimeout(r, ms));

const run = async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    recordVideo: { dir: OUT, size: { width: 1920, height: 1080 } },
  });
  const page = await context.newPage();

  // --- Szene 1 (0–10s): Mein Wortschatz öffnen ---
  await page.goto(BASE + '/#vocab', { waitUntil: 'networkidle' });
  await page.waitForSelector('.wz-hero', { timeout: 15000 });
  await wait(10000);

  // --- Szene 2 (10–22s): Themen, eine Karte öffnen ---
  await page.click('.wz-tab:has-text("Mavzular")').catch(() => {});
  await wait(4000);
  await page.click('.wz-topic');          // erste echte Themenkarte
  await wait(8000);

  // --- Szene 3 (22–42s): Wortkarte aufklappen ---
  await page.click('.wz-row summary');
  await wait(4000);
  await page.mouse.wheel(0, 240);          // langsam durch die Felder scrollen
  await wait(16000);

  // --- Szene 4 (42–52s): Suche + CEFR-Filter ---
  await page.fill('.wz-search', 'Umwelt').catch(() => {});
  await wait(4000);
  await page.click('.wz-chip:has-text("B1")').catch(() => {});
  await wait(6000);

  // --- Szene 5 (52–63s): speichern + Meine Wörter (Testkonto) ---
  await page.click('.wz-row .star').catch(() => {});
  await wait(4000);
  await page.click('.wz-tab:has-text("Meine Wörter")').catch(() => {});
  await wait(7000);

  // --- Szene 6 (63–76s): Lernmodus ---
  await page.click('.wz-tab:has-text("Lernmodus")').catch(() => {});
  await wait(13000);

  // --- Szene 7 (76–85s): Fortschritt ---
  await page.click('.wz-tab:has-text("Fortschritt")').catch(() => {});
  await wait(9000);

  // --- Szene 8 (85–90s): Branding ---
  await page.click('.wz-tab:has-text("Mavzular")').catch(() => {});
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await wait(5000);

  await context.close();   // schreibt die Videodatei
  await browser.close();
  console.log('Fertig →', OUT);
};

run().catch(e => { console.error(e); process.exit(1); });
