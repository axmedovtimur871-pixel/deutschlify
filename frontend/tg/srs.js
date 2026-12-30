/* ---------- Flashcards + SRS (copied VERBATIM from the web) ----------
   These functions are an exact copy of the scheduling and stats logic in frontend/t/index.html
   (the SM-2 schedule, card shape via mk(), the fc/log data model, computeStats, streakInfo, poolFor,
   record, ...). They are copied rather than re-invented so that flashcards the Mini App creates or reviews
   write EXACTLY the same fc/log structure the website expects — the shared user_data row never corrupts.
   Keep this in sync with the web source if that SRS ever changes. */

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const now = () => new Date().toISOString();

let fd = store.get('fc', { cols: [] });
const fsave = () => store.set('fc', fd);
const colOf = (id) => fd.cols.find((c) => c.id === id);

const mk = (de, uz) => ({ id: uid(), de: de.slice(0, 120), uz: uz || '', en: '', type: '', article: '', plural: '', praet: '', part2: '', pres: '', aux: '', comp: '', sup: '', syn: '', ant: '', ex: '', exUz: '', note: '', src: {}, created: now(), updated: now() });

const dstr = (d) => { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function addDays(s, n) { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return dstr(d); }
function schedule(s0, g, today) {
  const s = Object.assign({ ease: 2.5, interval: 0, reps: 0, lapses: 0, tries: 0 }, s0);
  s.tries++; let iv;
  if (g === 'again') { if (s.reps > 0) s.lapses++; s.reps = 0; s.interval = 0; s.ease = Math.max(1.3, s.ease - .2); s.due = today; s.last = today; return s; }
  if (g === 'hard') { iv = s.reps === 0 ? 1 : Math.max(s.interval + 1, Math.round(s.interval * 1.2)); s.ease = Math.max(1.3, s.ease - .15); }
  else if (g === 'good') { iv = s.reps === 0 ? 2 : s.reps === 1 ? 4 : Math.max(s.interval + 1, Math.round(s.interval * s.ease)); }
  else { iv = s.reps === 0 ? 4 : Math.max(s.interval + 2, Math.round(s.interval * s.ease * 1.3)); s.ease += .15; }
  s.reps++; s.interval = iv; s.due = addDays(today, iv); s.last = today; return s;
}
function isWeak(k) {
  const h = k.hist || [], s = k.srs || {};
  if (h.length >= 3 && h.slice(-3).every((x) => x)) return false;
  const rec = h.slice(-6);
  if (rec.length >= 4 && rec.filter((x) => !x).length >= 3) return true;
  if ((s.lapses || 0) >= 3) return true;
  if ((s.tries || 0) >= 7 && (s.interval || 0) < 6) return true;
  return false;
}
function streakInfo(days, today) {
  const set = new Set(days); let cur = 0, d = set.has(today) ? today : addDays(today, -1);
  while (set.has(d)) { cur++; d = addDays(d, -1); }
  let best = 0, run = 0, prev = null;
  [...set].sort().forEach((x) => { run = prev && addDays(prev, 1) === x ? run + 1 : 1; best = Math.max(best, run); prev = x; });
  return { cur, best };
}
function computeStats(cards, log, today) {
  const st = { total: cards.length, learned: 0, practicing: 0, fresh: 0, due: 0, weak: 0 };
  cards.forEach((k) => {
    const s = k.srs; if (!s || !s.tries) { st.fresh++; return; }
    if (s.interval >= 21) st.learned++; else st.practicing++;
    if (s.due <= today) st.due++;
    if (isWeak(k)) st.weak++;
  });
  const ids = new Set(cards.map((k) => k.id)), L = log.filter((e) => ids.has(e.k));
  st.attempts = L.length; st.correct = L.filter((e) => e.ok).length;
  st.accuracy = L.length ? Math.round(st.correct / L.length * 100) : null;
  st.days = []; for (let i = 6; i >= 0; i--) { const d = addDays(today, -i); st.days.push({ d, n: L.filter((e) => e.d === d).length }); }
  st.week = st.days.reduce((a, x) => a + x.n, 0);
  return st;
}
const shuf = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
const getLog = () => store.get('log', []);
function pushLog(e) { const l = getLog(); l.push(e); store.set('log', l.slice(-5000)); }
const getTests = () => store.get('tests', []);
function ensure(k) {
  if (!k.srs) k.srs = { ease: 2.5, interval: 0, reps: 0, lapses: 0, tries: 0, due: dstr(), last: null };
  if (!k.hist) k.hist = []; if (!k.art) k.art = { n: 0, wrong: 0 }; return k;
}
const allCards = (cid) => fd.cols.filter((c) => !cid || c.id === cid).flatMap((c) => c.cards.map((k) => ({ c, k: ensure(k) })));
function poolFor(mode, cs, T) {
  if (mode === 'srs') {
    const rev = cs.filter((x) => x.k.srs.tries > 0 && x.k.srs.due <= T).sort((a, b) => a.k.srs.due < b.k.srs.due ? -1 : 1);
    return rev.concat(cs.filter((x) => !x.k.srs.tries)).slice(0, 20);
  }
  if (mode === 'weak') return shuf(cs.filter((x) => isWeak(x.k))).slice(0, 20);
  return shuf(cs).slice(0, 20);
}
function record(item, mode, ok, grade) {
  const k = item.k, T = dstr(); ensure(k);
  k.hist = k.hist.concat(ok ? 1 : 0).slice(-8);
  if (mode === 'srs' || !ok || k.srs.due <= T) k.srs = schedule(k.srs, grade || (ok ? 'good' : 'again'), T);
  k.updated = now();
  pushLog({ d: T, t: Date.now(), k: k.id, c: item.c.id, m: mode, ok: ok ? 1 : 0, g: grade || '' });
  fsave();
}
const dispDe = (k) => k.type === 'Nomen' && k.article ? k.article + ' ' + k.de : k.de;

/* Add a word to a collection (creating a default collection if none exists). Returns the card. */
function addWord(de, uz, colId) {
  de = (de || '').trim(); if (!de) return null;
  let col = colId ? colOf(colId) : fd.cols[0];
  if (!col) { col = { id: uid(), name: 'Mening so‘zlarim', desc: '', owner: 'local', created: now(), updated: now(), cards: [] }; fd.cols.unshift(col); }
  const card = mk(de, (uz || '').trim().slice(0, 300));
  col.cards.push(card); col.updated = now();
  fsave();
  return card;
}
