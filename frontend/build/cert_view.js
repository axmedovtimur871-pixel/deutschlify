/* DEUTSCH KOMPASS · Certificate experience: the digital certificate, its detail view, QR code, sharing, PDF download,
   and the public verification page. Certificates are drawn in HTML/CSS (cv-*) and rendered to PDF by cert_pdf.js.
   Privacy: the holder's full name appears only on the owner's own view and PDF. Shares contain the certificate
   number and the verification link only. The public verification page shows initials. */

const CV_TIER = {
  A1: ['#C68A56', '#8B5A2B', 'Kupfer'], A2: ['#CDD5E1', '#7D8797', 'Silber'], B1: ['#D4AF37', '#8C6D12', 'Gold'],
  B2: ['#4FB48A', '#1F6E50', 'Jade'], C1: ['#C7102E', '#7A0A1C', 'Granat'],
};
const CV_CANDO = {
  A1: 'Kann vertraute Alltagswörter verstehen und einfache Sätze bilden.',
  A2: 'Kann Alltagssituationen bewältigen und kurze, einfache Gespräche führen.',
  B1: 'Kann die wichtigsten Punkte klarer Standardtexte verstehen und sich zu vertrauten Themen äußern.',
  B2: 'Kann komplexe Texte verstehen und sich spontan und klar zu vielen Themen äußern.',
  C1: 'Kann anspruchsvolle Texte verstehen und sich flüssig und präzise ausdrücken.',
};
const CV_KIND_TITLE = { level: 'Stufenzertifikat', course: 'Kursabschluss', achievement: 'Leistungsnachweis' };
const cvDe = iso => new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const cvVerifyUrl = code => location.origin + location.pathname + '#verify/' + code;
const cvShareText = c => `Mein Deutsch-Kompass-Zertifikat${c.level ? ' (Niveau ' + c.level + ')' : ''}. Prüfbar unter dem Link. Nummer ${c.certificate_no}.`;

// Certificate face (HTML/CSS). Same content as the PDF, drawn for the screen.
function cvFace(c, t, opts = {}) {
  const tier = c.level ? CV_TIER[c.level] : null;
  const metal = tier ? tier[0] : (c.kind === 'course' ? '#D4AF37' : '#CDD5E1');
  const medal = c.level || (c.kind === 'course' ? '✓' : '★');
  const name = opts.showName === false ? cvInitials(c.holder_name) : c.holder_name;
  const face = h('div', { class: 'cv-face' + (c.status === 'revoked' ? ' is-revoked' : ''), 'data-tier': c.level || c.kind },
    h('div', { class: 'cv-inner' },
      h('div', { class: 'cv-top' },
        h('img', { class: 'cv-logo', src: 'assets/brand/dk-logo-white.png', alt: 'Deutsch Kompass' }),
        h('div', { class: 'cv-medal', style: `--metal:${metal}` }, h('span', { text: medal }))),
      h('div', { class: 'cv-main' },
      h('div', { class: 'cv-flag', 'aria-hidden': 'true' }, h('i'), h('i')),
      h('h3', { class: 'cv-title', text: 'Zertifikat' }),
      h('p', { class: 'cv-sub', text: t && t.title_de || CV_KIND_TITLE[c.kind] }),
      h('p', { class: 'cv-lead', text: 'Hiermit wird bestätigt, dass' }),
      h('p', { class: 'cv-name', text: name }),
      h('span', { class: 'cv-rule' }),
      c.level ? h('p', { class: 'cv-cando', text: CV_CANDO[c.level] }) : h('p', { class: 'cv-cando', text: c.kind === 'course' ? 'Den Kurs erfolgreich abgeschlossen.' : 'Einen Meilenstein erreicht.' }),
      ),
      h('div', { class: 'cv-foot' },
        h('div', {}, h('small', { text: 'Nummer' }), h('b', { text: c.certificate_no })),
        h('div', {}, h('small', { text: 'Ausgestellt am' }), h('b', { text: cvDe(c.issued_at) })))),
    c.status === 'revoked' ? h('div', { class: 'cv-stamp', text: 'Widerrufen' }) : '');
  return face;
}
function cvInitials(name) {
  return String(name || '').trim().split(/\s+/).filter(Boolean).map(w => w[0].toUpperCase() + '.').join(' ');
}

// Medallion with a short reveal and a shimmer on hover (CSS only).
function cvMedal(c) {
  return h('div', { class: 'cv-badge', style: `--metal:${(c.level && CV_TIER[c.level]) ? CV_TIER[c.level][0] : '#D4AF37'}` },
    h('span', { text: c.level || (c.kind === 'course' ? '✓' : '★') }));
}

// Tilt with pointer position and a soft glare (desktop and touch), reduced motion keeps it flat.
function cvTilt(el) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', ((0.5 - y) * 7).toFixed(2) + 'deg');
    el.style.setProperty('--ry', ((x - 0.5) * 9).toFixed(2) + 'deg');
    el.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
    el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
  });
  el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
}

function cvCard(c, t, idx) {
  const card = h('article', { class: 'cv-card ' + (c.status === 'revoked' ? 'is-revoked' : ''), style: `--d:${idx * 90}ms`, tabindex: '0',
    role: 'button', 'aria-label': `${t.title_de || 'Zertifikat'} ${c.level || ''} öffnen`, onclick: () => cvZoom(c, t), onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cvZoom(c, t); } } },
    cvFace(c, t),
    h('div', { class: 'cv-meta' },
      h('div', {}, h('b', { text: CV_KIND_TITLE[c.kind] + (c.level ? ' · ' + c.level : '') }), h('small', { text: c.certificate_no })),
      h('span', { class: 'cv-pill ' + (c.status === 'valid' ? 'ok' : 'bad'), text: c.status === 'valid' ? 'Gültig' : 'Widerrufen' })),
    h('div', { class: 'cv-actions', onclick: e => e.stopPropagation() }, ...cvShareButtons(c, t, 'compact')));
  cvTilt(card);
  return card;
}

// Share and download. Telegram and LinkedIn use the public URL; the native sheet uses title, text and URL.
function cvShareButtons(c, t, mode) {
  const url = cvVerifyUrl(c.verification_code);
  const text = cvShareText(c);
  const tg = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  const li = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  const btn = (label, cls, fn, extra = {}) => h('button', { class: 'cv-btn ' + cls, type: 'button', onclick: fn, ...extra }, label);
  const list = [
    btn('PDF', 'primary', () => cvDownload(c, t)),
    h('a', { class: 'cv-btn ghost', href: tg, target: '_blank', rel: 'noopener noreferrer', text: 'Telegram' }),
    h('a', { class: 'cv-btn ghost', href: li, target: '_blank', rel: 'noopener noreferrer', text: 'LinkedIn' }),
    btn('Link kopieren', 'ghost', () => cvCopy(url)),
  ];
  if (navigator.share) list.push(btn('Teilen …', 'ghost', () => navigator.share({ title: t.title_de || 'Zertifikat', text, url }).catch(() => {})));
  return list;
}
async function cvCopy(url) {
  try { await navigator.clipboard.writeText(url); toast('Prüflink kopiert'); }
  catch (e) { toast('Kopieren nicht möglich. Bitte den Link markieren.'); }
}

// Zoom: a detail view with the certificate large, zoom steps, QR code and the facts.
function cvZoom(c, t) {
  const scale = { v: 1 };
  const face = cvFace(c, t);
  const stage = h('div', { class: 'cv-stage' }, h('div', { class: 'cv-zoomwrap' }, face));
  const level = h('span', { class: 'cv-zlevel', text: '100 %' });
  const setZoom = v => { scale.v = v; face.style.setProperty('--zoom', String(v)); level.textContent = Math.round(v * 100) + ' %'; };
  const qrBox = h('div', { class: 'cv-qr', 'aria-label': 'QR-Code zur Prüfung' });
  cvQr(c.verification_code).then(svg => { qrBox.innerHTML = svg; }).catch(() => { qrBox.textContent = ''; });
  const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  const overlay = h('div', { class: 'cv-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Zertifikat, Detailansicht', onclick: e => { if (e.target === overlay) close(); } },
    h('div', { class: 'cv-sheet' },
      h('div', { class: 'cv-bar' },
        h('div', { class: 'cv-zoomctl' },
          h('button', { class: 'cv-btn ghost', type: 'button', 'aria-label': 'Verkleinern', onclick: () => setZoom(Math.max(0.6, +(scale.v - 0.2).toFixed(2))) }, '−'),
          level,
          h('button', { class: 'cv-btn ghost', type: 'button', 'aria-label': 'Vergrößern', onclick: () => setZoom(Math.min(2, +(scale.v + 0.2).toFixed(2))) }, '+')),
        h('button', { class: 'cv-btn ghost', type: 'button', onclick: close, 'aria-label': 'Schließen' }, '✕')),
      stage,
      h('div', { class: 'cv-detail' },
        h('div', { class: 'cv-facts' },
          h('div', {}, h('small', { text: 'Art' }), h('b', { text: CV_KIND_TITLE[c.kind] })),
          h('div', {}, h('small', { text: 'Niveau' }), h('b', { text: c.level || '—' })),
          h('div', {}, h('small', { text: 'Nummer' }), h('b', { text: c.certificate_no })),
          h('div', {}, h('small', { text: 'Ausgestellt am' }), h('b', { text: cvDe(c.issued_at) })),
          h('div', {}, h('small', { text: 'Status' }), h('b', { text: c.status === 'valid' ? 'Gültig' : 'Widerrufen' }))),
        qrBox,
        h('div', { class: 'cv-actions' }, ...cvShareButtons(c, t, 'full')))));
  face.classList.add('cv-zoomable');
  face.addEventListener('dblclick', () => setZoom(scale.v > 1 ? 1 : 1.6));
  document.addEventListener('keydown', onKey);
  document.body.appendChild(overlay);
  overlay.querySelector('.cv-btn').focus();
}

// QR code as SVG text (generated in the browser from the verification link).
async function cvQr(code) {
  await certLoadLibs();
  const q = window.qrcode(0, 'M'); q.addData(cvVerifyUrl(code)); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}

async function cvDownload(c, t) {
  if (c.status !== 'valid') { toast('Widerrufene Zertifikate lassen sich nicht herunterladen.'); return; }
  const bytes = await certMakePdf({ certificate_no: c.certificate_no, holder_name: c.holder_name, kind: c.kind, level: c.level,
    course: c.course_key, achievement: c.achievement_key, title_de: t.title_de, body_de: t.body_de, issued_at: c.issued_at,
    verify_url: cvVerifyUrl(c.verification_code), config_version: LVL_CONFIG.version });
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = c.certificate_no + '.pdf';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// "Meine Zertifikate": the student's own certificates (RLS: own rows only).
async function certMyMain() {
  const root = $('cert-root'); if (!root) return;
  root.innerHTML = '';
  root.append(h('div', { class: 'cv-head' }, h('h1', { text: 'Meine Zertifikate' }),
    h('p', { class: 'tr', text: 'Deine Zertifikate. Tippe auf eine Karte für die Detailansicht.' })));
  if (!lmsUid()) { root.append(h('p', { class: 'tr', text: 'Melde dich an, um deine Zertifikate zu sehen.' })); return; }
  try {
    const [certs, tmpls] = await Promise.all([
      sbRest('GET', 'certificates?select=id,certificate_no,verification_code,kind,level,course_key,achievement_key,template_id,holder_name,status,issued_at,revoked_at,revoke_reason&order=issued_at.desc'),
      sbRest('GET', 'certificate_templates?select=id,kind,title_de,body_de')]);
    if (!certs.length) {
      root.append(h('div', { class: 'cv-empty' }, h('div', { class: 'cv-empty-medal', 'aria-hidden': 'true' }, h('span', { text: 'B1' })),
        h('h3', { text: 'Noch kein Zertifikat' }),
        h('p', { class: 'tr', text: 'Eine Einstufung mit vollständigen Nachweisen führt zu einem Zertifikat, sobald ein Administrator sie geprüft hat.' }),
        h('button', { class: 'b wz-cta', type: 'button', onclick: () => nav('lvl') }, 'Zur Einstufung')));
      return;
    }
    const tmpl = Object.fromEntries(tmpls.map(t => [t.id, t]));
    root.append(h('div', { class: 'cv-grid' }, ...certs.map((c, i) => cvCard(c, tmpl[c.template_id] || {}, i))));
  } catch (e) {
    root.append(h('p', { class: 'tr', text: 'Die Zertifikate konnten nicht geladen werden.' }));
  }
}

// Public verification: no sign-in. Animated verdict; initials only.
async function certVerifyMain(code) {
  const root = $('cert-root'); if (!root) return;
  root.innerHTML = '';
  root.append(h('div', { class: 'cv-head' }, h('h1', { text: 'Zertifikat prüfen' }),
    h('p', { class: 'tr', text: 'Prüfe, ob ein Deutsch-Kompass-Zertifikat gültig ist. Vollständige Namen werden hier nicht angezeigt.' })));
  if (!code) { root.append(h('p', { class: 'tr', text: 'Kein Code angegeben.' })); return; }
  root.append(h('p', { class: 'tr', text: 'Wird geprüft …' }));
  let c = null;
  try {
    const r = await fetch(SB_URL + '/rest/v1/rpc/verify_certificate', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }, body: JSON.stringify({ p_code: String(code).slice(0, 40) }) });
    if (!r.ok) throw new Error('db ' + r.status);
    const rows = await r.json(); c = rows && rows[0] ? rows[0] : null;
  } catch (e) {
    root.innerHTML = '';
    root.append(h('p', { class: 'tr', text: 'Die Prüfung ist gerade nicht verfügbar. Versuche es später erneut.' }));
    return;
  }
  root.innerHTML = '';
  root.append(h('div', { class: 'cv-head' }, h('h1', { text: 'Zertifikat prüfen' })));
  if (!c) {
    root.append(h('section', { class: 'cv-verdict bad' }, cvMark(false), h('div', {}, h('b', { text: 'Nicht gefunden' }), h('p', { text: 'Zu diesem Code gibt es kein Zertifikat von Deutsch Kompass.' }))));
    return;
  }
  const ok = c.status === 'valid';
  root.append(h('section', { class: 'cv-verdict ' + (ok ? 'ok' : 'bad') }, cvMark(ok),
    h('div', {}, h('b', { text: ok ? 'Gültig' : 'Widerrufen' }),
      h('p', { text: ok ? 'Dieses Zertifikat wurde von Deutsch Kompass ausgestellt und ist gültig.' : 'Dieses Zertifikat wurde widerrufen und ist nicht mehr gültig.' }))));
  root.append(h('dl', { class: 'cv-facts-card' },
    h('div', {}, h('dt', { text: 'Zertifikatsnummer' }), h('dd', { text: c.certificate_no })),
    h('div', {}, h('dt', { text: 'Art' }), h('dd', { text: c.title_de })),
    h('div', {}, h('dt', { text: 'CEFR-Niveau' }), h('dd', { text: c.level || '—' })),
    h('div', {}, h('dt', { text: 'Ausgestellt am' }), h('dd', { text: cvDe(c.issued_at) })),
    h('div', {}, h('dt', { text: 'Inhaber' }), h('dd', { text: c.holder_initials || '—' })),
    h('div', {}, h('dt', { text: 'Aussteller' }), h('dd', { text: c.issuer }))));
  root.append(h('p', { class: 'lvl-note', text: 'Plattform-Zertifikat von Deutsch Kompass. Kein offizielles Zertifikat des Goethe-Instituts, von telc oder einer staatlichen Stelle.' }));
}
// Animated mark: a ring draws itself, then the tick or cross draws in.
function cvMark(ok) {
  const el = h('div', { class: ok ? 'cv-mark ok' : 'cv-mark bad' });
  el.innerHTML = ok
    ? '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="ring" cx="32" cy="32" r="28"/><path class="tick" d="M19 33 l9 9 l18 -20"/></svg>'
    : '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="ring" cx="32" cy="32" r="28"/><path class="x1" d="M22 22 L42 42"/><path class="x2" d="M42 22 L22 42"/></svg>';
  return el;
}

// PDF of a certificate: unchanged output (cert_pdf.js), now reached from the new view.
async function certDownload(c, t) { return cvDownload(c, t); }
