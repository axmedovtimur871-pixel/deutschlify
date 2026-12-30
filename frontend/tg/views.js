/* ---------- Mini App views + router ----------
   Five tabs (Boshqaruv, Darslar, So‘zlar, Imtihonlar, Profil) plus a flashcard review screen.
   Everything reads/writes the SHARED Supabase account and the SHARED progress (fc/log/tests via sync.js),
   so what the learner does here shows up on deutschkompass.uz and vice versa. LEVELS (the lesson quiz data)
   is sliced verbatim from the web source at build time — single source of truth, no drift. */

const LV5 = ['A1', 'A2', 'B1', 'B2', 'C1'];
let CURRENT = { tab: 'home', depth: 0 };

/* ----- shared layout helpers ----- */
function app() { return $('view'); }
function setTab(tab) {
  CURRENT = { tab, depth: 0 };
  document.querySelectorAll('#bar button').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
  TG.back.hide();
}
function screen(nodes, onBack) {
  const a = app(); a.innerHTML = ''; a.scrollTop = 0;
  (Array.isArray(nodes) ? nodes : [nodes]).forEach((n) => n && a.append(n));
  if (onBack) { CURRENT.depth++; TG.back.show(onBack); } else if (CURRENT.depth === 0) TG.back.hide();
}
const card = (...k) => el('div', { class: 'card' }, ...k);
const ptitle = (t, sub) => el('div', { class: 'ptitle' }, el('h1', { text: t }), sub ? el('p', { text: sub }) : null);
const skeleton = (n) => el('div', { class: 'card' }, ...Array.from({ length: n || 3 }, () => el('span', { class: 'skel' })));
function emptyState(title, body, cta, onCta) {
  return el('div', { class: 'empty' }, el('div', { class: 'empty-ic', html: ICON.empty }),
    el('h3', { text: title }), el('p', { class: 'tr', text: body }),
    cta ? el('button', { class: 'b', text: cta, onclick: onCta }) : null);
}
function errorState(onRetry) {
  return el('div', { class: 'empty' }, el('div', { class: 'empty-ic', html: ICON.warn }),
    el('h3', { text: 'Something went wrong.' }),
    el('button', { class: 'b alt', text: 'Try again', onclick: onRetry }));
}
const ICON = {
  empty: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v16"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3 2 20h20L12 3z"/><path d="M12 9v5M12 17h.01"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  chev: '›',
};

/* ===================== DASHBOARD ===================== */
function vHome() {
  setTab('home');
  const u = curUser(), T0 = dstr();
  const cs = allCards(null).map((x) => x.k), log = getLog(), S = computeStats(cs, log, T0);
  const streak = streakInfo(log.map((e) => e.d), T0).cur;
  const name = (u && (u.profile.first || u.name)) || 'Xush kelibsiz';
  const tile = (n, label) => el('div', { class: 'tile' }, el('b', { text: String(n) }), el('small', { text: label }));
  const nodes = [
    el('div', { class: 'hero' },
      el('div', { class: 'hero-row' }, el('div', {}, el('small', { class: 'hero-eyebrow', text: 'DEUTSCH KOMPASS' }), el('h1', { text: 'Salom, ' + name + '!' })),
        el('span', { class: 'level-badge', text: (u && u.profile.level) || 'A1' })),
      el('p', { class: 'hero-sub', text: T('Your progress is synced with deutschkompass.uz') })),
    el('div', { class: 'tiles' }, tile(S.total, T('Words')), tile(S.learned, T('Words learned')), tile(S.due, T('Due today')), tile(streak, T('Streak') + ' · ' + T('days'))),
  ];
  if (S.due > 0 || S.fresh > 0) {
    nodes.push(card(
      el('div', { class: 'cta-row' }, el('div', {}, el('b', { text: S.due > 0 ? T('Due today') + ': ' + S.due : T('Keep going') }),
        el('small', { class: 'tr', text: S.due > 0 ? (S.due + ' ' + T('words')) : (S.fresh + ' ' + T('words')) })),
        el('button', { class: 'b', text: T('Review'), onclick: () => vFlash('srs') }))));
  }
  // real last-7-days bar from synced log
  const max = Math.max(1, ...S.days.map((d) => d.n));
  nodes.push(card(el('div', { class: 'k', text: 'So‘nggi 7 kun' }),
    el('div', { class: 'spark' }, ...S.days.map((d) => el('span', { class: 'spark-bar', style: 'height:' + Math.round(6 + d.n / max * 46) + 'px', title: d.d + ': ' + d.n })))));
  screen(nodes);
}

/* ===================== LESSONS ===================== */
let LEVEL_OPEN = { A1: true, A2: false, B1: false, B2: false, C1: false };
async function loadLevelLocks() {
  try {
    const r = await fetch(SB_URL + '/rest/v1/course_levels?select=code,is_unlocked', { headers: { apikey: SB_KEY } });
    if (!r.ok) return;
    const rows = await r.json();
    if (Array.isArray(rows) && rows.length) rows.forEach((x) => { LEVEL_OPEN[x.code] = !!x.is_unlocked; });
  } catch (e) {}
}
async function vLessons() {
  setTab('lessons');
  screen([ptitle(T('Lessons'), 'Deutsch lernen'), skeleton(2)]);
  await loadLevelLocks();
  const rows = LV5.map((code) => {
    const L = LEVELS[code], open = !!LEVEL_OPEN[code];
    return el('button', { class: 'lvl' + (open ? '' : ' locked'), type: 'button', 'aria-disabled': String(!open), onclick: () => open ? vLevel(code) : TG.haptic('warning') },
      el('div', { class: 'lvl-badge', text: code }),
      el('div', { class: 'lvl-main' }, el('b', { text: L ? L.name : code }), el('small', { text: (L && L.desc) || '' })),
      el('span', { class: 'lvl-end', html: open ? ICON.chev : ICON.lock }));
  });
  screen([ptitle(T('Lessons'), 'Deutsch lernen'), el('div', { class: 'lvl-list' }, ...rows)]);
}
function vLevel(code) {
  const L = LEVELS[code]; if (!L) return vLessons();
  const items = (L.lessons || []).map((ls, i) => el('button', { class: 'lrow', onclick: () => ls.q && ls.q.length ? vQuiz(code, i) : TG.haptic('light') },
    el('span', { class: 'lrow-no', text: String(i + 1) }),
    el('span', { class: 'lrow-main' }, el('b', { text: ls.t }), el('small', { text: ls.q && ls.q.length ? (ls.q.length + ' ta savol') : 'Tez orada' })),
    el('span', { class: 'lrow-end', html: ICON.chev })));
  screen([ptitle(code + ' · ' + L.name, L.desc), el('div', { class: 'lrow-list' }, ...items)], vLessons);
}
function vQuiz(code, li) {
  const ls = LEVELS[code].lessons[li], qs = ls.q || [];
  let i = 0, correct = 0, answered = false;
  const box = el('div', {});
  function draw() {
    box.innerHTML = '';
    if (i >= qs.length) {
      const pct = Math.round(correct / qs.length * 100);
      // record to the SHARED tests + log so the website sees it too
      const tests = getTests(); tests.push({ d: dstr(), t: Date.now(), kind: 'lesson', level: code, lesson: ls.t, score: correct, total: qs.length, pct });
      store.set('tests', tests.slice(-2000));
      pushLog({ d: dstr(), t: Date.now(), k: 'lesson:' + code + ':' + li, c: 'lesson', m: 'test', ok: pct >= 60 ? 1 : 0, g: '' });
      TG.haptic(pct >= 60 ? 'success' : 'warning');
      box.append(card(el('div', { class: 'quiz-done' }, el('div', { class: 'quiz-score', text: pct + '%' }),
        el('p', { text: correct + ' / ' + qs.length + ' ' + T('Correct') }),
        el('div', { class: 'row' }, el('button', { class: 'b', text: T('Try again'), onclick: () => { i = 0; correct = 0; answered = false; draw(); } }),
          el('button', { class: 'b alt', text: T('Back'), onclick: () => vLevel(code) })))));
      return;
    }
    const q = qs[i]; answered = false;
    const opts = el('div', { class: 'opts' });
    q.o.forEach((o, k) => {
      const btn = el('button', { class: 'opt', text: o, onclick: () => {
        if (answered) return; answered = true;
        const ok = k === q.a;
        [...opts.children].forEach((c, ci) => { if (ci === q.a) c.classList.add('right'); else if (ci === k) c.classList.add('wrong'); c.disabled = true; });
        if (ok) correct++; TG.haptic(ok ? 'success' : 'error');
        next.hidden = false;
      } });
      opts.append(btn);
    });
    const next = el('button', { class: 'b', text: T('Keep going'), hidden: '', onclick: () => { i++; draw(); } });
    box.append(card(el('div', { class: 'k' }, (i + 1) + ' / ' + qs.length), el('p', { class: 'quiz-q', text: q.q }), opts, next));
  }
  draw();
  screen([ptitle(ls.t, code), box], () => vLevel(code));
}

/* ===================== VOCABULARY ===================== */
function vVocab() {
  setTab('vocab');
  fd = store.get('fc', { cols: [] }); // pick up any cloud-merged data
  const cs = allCards(null);
  const head = el('div', { class: 'ptitle row-between' }, el('div', {}, el('h1', { text: T('Vocabulary') }), el('p', { text: 'Wortschatz' })),
    el('button', { class: 'b sm', text: '+ ' + T('Add word'), onclick: () => vAddWord() }));
  const nodes = [head];
  if (cs.length) {
    const T0 = dstr(), S = computeStats(cs.map((x) => x.k), getLog(), T0);
    nodes.push(el('div', { class: 'tiles' },
      el('div', { class: 'tile' }, el('b', { text: String(S.total) }), el('small', { text: T('Words') })),
      el('div', { class: 'tile' }, el('b', { text: String(S.due) }), el('small', { text: T('Due today') })),
      el('div', { class: 'tile' }, el('b', { text: String(S.learned) }), el('small', { text: T('Words learned') }))));
    if (S.due + S.fresh > 0) nodes.push(card(el('div', { class: 'cta-row' },
      el('div', {}, el('b', { text: S.due > 0 ? T('Due today') + ': ' + S.due : 'Yangi: ' + S.fresh }),
        el('small', { class: 'tr', text: S.due > 0 ? 'Takrorlash vaqti keldi' : 'O‘rganishni boshlang' })),
      el('button', { class: 'b', text: T('Review'), onclick: () => vFlash('srs') }))));
    nodes.push(el('div', { class: 'k', text: T('My collections') }));
    fd.cols.forEach((c) => nodes.push(el('button', { class: 'lrow', onclick: () => vCollection(c.id) },
      el('span', { class: 'lrow-main' }, el('b', { text: c.name }), el('small', { text: c.cards.length + ' ' + T('words') })),
      el('span', { class: 'lrow-end', html: ICON.chev }))));
  } else {
    nodes.push(emptyState(T('No words yet'), T('Add your first word to start a collection.'), T('Add word'), () => vAddWord()));
  }
  screen(nodes);
}
function vAddWord(colId) {
  const de = el('input', { type: 'text', placeholder: 'Haus', autocomplete: 'off' });
  const uz = el('input', { type: 'text', placeholder: 'uy', autocomplete: 'off' });
  const msg = el('div', { class: 'res' });
  const save = () => {
    const d = de.value.trim(); if (!d) { de.focus(); return; }
    addWord(d, uz.value, colId);
    TG.haptic('success'); de.value = ''; uz.value = ''; de.focus();
    msg.className = 'res good'; msg.textContent = T('Saved');
  };
  de.addEventListener('keydown', (e) => { if (e.key === 'Enter') uz.focus(); });
  uz.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
  screen([ptitle(T('Add word')),
    card(el('div', { class: 'fld' }, el('label', { text: T('German') }), de),
      el('div', { class: 'fld' }, el('label', { text: T('Uzbek') }), uz),
      el('div', { class: 'row' }, el('button', { class: 'b', text: T('Save'), onclick: save }),
        el('button', { class: 'b alt', text: T('Back'), onclick: () => vVocab() })), msg)],
    () => vVocab());
}
function vCollection(id) {
  fd = store.get('fc', { cols: [] });
  const c = colOf(id); if (!c) return vVocab();
  const cards = c.cards.map((k) => el('div', { class: 'wrow' }, el('b', { text: dispDe(k) }), el('span', { class: 'tr', text: k.uz || '—' })));
  screen([ptitle(c.name, c.cards.length + ' ' + T('words')),
    el('div', { class: 'row' }, el('button', { class: 'b', text: T('Review'), onclick: () => vFlash('srs', id) }),
      el('button', { class: 'b alt', text: '+ ' + T('Add word'), onclick: () => vAddWord(id) })),
    cards.length ? el('div', { class: 'wlist' }, ...cards) : emptyState(T('No words yet'), T('Add your first word to start a collection.'), T('Add word'), () => vAddWord(id))],
    () => vVocab());
}

/* ===================== FLASHCARDS (SRS review) ===================== */
function vFlash(mode, colId) {
  fd = store.get('fc', { cols: [] });
  const pool = poolFor(mode || 'srs', allCards(colId || null), dstr());
  if (!pool.length) { screen([ptitle('Flashcards'), emptyState(T('All caught up!'), T('Nothing to review right now. Add more words or come back later.'), T('Add word'), () => vAddWord(colId))], () => (colId ? vCollection(colId) : vVocab())); return; }
  let i = 0, shown = false, done = 0;
  const box = el('div', {});
  function draw() {
    box.innerHTML = '';
    if (i >= pool.length) {
      TG.haptic('success');
      box.append(card(el('div', { class: 'quiz-done' }, el('div', { class: 'quiz-score', text: done + '' }),
        el('p', { text: T('Review') + ' ✓' }),
        el('button', { class: 'b', text: T('Back'), onclick: () => (colId ? vCollection(colId) : vVocab()) }))));
      return;
    }
    const it = pool[i], k = it.k;
    const face = el('div', { class: 'fc-face' + (shown ? ' flipped' : '') },
      el('div', { class: 'fc-de', text: dispDe(k) }),
      shown ? el('div', { class: 'fc-uz', text: k.uz || '—' }) : el('small', { class: 'tr', text: 'Javobni ko‘rish uchun bosing' }));
    face.addEventListener('click', () => { if (!shown) { shown = true; TG.haptic('light'); draw(); } });
    box.append(el('div', { class: 'k' }, (i + 1) + ' / ' + pool.length), card(face));
    if (shown) {
      const grade = (g, ok) => { record(it, 'srs', ok, g); done += ok ? 1 : 0; i++; shown = false; TG.haptic(ok ? 'success' : 'warning'); draw(); };
      box.append(el('div', { class: 'grades' },
        el('button', { class: 'b grade again', text: T('Again'), onclick: () => grade('again', false) }),
        el('button', { class: 'b grade good', text: T('Good'), onclick: () => grade('good', true) }),
        el('button', { class: 'b grade easy', text: T('Easy'), onclick: () => grade('easy', true) })));
    }
  }
  draw();
  screen([ptitle('Flashcards'), box], () => (colId ? vCollection(colId) : vVocab()));
}

/* ===================== EXAMS (Prüfungen) ===================== */
async function vExams() {
  setTab('exams');
  screen([ptitle(T('Exams'), 'Prüfungen'), skeleton(2)]);
  let attempts = [];
  try { attempts = (await sbRest('GET', 'exam_attempts?select=id,level,status,started_at,finished_at,exam_results(percent)&order=created_at.desc&limit=20')) || []; }
  catch (e) { if (e.message !== 'signin') { screen([ptitle(T('Exams'), 'Prüfungen'), errorState(vExams)]); return; } }
  const nodes = [ptitle(T('Exams'), 'Prüfungen')];
  // real past results (shared with web)
  if (attempts.length) {
    nodes.push(el('div', { class: 'k', text: 'Natijalaringiz' }));
    attempts.forEach((a) => {
      const pct = (a.exam_results && a.exam_results[0] && a.exam_results[0].percent);
      nodes.push(el('div', { class: 'wrow' }, el('b', { text: (a.level || '—') + ' · ' + (a.status === 'finished' ? 'Yakunlangan' : 'Jarayonda') }),
        el('span', { class: 'tr', text: (pct != null ? Math.round(pct) + '%' : '—') + ' · ' + String(a.started_at || '').slice(0, 10) })));
    });
  } else {
    nodes.push(emptyState('Hali imtihon topshirilmagan', 'Mock testni to‘liq web ilovada topshiring — natija shu yerda ko‘rinadi.'));
  }
  nodes.push(card(el('b', { text: 'To‘liq Mock Test' }), el('p', { class: 'tr', text: 'telc uslubidagi to‘liq imtihon web ilovada. Bitta akkaunt — natijalar shu yerga sinxronlanadi.' }),
    el('a', { class: 'b', href: 'https://deutschkompass.uz/', target: '_blank', rel: 'noopener', text: 'Web ilovada ochish' })));
  screen(nodes);
}

/* ===================== PROFILE ===================== */
function vProfile() {
  setTab('profile');
  const u = curUser();
  if (!u) { screen([ptitle(T('Profile')), card(el('p', { text: T('Signing you in…') }))]); return; }
  const p = u.profile;
  const first = el('input', { type: 'text', value: p.first || '' });
  const last = el('input', { type: 'text', value: p.last || '' });
  const level = el('select', {}, ...LV5.map((x) => el('option', { value: x, text: x, ...(x === p.level ? { selected: '' } : {}) })));
  const goal = el('textarea', { rows: '2', maxlength: '120' }); goal.value = p.goal || '';
  const msg = el('div', { class: 'res' });
  const save = async () => {
    msg.className = 'res'; msg.textContent = T('Loading…');
    try {
      await saveProfile({ first: first.value.trim(), last: last.value.trim(), username: p.username, avatar: p.avatar, level: level.value, goal: goal.value.trim() });
      await loadMe(); TG.haptic('success'); msg.className = 'res good'; msg.textContent = T('Saved');
    } catch (e) { msg.className = 'res bad'; msg.textContent = T('Something went wrong.'); }
  };
  const initials = ((p.first || u.email || '?')[0] || '?').toUpperCase();
  screen([
    el('div', { class: 'prof-head' }, el('div', { class: 'avatar', text: initials }),
      el('div', {}, el('b', { text: (p.first + ' ' + p.last).trim() || u.name }), el('small', { class: 'tr', text: u.email }),
        u.telegram_id ? el('small', { class: 'tr', text: 'Telegram · ' + u.telegram_id }) : null)),
    card(el('div', { class: 'fld' }, el('label', { text: T('First name') }), first),
      el('div', { class: 'fld' }, el('label', { text: T('Last name') }), last),
      el('div', { class: 'fld' }, el('label', { text: T('Level') }), level),
      el('div', { class: 'fld' }, el('label', { text: T('Learning goal') }), goal),
      el('div', { class: 'row' }, el('button', { class: 'b', text: T('Save'), onclick: save })), msg),
    card(el('div', { class: 'cta-row' }, el('div', {}, el('b', { text: T('Sign out') }), el('small', { class: 'tr', text: u.email })),
      el('button', { class: 'b alt', text: T('Sign out'), onclick: () => { cloud.signOut(); boot(); } }))),
  ]);
}

/* ----- router ----- */
const ROUTES = { home: vHome, lessons: vLessons, vocab: vVocab, exams: vExams, profile: vProfile };
function go(tab) { TG.haptic('selection'); (ROUTES[tab] || vHome)(); }
