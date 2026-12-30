/* ---------- Auth: Telegram initData -> real Supabase session ----------
   Inside Telegram we send the signed initData to the tg-auth edge function, which verifies the signature on
   the server (the bot token never reaches us) and returns a real Supabase session. We store it in the same
   'dl_cloud' slot the web uses, so sbRest / sync.js / profiles all work with the shared account and progress.

   Outside Telegram (development only) a small email/password form uses the web's Supabase Auth so the UI can
   be tested; this path is never shown inside Telegram. */

async function tgSignIn() {
  if (!TG.inside || !TG.initData) throw new Error('no_init_data');
  const r = await fetch(TG_AUTH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SB_KEY },
    body: JSON.stringify({ initData: TG.initData }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw new Error(d.error || 'tg_auth_failed');
  cloud.set(d);              // store the real Supabase session (dl_cloud)
  await loadMe();            // populate dl_me from profiles + metadata
  return true;
}

/* Returns true once we hold a usable session. Reuses an existing session if still valid. */
async function ensureSession() {
  if (cloud.get() && (await cloud.token())) {
    if (!curUser()) await loadMe();
    return true;
  }
  if (TG.inside) { await tgSignIn(); return true; }
  return false; // dev: caller shows the email fallback
}

/* Dev-only email sign-in (outside Telegram). */
async function devEmailSignIn(email, password) {
  await cloud.signIn(email, password);
  await loadMe();
  return true;
}
