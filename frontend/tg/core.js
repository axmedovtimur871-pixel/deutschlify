/* ---------- Deutsch Kompass · Telegram Mini App — shared core ----------
   This mirrors the web app's data contract EXACTLY so the Mini App shares one account and one progress:
   - same Supabase project (SB_URL / SB_KEY, identical to frontend/build/ai.js),
   - same localStorage layout: every key is prefixed 'dl_' (store), the session lives in 'dl_cloud' (cloud),
     and progress lives under the synced keys fc/goals/lprog/tests/ach/log/sync_tomb.
   Because the contract is identical, the web's sync.js + syncmerge.js (reused verbatim by build.py) push the
   same user_data row the website uses. The only new thing here is HOW we obtain the session (Telegram initData
   -> tg-auth edge function -> real Supabase session), done in auth.js. */

const SB_URL = 'https://ajrblgdfumbjebdijrhj.supabase.co';
const SB_KEY = 'sb_publishable_qEnXQqrmRsCDU1Yv8O8hog_hTUKZSBH';
const TG_AUTH_URL = SB_URL + '/functions/v1/tg-auth';

/* Same store as frontend/t/index.html:383 — dl_ prefix, JSON values, never throws. */
const store = {
  get(k, d) { try { const v = localStorage.getItem('dl_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('dl_' + k, JSON.stringify(v)); } catch (e) {} },
};

/* Same session contract as frontend/build/ai.js: session in 'dl_cloud' as {at, rt, exp, email}. */
const cloud = {
  get() { return store.get('cloud', null); },
  set(s) {
    store.set('cloud', s && s.access_token
      ? { at: s.access_token, rt: s.refresh_token, exp: Date.now() + (s.expires_in || 3600) * 1000, email: (s.user && s.user.email) || (s.email || '') }
      : null);
  },
  async call(path, body) {
    const r = await fetch(SB_URL + '/auth/v1/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error_code || d.msg || d.error_description || d.message || 'auth');
    return d;
  },
  async signIn(email, password) { this.set(await this.call('token?grant_type=password', { email, password })); },
  async token() {
    const s = this.get(); if (!s) return null;
    if (s.exp - 60000 > Date.now()) return s.at;
    try { const d = await this.call('token?grant_type=refresh_token', { refresh_token: s.rt }); this.set(d); return d.access_token; }
    catch (e) { this.set(null); return null; }
  },
  signOut() { this.set(null); store.set('me', null); },
};

/* A Telegram-only account has a generated address; a linked website account has the learner's own. */
const isTgOnly = (email) => /@telegram\.deutschkompass\.uz$/i.test(email || '');

/* Same 'me' cache + curUser as frontend/build/accounts.js. */
const curUser = () => { if (!cloud.get()) return null; const m = store.get('me', null); return m && m.id ? m : null; };

/* JWT 'sub' (user id), same helper the web calls examUid. */
function jwtSub(tk) { try { return JSON.parse(atob((tk || '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub; } catch (e) { return null; } }

/* Same REST shape as frontend/build/dash.js:208 / exam_sim.js:60. Guests use the anon key (RLS returns
   published rows); signed-in calls carry the user's access token so RLS gives their own rows. */
async function sbRest(method, path, body, extra) {
  const tk = await cloud.token();
  const headers = Object.assign({ apikey: SB_KEY, Authorization: 'Bearer ' + (tk || SB_KEY) }, body === undefined ? {} : { 'Content-Type': 'application/json' }, extra || {});
  const r = await fetch(SB_URL + '/rest/v1/' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  if (r.status === 401) { cloud.set(null); throw new Error('signin'); }
  if (r.status === 409) throw new Error('db 409');
  if (!r.ok) throw new Error('db ' + r.status);
  if (method === 'GET' || (extra && extra.Prefer && /return=representation/.test(extra.Prefer))) return r.json().catch(() => null);
  return null;
}

/* Load the signed-in user into 'me' (same profiles + metadata shape as the web). */
async function loadMe() {
  if (!cloud.get()) { store.set('me', null); return null; }
  try {
    const tk = await cloud.token(); if (!tk) { store.set('me', null); return null; }
    const uid = jwtSub(tk);
    const [auRes, rows] = await Promise.all([
      fetch(SB_URL + '/auth/v1/user', { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + tk } }).then((r) => r.json()),
      sbRest('GET', 'profiles?id=eq.' + uid + '&select=*'),
    ]);
    let pr = (rows && rows[0]) || null;
    if (!pr) { try { pr = (await sbRest('POST', 'profiles', { id: uid, email: auRes.email, full_name: '' }, { Prefer: 'return=representation' }))[0]; } catch (e) { pr = {}; } }
    const md = auRes.user_metadata || {};
    const full = (pr.full_name || '').trim().split(/\s+/);
    const first = md.first !== undefined ? md.first : (full[0] || '');
    const last = md.last !== undefined ? md.last : full.slice(1).join(' ');
    const me = {
      id: uid, email: auRes.email, telegram_id: md.telegram_id || pr.telegram_id || null,
      name: (first + ' ' + last).trim() || (auRes.email || '').split('@')[0], role: pr.role || 'student',
      profile: { first, last, username: md.username || '', level: md.level || pr.level || 'A1', goal: pr.goal || '', avatar: md.avatar || '' },
    };
    store.set('me', me);
    return me;
  } catch (e) { if (e.message === 'signin') store.set('me', null); return store.get('me', null); }
}

/* Write a profile change (metadata + profiles), same as the web's accountSync. */
async function saveProfile(p) {
  const tk = await cloud.token(); if (!tk) throw new Error('signin');
  const uid = jwtSub(tk);
  await fetch(SB_URL + '/auth/v1/user', {
    method: 'PUT', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + tk },
    body: JSON.stringify({ data: { first: p.first || '', last: p.last || '', username: p.username || '', avatar: p.avatar || '', level: p.level || 'A1' } }),
  });
  const body = { full_name: ((p.first || '') + ' ' + (p.last || '')).trim(), goal: (p.goal || '').slice(0, 120) };
  if (['A1', 'A2', 'B1', 'B2', 'C1'].includes(p.level)) body.level = p.level;
  await sbRest('PATCH', 'profiles?id=eq.' + uid, body, { Prefer: 'return=minimal' });
}

/* ---------- tiny DOM + i18n helpers (same spirit as the web's h()/T(), Uzbek by default) ---------- */
const $ = (id) => document.getElementById(id);
const UZ = {
  'Dashboard': 'Boshqaruv', 'Lessons': 'Darslar', 'Vocabulary': 'So‘zlar', 'Exams': 'Imtihonlar', 'Profile': 'Profil',
  'Words': 'So‘zlar', 'Tests': 'Testlar', 'Streak': 'Ketma-ketlik', 'day': 'kun', 'days': 'kun',
  'Continue learning': 'O‘qishni davom ettirish', 'Review': 'Takrorlash', 'Add word': 'So‘z qo‘shish',
  'Loading…': 'Yuklanmoqda…', 'Something went wrong.': 'Xatolik yuz berdi.', 'Try again': 'Qayta urinish',
  'Sign out': 'Chiqish', 'Save': 'Saqlash', 'Saved': 'Saqlandi', 'Cancel': 'Bekor qilish', 'Level': 'Daraja',
  'Learning goal': 'O‘qish maqsadi', 'First name': 'Ism', 'Last name': 'Familiya',
  'No words yet': 'Hali so‘z yo‘q', 'Add your first word to start a collection.': 'Birinchi so‘zingizni qo‘shing.',
  'German': 'Nemischa', 'Uzbek': 'O‘zbekcha', 'All caught up!': 'Hammasi takrorlandi!',
  'Nothing to review right now. Add more words or come back later.': 'Hozircha takrorlash uchun so‘z yo‘q. Keyinroq qayting.',
  'Show answer': 'Javobni ko‘rsatish', 'Again': 'Qaytadan', 'Good': 'Yaxshi', 'Easy': 'Oson',
  'Correct': 'To‘g‘ri', 'Keep going': 'Davom eting', 'My collections': 'Mening to‘plamlarim',
  'No lessons available yet.': 'Hali darslar yo‘q.', 'No exams available yet.': 'Hali imtihonlar yo‘q.',
  'Signing you in…': 'Tizimga kirilmoqda…', 'Could not sign in through Telegram.': 'Telegram orqali kirib bo‘lmadi.',
  'Open this app from Telegram.': 'Bu ilovani Telegram orqali oching.', 'words': 'ta so‘z',
  'Your progress is synced with deutschkompass.uz': 'Progressingiz deutschkompass.uz bilan sinxronlangan',
  'lessons': 'ta dars', 'Start': 'Boshlash', 'Due today': 'Bugun takrorlash', 'Words learned': 'O‘rganilgan so‘zlar',
  'Back': 'Orqaga', 'Email': 'Email', 'Password': 'Parol', 'Log in': 'Kirish',
};
function T(s) { const ui = (store.get('prefs', {}) || {}).ui; return (ui === 'en') ? s : (UZ[s] || s); }
function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const k in (attrs || {})) {
    if (k === 'class') e.className = attrs[k];
    else if (k === 'html') e.innerHTML = attrs[k];
    else if (k === 'text') e.textContent = T(attrs[k]);
    else if (k === 'raw') e.textContent = attrs[k]; // learning content and user data: never translated
    else if (k.slice(0, 2) === 'on' && typeof attrs[k] === 'function') e.addEventListener(k.slice(2), attrs[k]);
    else if (attrs[k] != null) e.setAttribute(k, attrs[k]);
  }
  kids.flat().forEach((c) => { if (c != null) e.append(c.nodeType ? c : document.createTextNode(c)); });
  return e;
}
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
