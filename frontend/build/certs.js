/* DEUTSCH KOMPASS · Level assessment (interactive), certificates, verification and admin.
   Uses lvlcert_logic.js for every decision. Server-side rules live in the migration
   20261231000001_level_certificates.sql (admin-only issuance, duplicates refused, audit trail). */

// ---------- assessment (server-authoritative) ----------
// The server chooses every item and returns only the one the learner is on (public.level_next): question, options,
// writing or speaking prompt, and for listening the text to be read aloud. No answer and no bank is sent to the browser.
// Answers are stored with level_submit_answer (returns only {ok}). Writing and speaking are scored by the Edge
// Function level-score; the browser never sends a score.
const LVL_LEVELS = ['A1','A2','B1','B2','C1'];

function lvlSpeechSupported() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
function lvlSkillLabel(s) {
  return { grammar: 'Grammatik', vocabulary: 'Wortschatz', reading: 'Lesen', listening: 'Hören', writing: 'Schreiben', speaking: 'Sprechen' }[s] || s;
}
async function lvlRpc(name, body) { return sbRest('POST', 'rpc/' + name, body); }
// Score a writing or speaking answer on the server. Returns the feedback for the learner.
async function lvlScoreAi(attemptId, item, text) {
  const tk = await cloud.token(); if (!tk) throw new Error('signin');
  const r = await fetch(SB_URL + '/functions/v1/level-score', { method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + tk },
    body: JSON.stringify({ attempt: attemptId, item: item.item_key, text }) });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { cloud.set(null); throw new Error('signin'); }
  if (!r.ok) throw new Error(d.error || ('http ' + r.status));
  return d;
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
    const attemptId = String(await lvlRpc('level_start_attempt', { p_declared: LVL_STATE.declared }));
    LVL_STATE = { declared: LVL_STATE.declared, attemptId, skipped: 0 };
    await lvlStep(root);
  } catch (e) { lvlError(root, e); }
}
function lvlError(root, e) {
  const msg = String(e && e.message || '');
  let text = 'Bitte versuche es später noch einmal. Deine bisherigen Antworten sind gespeichert.';
  if (/signin|JWT|401|42501|sign in/i.test(msg)) text = 'Bitte melde dich erneut an.';
  else if (/cooldown/i.test(msg)) text = 'Du hast gerade eine Einstufung abgeschlossen. Die nächste ist nach 24 Stunden möglich.';
  else if (/attempt limit/i.test(msg)) text = 'Du hast in den letzten 30 Tagen bereits drei Einstufungen gemacht.';
  else if (/quota/i.test(msg)) text = 'Für heute sind keine weiteren KI-Bewertungen möglich. Morgen geht es wieder.';
  root.innerHTML = '';
  root.append(h('section', { class: 'lvl-hero' }, h('h1', { text: 'Die Einstufung ist gerade nicht verfügbar' }), h('p', { class: 'lvl-lead', text })));
}
async function lvlStep(root) {
  const S = LVL_STATE;
  const it = await lvlRpc('level_next', { p_attempt: S.attemptId });
  if (!it) return lvlFinish(root);
  root.innerHTML = '';
  const pr = it.progress || { done: 0, total: 1, level: S.declared };
  root.append(h('div', { class: 'lvl-progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(pr.total), 'aria-valuenow': String(pr.done), 'aria-label': 'Fortschritt' },
    h('i', { style: 'width:' + Math.round(pr.done / pr.total * 100) + '%' }),
    h('span', { text: pr.done + ' von ' + pr.total + ' Aufgaben · Stufe ' + pr.level })));
  if (S.skipped) root.append(h('p', { class: 'lvl-note', text: S.skipped + ' Aufgabe(n) nicht bewertet. Ohne sie bleibt die Einstufung unvollständig.' }));
  const card = h('article', { class: 'lvl-card' }, h('span', { class: 'lvl-tag', text: it.level + ' · ' + lvlSkillLabel(it.skill) }));
  if (it.kind === 'ai' && it.skill === 'speaking') lvlSpeakCard(root, card, it);
  else if (it.kind === 'ai') lvlWriteCard(root, card, it);
  else lvlObjectiveCard(root, card, it);
  root.append(card);
}
function lvlObjectiveCard(root, card, it) {
  if (it.skill === 'listening') {
    const play = h('button', { class: 'b alt', type: 'button', onclick: () => {
      const u = new SpeechSynthesisUtterance(it.listening_text); u.lang = 'de-DE'; u.rate = 0.9;
      const v = speechSynthesis.getVoices().find(x => /^de[-_]/i.test(x.lang)); if (v) u.voice = v;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } }, 'Text anhören');
    card.append(h('h2', { text: 'Hör gut zu und beantworte die Frage.' }), play);
  }
  card.append(h('h2', { text: it.question }));
  const answers = h('div', { class: 'lvl-answers', role: 'group', 'aria-label': 'Antworten' });
  it.options.forEach((o, i) => answers.append(h('button', { class: 'lvl-answer', type: 'button', onclick: async () => {
    answers.querySelectorAll('button').forEach(b => b.disabled = true);
    try { await lvlRpc('level_submit_answer', { p_attempt: LVL_STATE.attemptId, p_item: it.item_key, p_choice: i }); await lvlStep(root); }
    catch (e) { lvlError(root, e); }
  } }, h('span', { class: 'lvl-letter', text: 'ABCD'[i] }), h('span', { text: o }))));
  card.append(answers);
}
async function lvlSkip(root, it) {
  try { await lvlRpc('level_skip_item', { p_attempt: LVL_STATE.attemptId, p_item: it.item_key }); LVL_STATE.skipped++; await lvlStep(root); }
  catch (e) { lvlError(root, e); }
}
function lvlWriteCard(root, card, it) {
  const ta = h('textarea', { class: 'lvl-write', rows: '6', 'aria-label': 'Ihr Text', placeholder: 'Schreibe hier auf Deutsch …' });
  const out = h('div', { class: 'lvl-feedback', role: 'status' });
  const send = h('button', { class: 'b wz-cta', type: 'button', onclick: async () => {
    const text = ta.value.trim();
    if (text.length < 20) { out.textContent = 'Schreibe mindestens zwei kurze Sätze.'; return; }
    send.disabled = true; out.textContent = 'Wird bewertet …';
    try { await lvlScoreAi(LVL_STATE.attemptId, it, text); await lvlStep(root); }
    catch (e) { send.disabled = false; out.textContent = String(e.message) === 'signin' ? 'Bitte melde dich erneut an.' : 'Die Bewertung ist gerade nicht verfügbar. Versuche es später erneut.'; }
  } }, 'Text bewerten');
  const skip = h('button', { class: 'b alt', type: 'button', onclick: () => lvlSkip(root, it) }, 'Später schreiben');
  card.append(h('h2', { text: it.task }), ta, h('div', { class: 'lvl-actions' }, send, skip), out);
}
function lvlSpeakCard(root, card, it) {
  const out = h('div', { class: 'lvl-feedback', role: 'status' });
  if (!lvlSpeechSupported()) {
    card.append(h('h2', { text: it.task }),
      h('p', { class: 'lvl-note', text: 'Auf diesem Gerät ist keine Spracherkennung verfügbar. Diese Aufgabe wird nicht bewertet.' }),
      h('div', { class: 'lvl-actions' }, h('button', { class: 'b alt', type: 'button', onclick: () => lvlSkip(root, it) }, 'Überspringen')));
    return;
  }
  const rec = h('button', { class: 'b wz-cta', type: 'button', onclick: () => {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new R(); r.lang = 'de-DE'; r.interimResults = false; r.maxAlternatives = 1;
    rec.disabled = true; out.textContent = 'Sprich jetzt …';
    r.onresult = async (ev) => {
      const text = ((ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '').trim();
      if (text.length < 20) { rec.disabled = false; out.textContent = 'Das war zu kurz. Sprich mindestens einen vollständigen Satz.'; return; }
      out.textContent = 'Wird bewertet …';
      try { await lvlScoreAi(LVL_STATE.attemptId, it, text); await lvlStep(root); }
      catch (e) { rec.disabled = false; out.textContent = 'Die Bewertung ist gerade nicht verfügbar. Versuche es später erneut.'; }
    };
    r.onerror = (ev) => { rec.disabled = false; out.textContent = ev.error === 'not-allowed' ? 'Mikrofon ist nicht freigegeben. Erlaube den Zugriff in den Browser-Einstellungen.' : 'Die Aufnahme hat nicht funktioniert. Versuche es noch einmal.'; };
    try { r.start(); } catch (e) { rec.disabled = false; out.textContent = 'Die Aufnahme kann auf diesem Gerät nicht gestartet werden.'; }
  } }, 'Aufnehmen');
  const skip = h('button', { class: 'b alt', type: 'button', onclick: () => lvlSkip(root, it) }, 'Später sprechen');
  card.append(h('h2', { text: it.task }), h('div', { class: 'lvl-actions' }, rec, skip), out);
}
async function lvlFinish(root) {
  root.innerHTML = '';
  root.append(h('p', { class: 'lvl-note', text: 'Die Auswertung wird berechnet …' }));
  let result;
  try { result = await lvlRpc('level_finalize_attempt', { p_attempt: LVL_STATE.attemptId }); }
  catch (e) { return lvlError(root, e); }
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

function certStatusLabel(s) { return s === 'valid' ? 'Gültig' : s === 'revoked' ? 'Widerrufen' : s; }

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
    console.error('admin certificates view failed:', e && e.message, e && e.stack);
    root.append(h('p', { class: 'tr', text: 'Kein Zugriff oder Daten nicht verfügbar. Dieser Bereich ist nur für Administratoren.' }));
  }
}
