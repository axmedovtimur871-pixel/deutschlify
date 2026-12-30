/* DEUTSCH KOMPASS · Certificate PDF (browser). See docs/certificates/design/DESIGN_BRIEF.md.
   Vendored, free licences (see vendor/): pdf-lib (MIT), @pdf-lib/fontkit (MIT), qrcode-generator (MIT),
   Playfair Display (SIL OFL 1.1), DejaVu Sans (free licence). Loaded only when a PDF is made.
   A4 landscape. Navy ground, ivory text, gold details, a level medallion in a tier metal, the Deutsch Kompass
   logo, number, holder, date, issuer, disclaimer and a QR code that opens the public verification page. */

const CERT_PAGE = { W: 842, H: 595 };
const CERT_C = {
  navy: [11 / 255, 30 / 255, 61 / 255],
  ivory: [247 / 255, 241 / 255, 227 / 255],
  muted: [0.74, 0.79, 0.86],
  gold: [212 / 255, 175 / 255, 55 / 255],
  black: [0.04, 0.04, 0.05],
  red: [199 / 255, 16 / 255, 46 / 255],
};
// Medallion metal per level (tier). Each level is distinct at a glance.
const CERT_TIER = {
  A1: { metal: [198 / 255, 138 / 255, 86 / 255], name: 'Kupfer' },
  A2: { metal: [201 / 255, 210 / 255, 222 / 255], name: 'Silber' },
  B1: { metal: [212 / 255, 175 / 255, 55 / 255], name: 'Gold' },
  B2: { metal: [79 / 255, 180 / 255, 138 / 255], name: 'Jade' },
  C1: { metal: [199 / 255, 16 / 255, 46 / 255], name: 'Granat' },
};
// What the level means for the holder. Deutsch Kompass wording in plain German (not a copy of any reference framework).
const CERT_CANDO = {
  A1: 'Kann vertraute Alltagswörter verstehen und einfache Sätze bilden.',
  A2: 'Kann Alltagssituationen bewältigen und kurze, einfache Gespräche führen.',
  B1: 'Kann die wichtigsten Punkte klarer Standardtexte verstehen und sich zu vertrauten Themen äußern.',
  B2: 'Kann komplexe Texte verstehen und sich spontan und klar zu vielen Themen äußern.',
  C1: 'Kann anspruchsvolle Texte verstehen und sich flüssig und präzise ausdrücken.',
};

function certLoadScript(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => fail(new Error('load ' + src));
    document.head.appendChild(s);
  });
}
async function certLoadLibs() {
  if (window.PDFLib && window.fontkit && window.qrcode) return;
  if (!window.PDFLib) await certLoadScript('vendor/pdf-lib.min.js');
  if (!window.fontkit) await certLoadScript('vendor/fontkit.umd.min.js');
  if (!window.qrcode) await certLoadScript('vendor/qrcode-generator.js');
}
function certFillTemplate(text, vars) {
  return String(text || '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : ''));
}
function certWrap(font, text, size, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = []; let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) cur = next;
    else { if (cur) lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function certDate(iso) {
  const d = new Date(iso);
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`;
}
// Scale a text size down until it fits the given width.
function certFitSize(font, text, max, min, width) {
  let s = max;
  while (s > min && font.widthOfTextAtSize(text, s) > width) s -= 1;
  return s;
}

/* opts: { certificate_no, holder_name, kind, level, course, achievement, title_de, body_de,
           issued_at, verify_url, config_version, logoUrl, fonts? } */
async function certMakePdf(opts) {
  await certLoadLibs();
  const { PDFDocument, rgb, degrees } = window.PDFLib;
  const { W, H } = CERT_PAGE;
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(window.fontkit);
  const bytes = async url => new Uint8Array(await (await fetch(url)).arrayBuffer());
  const serifSemi = await pdf.embedFont(await bytes('vendor/PlayfairDisplay-SemiBold.ttf'), { subset: true });
  const serifItalic = await pdf.embedFont(await bytes('vendor/PlayfairDisplay-Italic.ttf'), { subset: true });
  const sans = await pdf.embedFont(await bytes('vendor/DejaVuSans.ttf'), { subset: true });
  const sansBold = await pdf.embedFont(await bytes('vendor/DejaVuSans-Bold.ttf'), { subset: true });
  const page = pdf.addPage([W, H]);
  const ivory = rgb(...CERT_C.ivory), muted = rgb(...CERT_C.muted), gold = rgb(...CERT_C.gold);
  const isLevel = opts.kind === 'level' && opts.level;
  const tier = isLevel ? CERT_TIER[opts.level] : null;
  const cx = W / 2;

  // 1) ground and security pattern (very faint concentric rings behind the title)
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(...CERT_C.navy) });
  for (const r of [150, 190, 230, 270]) {
    page.drawCircle({ x: cx, y: 388, size: r, borderColor: gold, borderWidth: 0.35, borderOpacity: 0.12 });
  }

  // 2) gold double frame with four diamonds at the corners
  page.drawRectangle({ x: 28, y: 28, width: W - 56, height: H - 56, borderColor: gold, borderWidth: 2.2 });
  page.drawRectangle({ x: 38, y: 38, width: W - 76, height: H - 76, borderColor: gold, borderWidth: 0.6, borderOpacity: 0.75 });
  for (const [x, y] of [[28, 28], [W - 28, 28], [28, H - 28], [W - 28, H - 28]]) {
    page.drawRectangle({ x: x - 4, y: y - 4, width: 8, height: 8, color: gold, rotate: degrees(45) });
  }

  // 3) logo (white artwork, transparent background), top left
  try {
    const png = await pdf.embedPng(await bytes(opts.logoUrl || 'assets/brand/dk-logo-white.png'));
    const lw = 176, lh = lw * png.height / png.width;
    page.drawImage(png, { x: 68, y: H - 62 - lh, width: lw, height: lh });
  } catch (e) { /* certificate still renders without the logo */ }

  // 4) title block: tricolour accent, title, subtitle
  const bw = 54, bh = 3.2, by = 470;
  // red and gold, as in the logo swoosh (black would vanish on the navy ground)
  page.drawRectangle({ x: cx - bw / 2, y: by, width: bw, height: bh, color: rgb(...CERT_C.red) });
  page.drawRectangle({ x: cx - bw / 2, y: by + bh, width: bw, height: bh, color: gold });
  const title = 'Zertifikat';
  page.drawText(title, { x: cx - serifSemi.widthOfTextAtSize(title, 50) / 2, y: 412, size: 50, font: serifSemi, color: gold });
  const sub = opts.title_de || '';
  page.drawText(sub, { x: cx - serifItalic.widthOfTextAtSize(sub, 17) / 2, y: 384, size: 17, font: serifItalic, color: muted });

  // 5) holder name with the lead-in and a gold rule
  const lead = 'Hiermit wird bestätigt, dass';
  page.drawText(lead, { x: cx - serifItalic.widthOfTextAtSize(lead, 15) / 2, y: 350, size: 15, font: serifItalic, color: muted });
  const name = opts.holder_name || '';
  const ns = certFitSize(serifSemi, name, 44, 20, 600);
  page.drawText(name, { x: cx - serifSemi.widthOfTextAtSize(name, ns) / 2, y: 306, size: ns, font: serifSemi, color: ivory });
  page.drawLine({ start: { x: cx - 170, y: 292 }, end: { x: cx + 170, y: 292 }, thickness: 0.8, color: gold });

  // 6) what the level means, then the body text
  let y = 268;
  if (isLevel && CERT_CANDO[opts.level]) {
    const cando = CERT_CANDO[opts.level];
    page.drawText(cando, { x: cx - serifItalic.widthOfTextAtSize(cando, 15) / 2, y, size: 15, font: serifItalic, color: ivory });
    y -= 26;
  }
  const body = certFillTemplate(opts.body_de, { level: opts.level || '', course: opts.course || '', achievement: opts.achievement || '', config_version: opts.config_version || '' });
  // Course and achievement have no level statement: the body is set a little larger and a divider of three gold
  // diamonds closes the open area above the footer, so their composition is as deliberate as the level certificates.
  const bodySize = isLevel ? 9.5 : 11;
  for (const line of certWrap(sans, body, bodySize, 560).slice(0, 3)) {
    page.drawText(line, { x: cx - sans.widthOfTextAtSize(line, bodySize) / 2, y, size: bodySize, font: sans, color: muted });
    y -= bodySize + 3.5;
  }
  if (!isLevel) {
    const dy = 172;
    page.drawLine({ start: { x: cx - 150, y: dy }, end: { x: cx - 22, y: dy }, thickness: 0.6, color: gold, opacity: 0.7 });
    page.drawLine({ start: { x: cx + 22, y: dy }, end: { x: cx + 150, y: dy }, thickness: 0.6, color: gold, opacity: 0.7 });
    for (const dx of [-12, 0, 12]) {
      page.drawRectangle({ x: cx + dx - 2.6, y: dy - 2.6, width: 5.2, height: 5.2, color: gold, rotate: degrees(45) });
    }
  }

  // 7) medallion, top right: level tier for level certificates; a check mark (course) or a star (achievement)
  const medal = isLevel ? { metal: tier.metal, text: opts.level, font: sansBold, size: 30 }
    : opts.kind === 'course' ? { metal: CERT_TIER.B1.metal, text: '\u2713', font: sansBold, size: 30 }
    : { metal: CERT_TIER.A2.metal, text: '\u2605', font: sansBold, size: 28 };
  {
    const mx = W - 150, my = 418, r = 44;
    page.drawCircle({ x: mx, y: my, size: r + 8, color: rgb(...medal.metal) });
    page.drawCircle({ x: mx, y: my, size: r + 8, borderColor: rgb(...CERT_C.navy), borderWidth: 0.6, borderOpacity: 0.5 });
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      page.drawCircle({ x: mx + Math.cos(a) * (r + 3.5), y: my + Math.sin(a) * (r + 3.5), size: 1.1, color: rgb(...CERT_C.navy) });
    }
    page.drawCircle({ x: mx, y: my, size: r - 4, color: rgb(...CERT_C.navy) });
    page.drawCircle({ x: mx, y: my, size: r - 8, borderColor: rgb(...medal.metal), borderWidth: 0.9 });
    const ls = medal.size;
    page.drawText(medal.text, { x: mx - medal.font.widthOfTextAtSize(medal.text, ls) / 2, y: my - ls / 3, size: ls, font: medal.font, color: rgb(...medal.metal) });
  }

  // 8) footer: number and date (left), issuer and disclaimer (centre), verification QR (right)
  const footY = 128;
  page.drawText('Nummer', { x: 72, y: footY + 16, size: 8, font: sans, color: muted });
  page.drawText(opts.certificate_no || '', { x: 72, y: footY, size: 11, font: sansBold, color: ivory });
  page.drawText('Ausgestellt am', { x: 72, y: footY - 28, size: 8, font: sans, color: muted });
  page.drawText(certDate(opts.issued_at || new Date().toISOString()), { x: 72, y: footY - 44, size: 11, font: sans, color: ivory });

  const issuer = 'Ausgestellt von Deutsch Kompass';
  page.drawText(issuer, { x: cx - serifSemi.widthOfTextAtSize(issuer, 16) / 2, y: footY + 6, size: 16, font: serifSemi, color: ivory });
  const disc = 'Plattform-Zertifikat von Deutsch Kompass. Kein offizielles Prüfungszeugnis des Goethe-Instituts, von telc oder einer staatlichen Stelle.';
  let dy = footY - 12;
  for (const line of certWrap(sans, disc, 7.5, 330)) {
    page.drawText(line, { x: cx - sans.widthOfTextAtSize(line, 7.5) / 2, y: dy, size: 7.5, font: sans, color: muted });
    dy -= 10.5;
  }

  // 9) QR code on a white card with a quiet zone
  if (opts.verify_url) {
    const qr = window.qrcode(0, 'M');
    qr.addData(opts.verify_url); qr.make();
    const n = qr.getModuleCount(), quiet = 2, qs = 92, cell = qs / (n + 2 * quiet);
    const qx = W - 72 - qs - 8, qy = 104;
    page.drawRectangle({ x: qx - 6, y: qy - 6, width: qs + 12, height: qs + 12, color: rgb(1, 1, 1) });
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) page.drawRectangle({ x: qx + (c + quiet) * cell, y: qy + (n - 1 - r + quiet) * cell, width: cell, height: cell, color: rgb(0, 0, 0) });
    }
    page.drawText('Echtheit prüfen', { x: qx - 6, y: qy - 18, size: 7.5, font: sansBold, color: ivory });
    // the address has no spaces: break it into lines that fit inside the frame
    const fit = (txt, maxW) => { const out = []; let cur = ''; for (const ch of txt) { if (sans.widthOfTextAtSize(cur + ch, 6) > maxW) { out.push(cur); cur = ch; } else cur += ch; } if (cur) out.push(cur); return out; };
    let ay = qy - 28;
    for (const line of fit(opts.verify_url, 120).slice(0, 3)) { page.drawText(line, { x: qx - 6, y: ay, size: 6, font: sans, color: muted }); ay -= 8; }
  }

  pdf.setTitle(`${opts.title_de || 'Zertifikat'} · ${opts.certificate_no || ''}`);
  pdf.setAuthor('Deutsch Kompass');
  pdf.setSubject('Plattform-Zertifikat von Deutsch Kompass');
  pdf.setCreator('Deutsch Kompass');
  return pdf.save();
}
