/* DEUTSCH KOMPASS · Certificate PDF (browser). Vendored, MIT/free libraries, loaded only when a PDF is made:
   pdf-lib (MIT), @pdf-lib/fontkit (MIT), qrcode-generator (MIT), DejaVu Sans (free licence, see vendor/).
   Output: A4 landscape, navy ground, gold details, white logo, unique number, holder name, level or
   achievement, issue date, issuer, a disclaimer, and a QR code that opens the public verification page. */

const CERT_NAVY = [11 / 255, 30 / 255, 61 / 255];
const CERT_GOLD = [212 / 255, 175 / 255, 55 / 255];
const CERT_INK = [1, 1, 1];
const CERT_MUTED = [0.80, 0.85, 0.92];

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

/* opts: { certificate_no, holder_name, kind, level, course, achievement, title_de, body_de,
           issued_at, verify_url, config_version, logoUrl, fontRegularUrl, fontBoldUrl } */
async function certMakePdf(opts) {
  await certLoadLibs();
  const { PDFDocument, rgb, StandardFonts } = window.PDFLib;
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(window.fontkit);
  const fetchBytes = async url => new Uint8Array(await (await fetch(url)).arrayBuffer());
  const reg = await pdf.embedFont(await fetchBytes(opts.fontRegularUrl || 'vendor/DejaVuSans.ttf'), { subset: true });
  const bold = await pdf.embedFont(await fetchBytes(opts.fontBoldUrl || 'vendor/DejaVuSans-Bold.ttf'), { subset: true });
  const page = pdf.addPage([842, 595]);
  const W = 842, H = 595;

  // ground
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(...CERT_NAVY) });
  // gold frame (outer and fine inner rule)
  page.drawRectangle({ x: 28, y: 28, width: W - 56, height: H - 56, borderColor: rgb(...CERT_GOLD), borderWidth: 2.2 });
  page.drawRectangle({ x: 38, y: 38, width: W - 76, height: H - 76, borderColor: rgb(...CERT_GOLD), borderWidth: 0.6, borderOpacity: 0.7 });

  // logo (white artwork, transparent background)
  try {
    const png = await pdf.embedPng(await fetchBytes(opts.logoUrl || 'assets/brand/dk-logo-white.png'));
    const lw = 190, lh = lw * png.height / png.width;
    page.drawImage(png, { x: 70, y: H - 70 - lh, width: lw, height: lh });
  } catch (e) { /* the certificate still renders without the logo */ }

  // title block
  const title = 'ZERTIFIKAT';
  const tw = bold.widthOfTextAtSize(title, 34);
  page.drawText(title, { x: (W - tw) / 2, y: 430, size: 34, font: bold, color: rgb(...CERT_GOLD) });
  const sub = opts.title_de || '';
  const sw = reg.widthOfTextAtSize(sub, 14);
  page.drawText(sub, { x: (W - sw) / 2, y: 404, size: 14, font: reg, color: rgb(...CERT_MUTED) });

  const lead = 'Hiermit wird bestätigt, dass';
  const lw2 = reg.widthOfTextAtSize(lead, 13);
  page.drawText(lead, { x: (W - lw2) / 2, y: 362, size: 13, font: reg, color: rgb(...CERT_MUTED) });

  // holder name, scaled to fit
  let nameSize = 32; const name = opts.holder_name || '';
  while (nameSize > 16 && bold.widthOfTextAtSize(name, nameSize) > 620) nameSize -= 2;
  const nw = bold.widthOfTextAtSize(name, nameSize);
  page.drawText(name, { x: (W - nw) / 2, y: 320, size: nameSize, font: bold, color: rgb(...CERT_INK) });
  page.drawLine({ start: { x: 250, y: 306 }, end: { x: W - 250, y: 306 }, thickness: 0.8, color: rgb(...CERT_GOLD) });

  // body text
  const vars = { level: opts.level || '', course: opts.course || '', achievement: opts.achievement || '', config_version: opts.config_version || '' };
  const body = certFillTemplate(opts.body_de, vars);
  let y = 280;
  for (const line of certWrap(reg, body, 12, 600).slice(0, 4)) {
    const bw = reg.widthOfTextAtSize(line, 12);
    page.drawText(line, { x: (W - bw) / 2, y, size: 12, font: reg, color: rgb(...CERT_MUTED) });
    y -= 17;
  }

  // level badge for level certificates
  if (opts.kind === 'level' && opts.level) {
    const cx = W - 150, cy = 430, r = 44;
    page.drawCircle({ x: cx, y: cy, size: r, color: rgb(...CERT_GOLD) });
    page.drawCircle({ x: cx, y: cy, size: r - 6, borderColor: rgb(...CERT_NAVY), borderWidth: 1.2 });
    const lt = opts.level;
    const ltw = bold.widthOfTextAtSize(lt, 28);
    page.drawText(lt, { x: cx - ltw / 2, y: cy - 10, size: 28, font: bold, color: rgb(...CERT_NAVY) });
  }

  // footer: number and date (left), issuer and disclaimer (middle), verification QR (right)
  page.drawText('Nummer', { x: 70, y: 120, size: 8, font: reg, color: rgb(...CERT_MUTED) });
  page.drawText(opts.certificate_no || '', { x: 70, y: 104, size: 11, font: bold, color: rgb(...CERT_INK) });
  page.drawText('Ausgestellt am', { x: 70, y: 82, size: 8, font: reg, color: rgb(...CERT_MUTED) });
  page.drawText(certDate(opts.issued_at || new Date().toISOString()), { x: 70, y: 66, size: 11, font: reg, color: rgb(...CERT_INK) });

  const issuer = 'Ausgestellt von Deutsch Kompass';
  const iw = bold.widthOfTextAtSize(issuer, 11);
  page.drawText(issuer, { x: (W - iw) / 2 - 40, y: 104, size: 11, font: bold, color: rgb(...CERT_INK) });
  const disc = 'Plattform-Zertifikat von Deutsch Kompass. Kein offizielles Prüfungszeugnis des Goethe-Instituts, von telc oder einer staatlichen Stelle.';
  let dy = 86;
  for (const line of certWrap(reg, disc, 8, 380)) {
    page.drawText(line, { x: 300 - 40, y: dy, size: 8, font: reg, color: rgb(...CERT_MUTED) });
    dy -= 11;
  }

  // QR code (white quiet zone, navy-free modules for scanners)
  if (opts.verify_url) {
    const qr = window.qrcode(0, 'M');
    qr.addData(opts.verify_url); qr.make();
    const n = qr.getModuleCount(), quiet = 2, qs = 96, cell = qs / (n + 2 * quiet);
    const qx = W - 70 - qs - 10, qy = 70;
    page.drawRectangle({ x: qx - 6, y: qy - 6, width: qs + 12, height: qs + 12, color: rgb(1, 1, 1) });
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) page.drawRectangle({ x: qx + (c + quiet) * cell, y: qy + (n - 1 - r + quiet) * cell, width: cell, height: cell, color: rgb(0, 0, 0) });
    }
    const cap = 'Prüfen unter:';
    page.drawText(cap, { x: qx - 6, y: qy - 20, size: 7, font: reg, color: rgb(...CERT_MUTED) });
    // the address has no spaces: break it into lines that fit inside the frame
    const fit = (txt, maxW) => { const out = []; let cur = ''; for (const ch of txt) { if (reg.widthOfTextAtSize(cur + ch, 6.5) > maxW) { out.push(cur); cur = ch; } else cur += ch; } if (cur) out.push(cur); return out; };
    let ay = qy - 30;
    for (const line of fit(opts.verify_url, 128).slice(0, 4)) { page.drawText(line, { x: qx - 6, y: ay, size: 6.5, font: reg, color: rgb(...CERT_MUTED) }); ay -= 9; }
  }

  pdf.setTitle(`${opts.title_de || 'Zertifikat'} · ${opts.certificate_no || ''}`);
  pdf.setAuthor('Deutsch Kompass');
  pdf.setSubject('Plattform-Zertifikat von Deutsch Kompass');
  pdf.setCreator('Deutsch Kompass');
  return pdf.save();
}
