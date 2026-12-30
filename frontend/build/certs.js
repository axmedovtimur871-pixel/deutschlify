/* DEUTSCH KOMPASS · Level assessment (interactive), certificates, verification and admin.
   Uses lvlcert_logic.js for every decision. Server-side rules live in the migration
   20261231000001_level_certificates.sql (admin-only issuance, duplicates refused, audit trail). */

// ---------- assessment (server-authoritative) ----------
// Item bank: LVL_BANK (questions and options, NO answers) is generated into lvl_items.js.
// Answers are checked on the server (level_submit_answer). Writing and speaking are scored by the AI endpoint and
// stored by the server with the text, flagged unverified until an administrator reviews them (admin_confirm_ai_review).
// Listening text is read aloud by the device voice and is never displayed.
const LVL_WRITE = {
 A1:'Stell dich vor: Name, Herkunft und Wohnort. Schreib drei kurze Sätze.',
 A2:'Schreib eine kurze Nachricht an einen Freund: Was machst du am Wochenende?',
 B1:'Schreib eine E-Mail an einen Kollegen: Ein Meeting wurde verschoben. Erkläre kurz warum.',
 B2:'Beschreibe Vor- und Nachteile von Homeoffice (etwa 120 Wörter).',
 C1:'Nimm Stellung: Sollten Sprachtests für Zuwanderer verpflichtend sein? Begründe deine Meinung (etwa 150 Wörter).',
};
const LVL_SPEAK = {
 A1:'Stell dich vor: Wie heißt du, woher kommst du und was machst du gern?',
 A2:'Erzähl, was du letztes Wochenende gemacht hast.',
 B1:'Erklär, warum es gut ist, eine Fremdsprache zu lernen.',
 B2:'Nimm Stellung: Sollten Städte mehr Radwege bauen? Begründe deine Meinung.',
 C1:'Diskutiere: Hat die Digitalisierung das Lernen eher verbessert oder verschlechtert?',
};
const LVL_LEVELS = ['A1','A2','B1','B2','C1'];

function lvlSpeechSupported() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
function lvlVoiceSupported() { return !!(window.speechSynthesis && window.SpeechSynthesisUtterance); }
function lvlHasGermanVoice() {
  if (!lvlVoiceSupported()) return false;
  return speechSynthesis.getVoices().some(v => /^de[-_]/i.test(v.lang));
}

function lvlBuildItems(level) {
  const items = [];
  for (const b of LVL_BANK) items.push({ id: b.id, level: b.level, skill: b.skill, kind: 'objective', src: b, answered: false, correct: null });
  for (const L of LVL_LEVELS) {
    items.push({ id: L + '-w1', level: L, skill: 'writing', kind: 'ai', src: { task: LVL_WRITE[L] }, answered: false, ai: null });
    items.push({ id: L + '-s1', level: L, skill: 'speaking', kind: 'ai', src: { task: LVL_SPEAK[L] }, answered: false, ai: null,
                 pendingReason: lvlSpeechSupported() ? null : 'speech-not-supported' });
  }
  for (const it of items) if (it.skill === 'listening') it.pendingReason = null;
  return items;
}

let LVL_STATE = null;
function lvlIntro(root) {
  root.innerHTML = '';
  if (!lmsUid()) {
    root.append(h('section', { class: 'lvl-hero' },
      h('span', { class: 'lvl-kicker', text: 'Deutsch Kompass · Einstufung' }),
      h('h1', { text: 'Bitte anmelden' }),
      h('p', { class: 'lvl-lead', text: 'Für die Einstufung brauchst du ein Konto. Nur so können deine Antworten gespeichert und bewertet werden.' })));
    return;
  }
  const picks = LVL_LEVELS.map(L => h('button', { class: 'lvl-pick', type: 'button', 'aria-pressed': String(LVL_STATE && LVL_STATE.declared === L), onclick: () => { LVL_STATE = LVL_STATE || {}; LVL_STATE.declared = L; lvlIntro(root); } }, h('b', { text: L })));
  root.append(h('section', { class: 'lvl-hero' },
    h('span', { class: 'lvl-kicker', text: 'Deutsch Kompass · Einstufung' }),
    h('h1', { text: 'Wo stehst du jetzt?' }),
    h('p', { class: 'lvl-lead', text: 'Wähle dein ungefähres Startniveau. Das ist nur der Ausgangspunkt, nicht das Ergebnis. Die Aufgaben passen sich deinen Antworten an.' })));
  root.append(h('div', { class: 'lvl-picks', role: 'group', 'aria-label': 'Startniveau' }, ...picks));
  const ready = !!(LVL_STATE && LVL_STATE.declared);
  const start = h('button', { class: 'b wz-cta', type: 'button', onclick: () => lvlStart(root) }, 'Einstufung starten →');
  start.disabled = !ready; // property, not attribute: an attribute 'false' would still disable the button
  root.append(h('div', { class: 'lvl-actions' }, start));
  root.append(h('p', { class: 'lvl-note', text: 'Dies ist eine KI-gestützte Diagnose von Deutsch Kompass. Sie ist keine offizielle Prüfung des Goethe-Instituts, von telc oder einer staatlichen Stelle. Ein Zertifikat gibt es nur bei ausreichend belegten Ergebnissen und nach Prüfung durch einen Administrator.' }));
}
async function lvlStart(root) {
  root.innerHTML = '';
  root.append(h('p', { class: 'lvl-note', text: 'Die Einstufung wird vorbereitet …' }));
  try {
    const attemptId = await sbRest('POST', 'rpc/level_start_attempt', { p_declared: LVL_STATE.declared });
    LVL_STATE = { declared: LVL_STATE.declared, level: LVL_STATE.declared, items: lvlBuildItems(), attemptId: String(attemptId), started: new Date().toISOString() };
    lvlStep(root);
  } catch (e) {
    lvlError(root, e);
  }
}
function lvlError(root, e) {
  const msg = String(e && e.message || '');
  root.innerHTML = '';
  root.append(h('section', { class: 'lvl-hero' }, h('h1', { text: 'Die Einstufung ist gerade nicht verfügbar' }),
    h('p', { class: 'lvl-lead', text: /signin|JWT|401|42501|sign in/i.test(msg) ? 'Bitte melde dich erneut an.' : 'Bitte versuche es später noch einmal. Deine bisherigen Antworten sind gespeichert.' })));
}
// Next item: the staircase order within the current level, writing and speaking after the objective items of that level.
function lvlNextItem() {
  const S = LVL_STATE;
  const open = S.items.filter(it => !it.answered && !it.pendingReason);
  const atLevel = open.filter(it => it.level === S.level && it.kind === 'objective');
  if (atLevel.length) return atLevel[0];
  const ai = open.find(it => it.level === S.level && it.kind === 'ai');
  if (ai) return ai;
  return open.find(it => it.kind === 'objective') || open.find(it => it.kind === 'ai') || null;
}
function lvlProgress() {
  const S = LVL_STATE, total = S.items.length, done = S.items.filter(it => it.answered || it.pendingReason).length;
  return { total, done };
}
function lvlStep(root) {
  const S = LVL_STATE;
  root.innerHTML = '';
  const it = lvlNextItem();
  const pr = lvlProgress();
  root.append(h('div', { class: 'lvl-progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(pr.total), 'aria-valuenow': String(pr.done), 'aria-label': 'Fortschritt' },
    h('i', { style: 'width:' + Math.round(pr.done / pr.total * 100) + '%' }),
    h('span', { text: pr.done + ' von ' + pr.total + ' Aufgaben · Stufe ' + S.level })));
  const pend = S.items.filter(x => x.pendingReason && !x.answered);
  if (pend.length) root.append(h('p', { class: 'lvl-note', text: 'Nicht bewertet: ' + [...new Set(pend.map(x => lvlSkillLabel(x.skill)))].join(', ') + '. Dafür fehlt auf diesem Gerät die Voraussetzung (Sprachausgabe oder Spracherkennung). Ohne diese Teile bleibt die Einstufung unvollständig.' }));
  if (!it) return lvlFinish(root);
  const card = h('article', { class: 'lvl-card' }, h('span', { class: 'lvl-tag', text: it.level + ' · ' + lvlSkillLabel(it.skill) }));
  if (it.kind === 'ai' && it.skill === 'speaking') lvlSpeakCard(root, card, it);
  else if (it.kind === 'ai') lvlWriteCard(root, card, it);
  else lvlObjectiveCard(root, card, it);
  root.append(card);
}
function lvlSkillLabel(s) {
  return { grammar: 'Grammatik', vocabulary: 'Wortschatz', reading: 'Lesen', listening: 'Hören', writing: 'Schreiben', speaking: 'Sprechen' }[s] || s;
}
function lvlObjectiveCard(root, card, it) {
  const s = it.src;
  if (it.skill === 'listening') {
    const play = h('button', { class: 'b alt', type: 'button', onclick: () => {
      const u = new SpeechSynthesisUtterance(s.text); u.lang = 'de-DE'; u.rate = 0.9;
      const v = speechSynthesis.getVoices().find(x => /^de[-_]/i.test(x.lang)); if (v) u.voice = v;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } }, 'Text anhören');
    card.append(h('h2', { text: 'Hör gut zu und beantworte die Frage.' }), play);
  } else if (s.text) card.append(h('blockquote', { class: 'lvl-text', text: s.text }));
  card.append(h('h2', { text: s.question || s.q }));
  const answers = h('div', { class: 'lvl-answers', role: 'group', 'aria-label': 'Antworten' });
  (s.options || s.opts).forEach((o, i) => answers.append(h('button', { class: 'lvl-answer', type: 'button', onclick: () => lvlAnswer(root, it, i) }, h('span', { class: 'lvl-letter', text: 'ABCD'[i] }), h('span', { text: o }))));
  card.append(answers);
}
async function lvlAnswer(root, it, i) {
  const S = LVL_STATE;
  if (S.busy) return; // ignore repeated taps while the server answers
  S.busy = true;
  try {
    const r = await sbRest('POST', 'rpc/level_submit_answer', { p_attempt: S.attemptId, p_item: it.id, p_choice: i });
    it.answered = true; it.correct = !!(r && r.correct); it.chosen = i;
    S.level = lvlNextLevel(S.level, it.correct);
    S.busy = false;
    lvlStep(root);
  } catch (e) { S.busy = false; lvlError(root, e); }
}
function lvlWriteCard(root, card, it) {
  const S = LVL_STATE;
  const ta = h('textarea', { class: 'lvl-write', rows: '6', 'aria-label': 'Ihr Text', placeholder: 'Schreibe hier auf Deutsch …' });
  const out = h('div', { class: 'lvl-feedback', role: 'status' });
  const send = h('button', { class: 'b wz-cta', type: 'button', onclick: async () => {
    const text = ta.value.trim();
    if (text.length < 20) { out.textContent = 'Schreibe mindestens zwei kurze Sätze.'; return; }
    send.disabled = true; out.textContent = 'Wird bewertet …';
    try {
      const fb = await examFeedback({ type: 'write', task: it.src.task, prompt: '' }, text, S.level);
      await sbRest('POST', 'rpc/level_submit_ai', { p_attempt: S.attemptId, p_item: it.id, p_text: text,
        p_scores: { task: fb.scores.task, grammar: fb.scores.grammar, vocabulary: fb.scores.vocabulary, structure: fb.scores.structure, coherence: fb.scores.coherence } });
      it.answered = true;
      lvlStep(root);
    } catch (e) {
      send.disabled = false;
      out.textContent = String(e.message) === 'signin' ? 'Bitte melde dich erneut an.' : 'Die KI-Bewertung ist gerade nicht verfügbar. Versuche es später erneut.';
    }
  } }, 'Text bewerten');
  const later = h('button', { class: 'b alt', type: 'button', onclick: () => { it.pendingReason = 'not-scored'; lvlStep(root); } }, 'Später bewerten');
  card.append(h('h2', { text: it.src.task }), ta, h('div', { class: 'lvl-actions' }, send, later), out);
}
function lvlSpeakCard(root, card, it) {
  const S = LVL_STATE;
  const out = h('div', { class: 'lvl-feedback', role: 'status' });
  const rec = h('button', { class: 'b wz-cta', type: 'button', onclick: () => {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new R(); r.lang = 'de-DE'; r.interimResults = false; r.maxAlternatives = 1;
    rec.disabled = true; out.textContent = 'Sprich jetzt …';
    r.onresult = async (ev) => {
      const text = (ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript || '').trim();
      if (text.length < 20) { rec.disabled = false; out.textContent = 'Das war zu kurz. Sprich mindestens einen vollständigen Satz.'; return; }
      out.textContent = 'Wird bewertet …';
      try {
        const fb = await examFeedback({ type: 'speak', task: it.src.task, prompt: '' }, text, S.level);
        await sbRest('POST', 'rpc/level_submit_ai', { p_attempt: S.attemptId, p_item: it.id, p_text: text,
          p_scores: { task: fb.scores.task, grammar: fb.scores.grammar, vocabulary: fb.scores.vocabulary, structure: fb.scores.structure, coherence: fb.scores.coherence } });
        it.answered = true; lvlStep(root);
      } catch (e) { rec.disabled = false; out.textContent = 'Die Bewertung ist gerade nicht verfügbar. Versuche es später erneut.'; }
    };
    r.onerror = (ev) => { rec.disabled = false; out.textContent = ev.error === 'not-allowed' ? 'Mikrofon ist nicht freigegeben. Erlaube den Zugriff in den Browser-Einstellungen.' : 'Die Aufnahme hat nicht funktioniert. Versuche es noch einmal.'; };
    try { r.start(); } catch (e) { rec.disabled = false; out.textContent = 'Die Aufnahme kann auf diesem Gerät nicht gestartet werden.'; }
  } }, 'Aufnehmen');
  const later = h('button', { class: 'b alt', type: 'button', onclick: () => { it.pendingReason = 'not-scored'; lvlStep(root); } }, 'Später sprechen');
  card.append(h('h2', { text: it.src.task }), h('div', { class: 'lvl-actions' }, rec, later), out);
}
async function lvlFinish(root) {
  root.innerHTML = '';
  root.append(h('p', { class: 'lvl-note', text: 'Die Auswertung wird berechnet …' }));
  let result;
  try {
    result = await sbRest('POST', 'rpc/level_finalize_attempt', { p_attempt: LVL_STATE.attemptId });
  } catch (e) { return lvlError(root, e); }
  LVL_STATE.result = result;
  root.innerHTML = '';
  const ok = result.status === 'completed';
  root.append(h('section', { class: 'lvl-hero' },
    h('span', { class: 'lvl-kicker', text: 'Ergebnis der Einstufung' }),
    h('h1', { text: ok ? 'Auswertung abgeschlossen' : 'Einstufung unvollständig' }),
    h('p', { class: 'lvl-lead', text: 'Diagnose: geschätztes Niveau ' + (result.estimatedLevel || '—') + '. Ein Zertifikat wird nur ausgestellt, wenn alle Regeln erfüllt sind und ein Administrator die Schreib- und Sprechantworten geprüft hat.' })));
  root.append(h('div', { class: 'lvl-grid' },
    h('div', { class: 'lvl-card' }, h('h3', { text: 'Zertifizierbares Niveau' }), h('b', { class: 'lvl-big', text: result.certifiableLevel || 'noch keins' })),
    h('div', { class: 'lvl-card' }, h('h3', { text: 'Geschätztes Niveau (Diagnose)' }), h('b', { class: 'lvl-big', text: result.estimatedLevel || '—' }))));
  if ((result.missingSkills || []).length) root.append(h('div', { class: 'lvl-card lvl-warn' }, h('h3', { text: 'Fehlende Nachweise' }), h('p', { text: result.missingSkills.map(lvlSkillLabel).join(', ') })));
  if ((result.reasons || []).length) root.append(h('div', { class: 'lvl-card' }, h('h3', { text: 'Begründung' }), h('ul', {}, ...result.reasons.map(r => h('li', { text: r })))));
  root.append(h('p', { class: 'lvl-note', text: 'Dies ist eine KI-gestützte Diagnose von Deutsch Kompass, kein offizielles Prüfungsergebnis. Konfiguration ' + (result.version || '') + '.' }));
}

// ---------- verification (public) ----------
async function certVerifyRpc(code) {
  const r = await fetch(SB_URL + '/rest/v1/rpc/verify_certificate', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }, body: JSON.stringify({ p_code: code }) });
  if (!r.ok) throw new Error('db ' + r.status);
  const rows = await r.json();
  return rows && rows[0] ? rows[0] : null;
}
function certStatusLabel(s) { return s === 'valid' ? 'Gültig' : s === 'revoked' ? 'Widerrufen' : s; }
async function certVerifyMain(code) {
  const root = $('cert-root'); if (!root) return;
  root.innerHTML = '';
  root.append(h('h1', { text: 'Zertifikat prüfen' }), h('p', { class: 'tr', text: 'Prüfen Sie, ob ein Deutsch-Kompass-Zertifikat gültig ist. Name und persönliche Daten werden hier nicht angezeigt.' }));
  if (!code) { root.append(h('p', { class: 'tr', text: 'Kein Code angegeben.' })); return; }
  try {
    const c = await certVerifyRpc(code);
    if (!c) { root.append(h('section', { class: 'cert-verdict cert-bad' }, h('b', { text: 'Nicht gefunden' }), h('p', { text: 'Zu diesem Code gibt es kein Zertifikat von Deutsch Kompass.' }))); return; }
    const ok = c.status === 'valid';
    root.append(h('section', { class: 'cert-verdict ' + (ok ? 'cert-ok' : 'cert-bad') },
      h('b', { text: ok ? 'Gültig' : 'Widerrufen' }),
      h('p', { text: ok ? 'Dieses Zertifikat ist gültig.' : 'Dieses Zertifikat wurde widerrufen und ist nicht mehr gültig.' })));
    root.append(h('dl', { class: 'cert-facts' },
      h('dt', { text: 'Zertifikatsnummer' }), h('dd', { text: c.certificate_no }),
      h('dt', { text: 'Art' }), h('dd', { text: c.title_de }),
      h('dt', { text: 'Niveau' }), h('dd', { text: c.level || '—' }),
      h('dt', { text: 'Ausgestellt am' }), h('dd', { text: new Date(c.issued_at).toLocaleDateString('de-DE') }),
      h('dt', { text: 'Aussteller' }), h('dd', { text: c.issuer })));
    root.append(h('p', { class: 'lvl-note', text: 'Plattform-Zertifikat von Deutsch Kompass. Kein offizielles Zertifikat des Goethe-Instituts, von telc oder einer staatlichen Stelle.' }));
  } catch (e) {
    root.append(h('p', { class: 'tr', text: 'Die Prüfung ist gerade nicht verfügbar. Versuchen Sie es später erneut.' }));
  }
}

// ---------- student: my certificates ----------
async function certMyMain() {
  const root = $('cert-root'); if (!root) return;
  root.innerHTML = '';
  root.append(h('h1', { text: 'Meine Zertifikate' }));
  if (!lmsUid()) { root.append(h('p', { class: 'tr', text: 'Melden Sie sich an, um Ihre Zertifikate zu sehen.' })); return; }
  try {
    const [certs, tmpls] = await Promise.all([
      sbRest('GET', 'certificates?select=id,certificate_no,verification_code,kind,level,course_key,achievement_key,template_id,holder_name,status,issued_at,revoked_at,revoke_reason&order=issued_at.desc'),
      sbRest('GET', 'certificate_templates?select=id,kind,title_de,title_uz,body_de,config')]);
    if (!certs.length) { root.append(h('div', { class: 'card wz-empty' }, h('h3', { text: 'Noch keine Zertifikate' }), h('p', { class: 'tr', text: 'Zertifikate erscheinen hier, wenn eine Einstufung vollständig und ausreichend belegt ist.' }))); return; }
    const tmpl = Object.fromEntries(tmpls.map(t => [t.id, t]));
    for (const c of certs) {
      const t = tmpl[c.template_id] || {};
      const link = location.origin + location.pathname + '#verify/' + c.verification_code;
      root.append(h('article', { class: 'cert-row' },
        h('div', {}, h('b', { text: t.title_de || 'Zertifikat' }), h('small', { text: c.certificate_no + ' · ' + (c.level || '') + ' · ' + new Date(c.issued_at).toLocaleDateString('de-DE') })),
        h('span', { class: 'cert-status ' + (c.status === 'valid' ? 'ok' : 'bad'), text: certStatusLabel(c.status) }),
        h('div', { class: 'cert-actions' },
          h('button', { class: 'b', type: 'button', onclick: () => certDownload(c, t) }, 'PDF herunterladen'),
          h('button', { class: 'b alt', type: 'button', onclick: () => navigator.clipboard && navigator.clipboard.writeText(link) }, 'Prüflink kopieren')),
        c.status === 'revoked' ? h('p', { class: 'tr', text: 'Widerrufen: ' + (c.revoke_reason || '') }) : ''));
    }
  } catch (e) {
    root.append(h('p', { class: 'tr', text: 'Die Zertifikate konnten nicht geladen werden.' }));
  }
}
async function certDownload(c, t) {
  if (c.status !== 'valid') return;
  const url = location.origin + location.pathname + '#verify/' + c.verification_code;
  const bytes = await certMakePdf({ certificate_no: c.certificate_no, holder_name: c.holder_name, kind: c.kind, level: c.level, course: c.course_key, achievement: c.achievement_key, title_de: t.title_de, body_de: t.body_de, issued_at: c.issued_at, verify_url: url, config_version: LVL_CONFIG.version });
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = c.certificate_no + '.pdf';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// ---------- admin: issuance, revocation, audit, statistics ----------
async function certAdminMain() {
  const root = $('cert-root'); if (!root) return;
  root.innerHTML = '';
  root.append(h('h1', { text: 'Zertifikate verwalten' }));
  try {
    const [attempts, certs, audit] = await Promise.all([
      sbRest('GET', 'level_assessment_attempts?select=id,user_id,declared_level,result,completed_at&status=eq.completed&order=completed_at.desc&limit=100'),
      sbRest('GET', 'certificates?select=id,certificate_no,holder_name,kind,level,status,issued_at,revoked_at,revoke_reason&order=issued_at.desc&limit=300'),
      sbRest('GET', 'certificate_audit_logs?select=id,action,details,created_at&order=created_at.desc&limit=100')]);
    const count = (arr, f) => arr.filter(f).length;
    root.append(h('div', { class: 'wz-stats' },
      h('div', { class: 'wz-stat tone-red' }, h('div', {}, h('b', { text: String(certs.length) }), h('small', { text: 'Zertifikate gesamt' }))),
      h('div', { class: 'wz-stat tone-green' }, h('div', {}, h('b', { text: String(count(certs, c => c.status === 'valid')) }), h('small', { text: 'Gültig' }))),
      h('div', { class: 'wz-stat tone-amber' }, h('div', {}, h('b', { text: String(count(certs, c => c.status === 'revoked')) }), h('small', { text: 'Widerrufen' }))),
      h('div', { class: 'wz-stat tone-violet' }, h('div', {}, h('b', { text: String(attempts.length) }), h('small', { text: 'Abgeschlossene Einstufungen' })))));
    root.append(h('h2', { text: 'Ausstellung' }));
    if (!attempts.length) root.append(h('p', { class: 'tr', text: 'Keine abgeschlossenen Einstufungen.' }));
    for (const a of attempts) {
      const sel = h('select', { class: 'wz-sel', 'aria-label': 'Niveau' }, ...LVL_LEVELS.map(L => h('option', { value: L, text: L })));
      const msg = h('p', { class: 'lvl-note', role: 'status' });
      const cert = a.result && a.result.certifiableLevel ? 'zertifizierbar: ' + a.result.certifiableLevel : 'nicht zertifizierbar (' + ((a.result && a.result.status) || '?') + ')';
      root.append(h('article', { class: 'cert-row' },
        h('div', {}, h('b', { text: 'Einstufung ' + a.id.slice(0, 8) }), h('small', { text: 'Start: ' + a.declared_level + ' · ' + cert + ' · ' + new Date(a.completed_at).toLocaleDateString('de-DE') })),
        h('div', { class: 'cert-actions' }, sel,
          h('button', { class: 'b alt', type: 'button', onclick: async () => {
            try { const r = await sbRest('POST', 'rpc/admin_confirm_ai_review', { p_attempt: a.id }); msg.textContent = 'Geprüft: ' + r.reviewed_items + ' Schreib- oder Sprechantworten.'; }
            catch (e) { msg.textContent = 'Fehler: ' + e.message; }
          } }, 'KI-Antworten geprüft'),
          h('button', { class: 'b', type: 'button', onclick: async () => {
          try {
            const r = await sbRest('POST', 'rpc/admin_issue_level_certificate', { p_attempt: a.id, p_level: sel.value });
            msg.textContent = r && r.ok ? 'Ausgestellt.' : 'Nicht ausgestellt: ' + (r && r.reason);
            if (r && r.ok) certAdminMain();
          } catch (e) { msg.textContent = 'Fehler: ' + e.message; }
        } }, 'Ausstellen')), msg));
    }
    root.append(h('h2', { text: 'Zertifikate und Widerruf' }));
    for (const c of certs) {
      const reason = h('input', { type: 'text', class: 'wz-search', 'aria-label': 'Widerrufsgrund', placeholder: 'Grund für den Widerruf' });
      root.append(h('article', { class: 'cert-row' },
        h('div', {}, h('b', { text: c.certificate_no + ' · ' + (c.level || c.kind) }), h('small', { text: c.holder_name + ' · ' + certStatusLabel(c.status) })),
        c.status === 'valid' ? h('div', { class: 'cert-actions' }, reason, h('button', { class: 'b alt', type: 'button', onclick: async () => {
          try { await sbRest('POST', 'rpc/admin_revoke_certificate', { p_id: c.id, p_reason: reason.value }); certAdminMain(); }
          catch (e) { alert('Widerruf nicht möglich: ' + e.message); }
        } }, 'Widerrufen')) : h('p', { class: 'tr', text: 'Widerrufen: ' + (c.revoke_reason || '') })));
    }
    root.append(h('h2', { text: 'Protokoll' }));
    for (const l of audit) root.append(h('p', { class: 'tr', text: new Date(l.created_at).toLocaleString('de-DE') + ' · ' + l.action + ' · ' + JSON.stringify(l.details) }));
  } catch (e) {
    root.append(h('p', { class: 'tr', text: 'Kein Zugriff oder Daten nicht verfügbar. Dieser Bereich ist nur für Administratoren.' }));
  }
}
