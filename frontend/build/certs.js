/* DEUTSCH KOMPASS · Level assessment (interactive), certificates, verification and admin.
   Uses lvlcert_logic.js for every decision. Server-side rules live in the migration
   20261231000001_level_certificates.sql (admin-only issuance, duplicates refused, audit trail). */

// ---------- item bank (objective items; writing is scored by the existing AI endpoint; listening and speaking are pending) ----------
const LVL_BANK = [
 {id:'A1-g1',level:'A1',skill:'grammar',kind:'objective',q:'Ich ___ Student.',opts:['bin','bist','ist','sind'],a:0},
 {id:'A1-g2',level:'A1',skill:'grammar',kind:'objective',q:'Er ___ aus Berlin.',opts:['komme','kommt','kommen','komm'],a:1},
 {id:'A1-v1',level:'A1',skill:'vocabulary',kind:'objective',q:'Wie sagt man „uy“ auf Deutsch?',opts:['der Tisch','das Haus','die Tür','der Baum'],a:1},
 {id:'A1-v2',level:'A1',skill:'vocabulary',kind:'objective',q:'Das Gegenteil von „groß“ ist …',opts:['klein','lang','alt','neu'],a:0},
 {id:'A1-r1',level:'A1',skill:'reading',kind:'objective',text:'Anna wohnt in Berlin. Sie arbeitet in einem Café.',q:'Wo arbeitet Anna?',opts:['in Berlin','in einem Café','in einer Schule','zu Hause'],a:1},
 {id:'A1-r2',level:'A1',skill:'reading',kind:'objective',text:'Max hat heute frei. Er geht mit seinem Hund in den Park.',q:'Was macht Max?',opts:['Er arbeitet.','Er geht mit dem Hund in den Park.','Er schläft.','Er kocht.'],a:1},
 {id:'A2-g1',level:'A2',skill:'grammar',kind:'objective',q:'Gestern ___ ich ins Kino gegangen.',opts:['habe','bin','hatte','war'],a:1},
 {id:'A2-g2',level:'A2',skill:'grammar',kind:'objective',q:'Ich helfe ___ Freund.',opts:['mein','meinem','meine','meinen'],a:1},
 {id:'A2-v1',level:'A2',skill:'vocabulary',kind:'objective',q:'Man geht zum Arzt, wenn man ___ ist.',opts:['müde','krank','fleißig','lustig'],a:1},
 {id:'A2-v2',level:'A2',skill:'vocabulary',kind:'objective',q:'Ein anderes Wort für „anfangen“ ist …',opts:['beginnen','enden','schließen','warten'],a:0},
 {id:'A2-r1',level:'A2',skill:'reading',kind:'objective',text:'Am Samstag gehen wir auf den Markt. Wir kaufen Obst und Brot.',q:'Was kaufen sie?',opts:['Kleider','Obst und Brot','Bücher','Blumen'],a:1},
 {id:'A2-r2',level:'A2',skill:'reading',kind:'objective',text:'Der Zug nach Hamburg fährt heute um 9 Uhr. Er hat Verspätung von 15 Minuten.',q:'Wann fährt der Zug?',opts:['um 8 Uhr','um 9 Uhr','um 9.15 Uhr','um 10 Uhr'],a:1},
 {id:'B1-g1',level:'B1',skill:'grammar',kind:'objective',q:'Ich wüsste gern, ___ du heute kommst.',opts:['ob','dass','wenn','weil'],a:0},
 {id:'B1-g2',level:'B1',skill:'grammar',kind:'objective',q:'Obwohl es regnete, ___ wir spazieren.',opts:['gehen','gingen','gegangen','ging'],a:1},
 {id:'B1-v1',level:'B1',skill:'vocabulary',kind:'objective',q:'„sich bewerben“ bedeutet …',opts:['sich um eine Stelle bemühen','sich ausruhen','sich streiten','sich verirren'],a:0},
 {id:'B1-v2',level:'B1',skill:'vocabulary',kind:'objective',q:'Die Firma ___ neue Mitarbeiter.',opts:['sucht','singt','schläft','kocht'],a:0},
 {id:'B1-r1',level:'B1',skill:'reading',kind:'objective',text:'Die Bahn hat den Fahrplan geändert. Ab Montag fährt der Zug 10 Minuten früher.',q:'Was hat sich geändert?',opts:['der Preis','der Fahrplan','das Ziel','die Strecke'],a:1},
 {id:'B1-r2',level:'B1',skill:'reading',kind:'objective',text:'Im Supermarkt gibt es jetzt eine Kasse ohne Personal. Man bezahlt mit Karte.',q:'Wie bezahlt man an der neuen Kasse?',opts:['bar','mit Karte','mit Gutschein','gar nicht'],a:1},
 {id:'B2-g1',level:'B2',skill:'grammar',kind:'objective',q:'Die Arbeit, ___ ich begonnen habe, ist fast fertig.',opts:['die','der','das','den'],a:0},
 {id:'B2-g2',level:'B2',skill:'grammar',kind:'objective',q:'Der Brief, ___ gestern geschrieben wurde, ist verloren gegangen.',opts:['der','den','dem','dessen'],a:0},
 {id:'B2-v1',level:'B2',skill:'vocabulary',kind:'objective',q:'„nachhaltig“ bedeutet …',opts:['kurzfristig','langfristig umweltverträglich','sehr schnell','besonders teuer'],a:1},
 {id:'B2-v2',level:'B2',skill:'vocabulary',kind:'objective',q:'Die Regierung will die Steuern ___.',opts:['erhöhen','verlieren','vergessen','zerbrechen'],a:0},
 {id:'B2-r1',level:'B2',skill:'reading',kind:'objective',text:'Viele Städte fördern inzwischen Radwege, um den Autoverkehr zu verringern.',q:'Warum fördern Städte Radwege?',opts:['weil Autos verboten sind','um den Autoverkehr zu verringern','für Touristen','aus Sport'],a:1},
 {id:'B2-r2',level:'B2',skill:'reading',kind:'objective',text:'Die Firma hat ihre Produktion verlagert, weil die Lohnkosten im Ausland niedriger sind.',q:'Warum hat die Firma verlagert?',opts:['wegen niedriger Lohnkosten im Ausland','wegen Streiks','aus Langeweile','wegen eines neuen Gesetzes'],a:0},
 {id:'C1-g1',level:'C1',skill:'grammar',kind:'objective',q:'Hätte er früher reagiert, ___ es nicht so weit gekommen.',opts:['wäre','würde','hätte','ist'],a:0},
 {id:'C1-g2',level:'C1',skill:'grammar',kind:'objective',q:'Die Entscheidung, ___ von allen akzeptiert wurde, überraschte viele.',opts:['die','der','das','dessen'],a:0},
 {id:'C1-v1',level:'C1',skill:'vocabulary',kind:'objective',q:'„etwas beschönigen“ bedeutet …',opts:['etwas schöner darstellen, als es ist','etwas reparieren','etwas verbessern','etwas verschieben'],a:0},
 {id:'C1-v2',level:'C1',skill:'vocabulary',kind:'objective',q:'Der Vorschlag wurde ___ abgelehnt.',opts:['einstimmig','gestern','sehr','wieder'],a:0},
 {id:'C1-r1',level:'C1',skill:'reading',kind:'objective',text:'Die Digitalisierung verändert nicht nur Arbeitsprozesse, sondern auch die Erwartungen an Bildung.',q:'Was verändert die Digitalisierung laut Text?',opts:['nur das Wetter','Arbeitsprozesse und Erwartungen an Bildung','nichts','nur Produkte'],a:1},
 {id:'C1-r2',level:'C1',skill:'reading',kind:'objective',text:'Trotz wirtschaftlicher Unsicherheit ist die Nachfrage nach Fachkräften gestiegen, was viele Betriebe vor neue Aufgaben stellt.',q:'Was ist die Folge für viele Betriebe?',opts:['Sie stellen keine Fachkräfte mehr ein.','Sie stehen vor neuen Aufgaben.','Sie schließen alle.','Nichts ändert sich.'],a:1},
];
// one writing task per level (AI-scored through the existing exam endpoint), plus pending listening and speaking tasks
const LVL_WRITE = {
 A1:'Stell dich vor: Name, Herkunft und Wohnort. Schreib drei kurze Sätze.',
 A2:'Schreib eine kurze Nachricht an einen Freund: Was machst du am Wochenende?',
 B1:'Schreib eine E-Mail an einen Kollegen: Ein Meeting wurde verschoben. Erkläre kurz warum.',
 B2:'Beschreibe Vor- und Nachteile von Homeoffice (etwa 120 Wörter).',
 C1:'Nimm Stellung: Sollten Sprachtests für Zuwanderer verpflichtend sein? Begründe deine Meinung (etwa 150 Wörter).',
};
const LVL_LEVELS = ['A1','A2','B1','B2','C1'];

function lvlBuildItems() {
  const items = LVL_BANK.map(b => ({ id: b.id, level: b.level, skill: b.skill, kind: b.kind, src: b, answered: false, correct: null }));
  for (const L of LVL_LEVELS) {
    items.push({ id: L + '-w1', level: L, skill: 'writing', kind: 'ai', src: { task: LVL_WRITE[L] }, answered: false, ai: null });
    items.push({ id: L + '-s1', level: L, skill: 'speaking', kind: 'ai', src: { task: 'Sprechaufgabe (Mikrofon erforderlich)' }, answered: false, ai: null, pendingReason: 'microphone-not-configured' });
    items.push({ id: L + '-l1', level: L, skill: 'listening', kind: 'objective', src: { task: 'Hörverstehen (Audio erforderlich)' }, answered: false, correct: null, pendingReason: 'audio-not-configured' });
  }
  return items;
}

// ---------- assessment UI ----------
let LVL_STATE = null;
function lvlIntro(root) {
  root.innerHTML = '';
  const picks = LVL_LEVELS.map(L => h('button', { class: 'lvl-pick', type: 'button', 'aria-pressed': String(LVL_STATE && LVL_STATE.declared === L), onclick: () => { LVL_STATE = LVL_STATE || {}; LVL_STATE.declared = L; lvlIntro(root); } }, h('b', { text: L })));
  root.append(h('section', { class: 'lvl-hero' },
    h('span', { class: 'lvl-kicker', text: 'Deutsch Kompass · Einstufung' }),
    h('h1', { text: 'Wo stehst du jetzt?' }),
    h('p', { class: 'lvl-lead', text: 'Wähle dein ungefähres Startniveau. Das ist nur der Ausgangspunkt, nicht das Ergebnis. Die Aufgaben passen sich deinen Antworten an.' })));
  root.append(h('div', { class: 'lvl-picks', role: 'group', 'aria-label': 'Startniveau' }, ...picks));
  const start = h('button', { class: 'b wz-cta', type: 'button', disabled: !(LVL_STATE && LVL_STATE.declared), onclick: () => lvlStart(root) }, 'Einstufung starten →');
  root.append(h('div', { class: 'lvl-actions' }, start));
  root.append(h('p', { class: 'lvl-note', text: 'Dies ist eine KI-gestützte Diagnose von Deutsch Kompass. Sie ist keine offizielle Prüfung des Goethe-Instituts, von telc oder einer staatlichen Stelle. Ein Zertifikat gibt es nur bei ausreichend belegten Ergebnissen.' }));
  start.disabled = !(LVL_STATE && LVL_STATE.declared);
}
function lvlStart(root) {
  const items = lvlBuildItems();
  // Listening and speaking need audio and a microphone that are not active yet: they are not attempted,
  // so the assessment is marked incomplete instead of being scored as wrong answers.
  for (const it of items) if (it.pendingReason) it.answered = false;
  // Writing is scored by the AI endpoint, which needs a signed-in account. Without one it is not attempted.
  if (!lmsUid()) for (const it of items) if (it.kind === 'ai' && it.skill === 'writing') it.pendingReason = 'signin-required';
  LVL_STATE = { declared: LVL_STATE.declared, level: LVL_STATE.declared, items, index: 0, started: new Date().toISOString(), attemptId: null };
  lvlStep(root);
}
// The next item follows the staircase: the level moves with each answer; within a level the items are used in order.
function lvlNextItem() {
  const S = LVL_STATE;
  const open = S.items.filter(it => !it.answered && !it.pendingReason);
  if (!open.length) return null;
  const atLevel = open.filter(it => it.level === S.level && it.kind !== 'ai' && !it.pendingReason);
  if (atLevel.length) return atLevel[0];
  const writing = open.find(it => it.level === S.level && it.skill === 'writing');
  if (writing) return writing;
  return open.find(it => !it.pendingReason) || null;
}
function lvlProgress() {
  const S = LVL_STATE, total = S.items.length, done = S.items.filter(it => it.answered).length;
  return { total, done };
}
function lvlStep(root) {
  const S = LVL_STATE;
  root.innerHTML = '';
  const it = lvlNextItem();
  const pr = lvlProgress();
  const notice = S.items.some(x => x.pendingReason) ? h('p', { class: 'lvl-note', text: 'Hören und Sprechen brauchen Audio und Mikrofon. Diese Teile sind noch nicht aktiv. Schreiben braucht ein angemeldetes Konto. Nicht bearbeitete Teile machen die Einstufung unvollständig, dann gibt es kein Zertifikat.' }) : '';
  root.append(h('div', { class: 'lvl-progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(pr.total), 'aria-valuenow': String(pr.done), 'aria-label': 'Fortschritt' },
    h('i', { style: 'width:' + Math.round(pr.done / pr.total * 100) + '%' }),
    h('span', { text: pr.done + ' von ' + pr.total + ' Aufgaben · Stufe ' + S.level })));
  root.append(notice);
  if (!it) return lvlFinish(root);
  const card = h('article', { class: 'lvl-card' }, h('span', { class: 'lvl-tag', text: it.level + ' · ' + lvlSkillLabel(it.skill) }));
  if (it.kind === 'ai') {
    const ta = h('textarea', { class: 'lvl-write', rows: '6', 'aria-label': 'Ihr Text', placeholder: 'Schreibe hier auf Deutsch …' });
    const out = h('div', { class: 'lvl-feedback', role: 'status' });
    const send = h('button', { class: 'b wz-cta', type: 'button', onclick: async () => {
      if (ta.value.trim().length < 20) { out.textContent = 'Schreibe mindestens zwei kurze Sätze.'; return; }
      send.disabled = true; out.textContent = 'Wird bewertet …';
      try {
        const fb = await examFeedback({ type: 'write', task: it.src.task, prompt: '' }, ta.value.trim(), S.level);
        it.ai = { task: fb.scores.task, grammar: fb.scores.grammar, vocabulary: fb.scores.vocabulary, structure: fb.scores.structure, coherence: fb.scores.coherence };
        it.answered = true; it.feedback = fb;
        lvlStep(root);
      } catch (e) {
        send.disabled = false;
        out.textContent = String(e.message) === 'signin' ? 'Für die KI-Bewertung bitte anmelden.' : 'Die KI-Bewertung ist gerade nicht verfügbar. Versuche es später erneut.';
      }
    } }, 'Text bewerten');
    const later = h('button', { class: 'b alt', type: 'button', onclick: () => { it.answered = true; it.pendingReason = 'not-scored'; lvlStep(root); } }, 'Später bewerten');
    card.append(h('h2', { text: it.src.task }), ta, h('div', { class: 'lvl-actions' }, send, later), out);
  } else {
    const s = it.src;
    if (s.text) card.append(h('blockquote', { class: 'lvl-text', text: s.text }));
    card.append(h('h2', { text: s.q }));
    const answers = h('div', { class: 'lvl-answers', role: 'group', 'aria-label': 'Antworten' });
    s.opts.forEach((o, i) => answers.append(h('button', { class: 'lvl-answer', type: 'button', onclick: () => lvlAnswer(root, it, i) }, h('span', { class: 'lvl-letter', text: 'ABCD'[i] }), h('span', { text: o }))));
    card.append(answers);
  }
  root.append(card);
}
function lvlSkillLabel(s) {
  return { grammar: 'Grammatik', vocabulary: 'Wortschatz', reading: 'Lesen', listening: 'Hören', writing: 'Schreiben', speaking: 'Sprechen' }[s] || s;
}
function lvlAnswer(root, it, i) {
  const S = LVL_STATE;
  it.answered = true; it.correct = i === it.src.a; it.chosen = i;
  // staircase: correct moves up, wrong moves down (lvlcert_logic.js)
  S.level = lvlNextLevel(S.level, it.correct);
  lvlStep(root);
}
function lvlFinish(root) {
  const S = LVL_STATE;
  const items = S.items.map(it => ({ id: it.id, level: it.level, skill: it.skill, kind: it.kind, answered: it.answered && !it.pendingReason, correct: it.correct, ai: it.ai }));
  const result = lvlScore(items);
  S.result = result;
  root.innerHTML = '';
  const ok = result.status === 'completed';
  root.append(h('section', { class: 'lvl-hero' },
    h('span', { class: 'lvl-kicker', text: 'Ergebnis der Einstufung' }),
    h('h1', { text: ok ? 'Auswertung abgeschlossen' : 'Einstufung unvollständig' }),
    h('p', { class: 'lvl-lead', text: 'Diagnose: geschätztes Niveau ' + (result.estimatedLevel || '—') + '. Ein Zertifikat wird nur ausgestellt, wenn alle Regeln erfüllt sind.' })));
  root.append(h('div', { class: 'lvl-grid' },
    h('div', { class: 'lvl-card' }, h('h3', { text: 'Zertifizierbares Niveau' }), h('b', { class: 'lvl-big', text: result.certifiableLevel || 'noch keins' })),
    h('div', { class: 'lvl-card' }, h('h3', { text: 'Geschätztes Niveau (Diagnose)' }), h('b', { class: 'lvl-big', text: result.estimatedLevel || '—' }))));
  if (result.missingSkills.length) root.append(h('div', { class: 'lvl-card lvl-warn' }, h('h3', { text: 'Fehlende Nachweise' }), h('p', { text: result.missingSkills.map(lvlSkillLabel).join(', ') })));
  if (result.reasons.length) root.append(h('div', { class: 'lvl-card' }, h('h3', { text: 'Begründung' }), h('ul', {}, ...result.reasons.map(r => h('li', { text: r })))));
  root.append(h('p', { class: 'lvl-note', text: 'Dies ist eine KI-gestützte Diagnose von Deutsch Kompass, kein offizielles Prüfungsergebnis. Konfiguration ' + result.version + '.' }));
  lvlSave(S, result);
}
async function lvlSave(S, result) {
  const uid = lmsUid();
  if (!uid) return;
  try {
    const att = await sbRest('POST', 'level_assessment_attempts', { user_id: uid, declared_level: S.declared, status: result.status === 'completed' ? 'completed' : 'abandoned', config_version: result.version, result, completed_at: new Date().toISOString() });
    const id = att && att[0] && att[0].id;
    if (id) {
      const rows = S.items.filter(it => it.answered && !it.pendingReason).map(it => ({ attempt_id: id, item_key: it.id, level: it.level, skill: it.skill, kind: it.kind === 'ai' ? 'ai' : 'objective', correct: it.kind === 'ai' ? null : !!it.correct, ai_scores: it.ai ? it.ai : null }));
      if (rows.length) await sbRest('POST', 'level_assessment_answers', rows, { Prefer: 'return=minimal' });
    }
  } catch (e) { /* the result stays on screen; saving is retried on the next completion */ }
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
        h('div', { class: 'cert-actions' }, sel, h('button', { class: 'b', type: 'button', onclick: async () => {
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
