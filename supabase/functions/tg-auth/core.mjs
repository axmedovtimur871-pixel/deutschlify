// DEUTSCH KOMPASS · tg-auth core logic. No Deno and no imports, so Node runs the very same code in core.test.mjs.
//
// Trust rule: profiles.telegram_id is only a LOOKUP HINT. Under RLS a user may update their own profiles row,
// so that column alone could be forged. The proof of a link is auth.users.app_metadata.telegram_id, which only
// the service role can write. A profiles row whose owner lacks the matching app_metadata is ignored and cleared.

const enc = new TextEncoder();

export async function hmacSha256(keyBytes, msg) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", key, enc.encode(msg));
}
export const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
export async function verifyInitData(initData, botToken, maxAge, nowMs = Date.now()) {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return { ok: false, reason: "no_hash" };
  const pairs = [];
  for (const [k, v] of params) if (k !== "hash") pairs.push(`${k}=${v}`);
  pairs.sort();
  const secretKey = await hmacSha256(enc.encode("WebAppData"), botToken);
  const computed = toHex(await hmacSha256(secretKey, pairs.join("\n")));
  if (computed.length !== hash.length) return { ok: false, reason: "bad_signature" };
  let diff = 0;
  for (let i = 0; i < computed.length; i++) diff |= computed.charCodeAt(i) ^ hash.charCodeAt(i);
  if (diff !== 0) return { ok: false, reason: "bad_signature" };
  const authDate = Number(params.get("auth_date") ?? "0");
  if (!authDate) return { ok: false, reason: "no_auth_date" };
  const age = Math.floor(nowMs / 1000) - authDate;
  if (age > maxAge || age < -300) return { ok: false, reason: "expired" };
  return { ok: true, params };
}

// Address of a Telegram-only account. The HMAC part makes it unguessable, so nobody can register it in advance
// through the public sign-up form and wait for the Telegram user to land in an account they control.
export async function telegramEmail(telegramId, botToken, domain) {
  const tag = toHex(await hmacSha256(enc.encode(botToken), "dk-email:" + telegramId)).slice(0, 20);
  return `tg${telegramId}-${tag}@${domain}`;
}

const owns = (user, telegramId) => Number(user?.app_metadata?.telegram_id) === telegramId;
const fail = (error, status) => ({ error, status });

async function setProfileTelegramId(admin, userId, telegramId) {
  // The column is unique: release it from any other row first.
  const a = await admin.from("profiles").update({ telegram_id: null }).eq("telegram_id", telegramId).neq("id", userId);
  if (a.error) return a.error;
  const b = await admin.from("profiles").update({ telegram_id: telegramId }).eq("id", userId);
  return b.error ?? null;
}

// Find the account proven to belong to this Telegram user, or create a Telegram-only one.
export async function resolveUser(admin, tgUser, email) {
  const telegramId = tgUser.id;
  const { data: row, error } = await admin.from("profiles").select("id").eq("telegram_id", telegramId).maybeSingle();
  if (error) return fail("lookup_failed", 500);
  if (row?.id) {
    const { data } = await admin.auth.admin.getUserById(row.id);
    if (owns(data?.user, telegramId)) return { user: data.user };
  }
  const first = tgUser.first_name ?? "", last = tgUser.last_name ?? "";
  const fullName = `${first} ${last}`.trim() || tgUser.username || `tg${telegramId}`;
  const created = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    app_metadata: { telegram_id: telegramId },
    user_metadata: { provider: "telegram", full_name: fullName, first, last, username: tgUser.username ?? "", avatar: tgUser.photo_url ?? "" },
  });
  let user = created.data?.user ?? null;
  if (!user) {
    // Already exists (second device at the same moment, or after an unlink): generateLink returns the user.
    const { data } = await admin.auth.admin.generateLink({ type: "magiclink", email });
    user = data?.user ?? null;
    if (!owns(user, telegramId)) return fail("user_create_failed", 500);
  }
  if (await setProfileTelegramId(admin, user.id, telegramId)) return fail("profile_failed", 500);
  return { user };
}

// Link an existing website account. The caller has proven BOTH sides: signed initData and that account's own token.
export async function linkUser(admin, telegramId, linkToken, domain) {
  const { data, error } = await admin.auth.getUser(linkToken);
  const user = data?.user;
  if (error || !user?.email) return fail("bad_link_token", 401);
  if (user.email.endsWith("@" + domain)) return fail("not_a_web_account", 400);
  const current = user.app_metadata?.telegram_id;
  if (current && Number(current) !== telegramId) return fail("linked_to_other_telegram", 409);

  // One Telegram user = one website account: release a previously linked one.
  const { data: row } = await admin.from("profiles").select("id").eq("telegram_id", telegramId).maybeSingle();
  if (row?.id && row.id !== user.id) {
    const { data: old } = await admin.auth.admin.getUserById(row.id);
    if (owns(old?.user, telegramId) && !old.user.email.endsWith("@" + domain)) return fail("unlink_first", 409);
  }
  const up = await admin.auth.admin.updateUserById(user.id, { app_metadata: { telegram_id: telegramId } });
  if (up.error) return fail("link_failed", 500);
  if (await setProfileTelegramId(admin, user.id, telegramId)) return fail("profile_failed", 500);
  return { user: up.data?.user ?? user };
}

export async function unlinkUser(admin, telegramId, domain) {
  const { data: row } = await admin.from("profiles").select("id").eq("telegram_id", telegramId).maybeSingle();
  if (!row?.id) return {};
  const { data } = await admin.auth.admin.getUserById(row.id);
  if (!owns(data?.user, telegramId) || data.user.email.endsWith("@" + domain)) return {};
  const up = await admin.auth.admin.updateUserById(row.id, { app_metadata: { telegram_id: null } });
  if (up.error) return fail("unlink_failed", 500);
  const { error } = await admin.from("profiles").update({ telegram_id: null }).eq("id", row.id);
  return error ? fail("unlink_failed", 500) : {};
}
