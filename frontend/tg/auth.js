/* ---------- Auth: Telegram initData -> real Supabase session ----------
   Inside Telegram we send the signed initData to the tg-auth edge function, which verifies the signature on
   the server (the bot token never reaches us) and returns a real Supabase session. We store it in the same
   'dl_cloud' slot the web uses, so sbRest / sync.js / profiles all work with the shared account and progress.

   Outside Telegram (development only) a small email/password form uses the web's Supabase Auth so the UI can
   be tested; this path is never shown inside Telegram. */

const tgId = () => (TG.initDataUnsafe.user && TG.initDataUnsafe.user.id) || null;

async function tgAuthCall(extra) {
  if (!TG.inside) throw new Error('no_init_data');
  const r = await fetch(TG_AUTH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SB_KEY },
    body: JSON.stringify(Object.assign({ initData: TG.initData }, extra || {})),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw new Error(d.error || 'tg_auth_failed');
  return d;
}

/* Remove this app's data from the device. Used when the learner changes, so that one person's words are never
   merged into another person's account. */
function wipeLocal() {
  clearTimeout(SYNC.timer); clearTimeout(SYNC.retry); SYNC.dirty = false;
  try { Object.keys(localStorage).filter((k) => k.startsWith('dl_') && k !== 'dl_prefs').forEach((k) => localStorage.removeItem(k)); } catch (e) {}
  fd = { cols: [] };
}

async function adopt(session) {
  cloud.set(session);
  store.set('tg_owner', tgId());
  store.set('me', null);
  if (!(await loadMe())) throw new Error('profile');
}

/* Returns true once we hold a usable session. Reuses an existing session only for the same Telegram user. */
async function ensureSession() {
  if (TG.inside && cloud.get() && store.get('tg_owner', null) !== tgId()) wipeLocal();
  if (cloud.get() && (await cloud.token())) {
    if (!curUser()) await loadMe();
    if (curUser()) return true;
  }
  if (TG.inside) { await adopt(await tgAuthCall()); return true; }
  return false; // dev: caller shows the email fallback
}

/* Link an existing deutschkompass.uz account. The password goes straight to Supabase Auth, exactly as on the
   website; tg-auth receives only the resulting token, which proves the account belongs to this person.
   Local progress stays, so the next sync merges it into the linked account. */
async function linkWebAccount(email, password) {
  await syncNow();
  const web = await cloud.call('token?grant_type=password', { email, password });
  await adopt(await tgAuthCall({ link_token: web.access_token }));
  await syncNow();
}

/* Release the linked account. Its data is saved first, then removed from this device. */
async function unlinkWebAccount() {
  await syncNow();
  if (SYNC.dirty) throw new Error('sync');
  const s = await tgAuthCall({ unlink: true });
  wipeLocal();
  await adopt(s);
  await syncNow();
}

/* Dev-only email sign-in (outside Telegram). */
async function devEmailSignIn(email, password) {
  await cloud.signIn(email, password);
  await loadMe();
  return true;
}
