/* ---------- Boot + shell ----------
   1) init Telegram, adopt theme, 2) obtain a session (Telegram initData -> tg-auth, or dev email),
   3) draw the bottom tab bar and route to the dashboard, 4) kick an initial progress sync. */

function showBooting(text) {
  app().innerHTML = '';
  app().append(el('div', { class: 'boot' }, el('div', { class: 'boot-logo', text: 'DK' }),
    el('div', { class: 'spinner' }), el('p', { class: 'tr', text: text || T('Signing you in…') })));
  $('bar').hidden = true;
}
function showAuthError(retry) {
  app().innerHTML = '';
  const nodes = [el('div', { class: 'empty' }, el('div', { class: 'empty-ic', html: ICON.warn }),
    el('h3', { text: T('Could not sign in through Telegram.') }),
    el('button', { class: 'b', text: T('Try again'), onclick: retry }))];
  if (!TG.inside) nodes.push(devLogin()); // outside Telegram: offer the dev email form
  app().append(el('div', { class: 'wrap' }, ...nodes));
  $('bar').hidden = true;
}
function devLogin() {
  const email = el('input', { type: 'email', placeholder: 'you@example.com', autocomplete: 'email' });
  const pass = el('input', { type: 'password', placeholder: '••••••', autocomplete: 'current-password' });
  const msg = el('div', { class: 'res' });
  const run = async () => {
    msg.className = 'res'; msg.textContent = T('Loading…');
    try { await devEmailSignIn(email.value.trim().toLowerCase(), pass.value); afterAuth(); }
    catch (e) { msg.className = 'res bad'; msg.textContent = 'Email yoki parol noto‘g‘ri.'; }
  };
  return el('div', { class: 'card', style: 'margin-top:18px;text-align:left' },
    el('p', { class: 'tr', text: T('Open this app from Telegram.') + ' (dev: email bilan kirish)' }),
    el('div', { class: 'fld' }, el('label', { text: T('Email') }), email),
    el('div', { class: 'fld' }, el('label', { text: T('Password') }), pass),
    el('button', { class: 'b', text: T('Log in'), onclick: run }), msg);
}

function renderBar() {
  const bar = $('bar'); bar.hidden = false; bar.innerHTML = '';
  const TABS = [['home', 'Bosh sahifa', 'home'], ['lessons', 'Kurslar', 'book'], ['vocab', 'Wortschatz', 'cards'], ['exams', 'Imtihonlar', 'exam'], ['progress', 'Progress', 'chart'], ['profile', 'Profil', 'user']];
  TABS.forEach(([t, label, ic]) => bar.append(el('button', { 'data-t': t, onclick: () => go(t) },
    el('span', { class: 'bar-ic', html: BAR_ICON[ic] }), el('span', { class: 'bar-l', text: label }))));
}
const BAR_ICON = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M18 3v16"/></svg>',
  cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="6" width="14" height="12" rx="2"/><path d="M7 3h11a2 2 0 0 1 2 2v11"/></svg>',
  exam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 3h9l5 5v13H6z"/><path d="M9 12h6M9 16h6"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
};

// Which tab to open first: ?s= query (set by the bot's inline buttons) or Telegram start_param.
// Accepts both English tab ids and the bot's section names.
function startTab() {
  let s = '';
  try { s = new URLSearchParams(location.search).get('s') || ''; } catch (e) {}
  if (!s && TG.initDataUnsafe && TG.initDataUnsafe.start_param) s = TG.initDataUnsafe.start_param;
  const map = {
    home: 'home', dashboard: 'home',
    progress: 'progress', stats: 'progress',
    lessons: 'lessons', kurslar: 'lessons', lernen: 'lessons',
    vocab: 'vocab', wortschatz: 'vocab', words: 'vocab',
    exams: 'exams', imtihonlar: 'exams', pruefungen: 'exams',
    profile: 'profile', profil: 'profile', premium: 'premium',
  };
  return map[String(s).toLowerCase()] || 'home';
}

function afterAuth() {
  renderBar();
  go(startTab());
  // initial sync (pull remote progress, merge, refresh the dashboard once done)
  if (typeof syncNow === 'function') {
    try {
      syncNow().then(() => { fd = store.get('fc', { cols: [] }); if (CURRENT.tab === 'home') vHome(); }).catch(() => {});
    } catch (e) {}
  }
}

async function boot() {
  showBooting();
  try {
    const ok = await ensureSession();
    if (!ok) { showAuthError(boot); return; }
    afterAuth();
  } catch (e) {
    showAuthError(boot);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  TG.ready(); TG.expand(); TG.disableVertical(); applyTgTheme(); TG.onTheme(applyTgTheme);
  boot();
});
