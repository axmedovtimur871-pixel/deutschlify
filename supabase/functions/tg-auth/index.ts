// DEUTSCH KOMPASS · Telegram Mini App auth bridge (Supabase Edge Function)
// Deployed with verify_jwt=false — this is the sign-in endpoint, called with the anon apikey and no user JWT;
// it authenticates the caller itself by verifying the Telegram initData signature below.
//
// POST /functions/v1/tg-auth   { initData: "<Telegram.WebApp.initData query string>" }
//   -> { access_token, refresh_token, expires_in, token_type, user: { id, telegram_id, ... } }
//
// What it does, and why it is safe:
//   1. Verifies the Telegram WebApp initData HMAC SIGNATURE **on the server only**, using the bot token
//      (secret TELEGRAM_BOT_TOKEN). The bot token never reaches the browser. A request with a bad or
//      missing signature, or a stale auth_date, is rejected — we never trust the client's claim of who it is.
//   2. Finds (or creates) the Supabase auth user that belongs to this Telegram account, keyed by
//      profiles.telegram_id, using the service role. The service role key stays in the function secret.
//   3. Mints a **real Supabase session** (access + refresh token) for that user via the admin
//      generateLink -> verifyOtp (magiclink) pattern, so the Mini App reuses the exact same auth that the
//      web app uses: sbRest, public.user_data progress sync and public.profiles all work unchanged, under
//      the same RLS (auth.uid() = user_id).
//
// Secrets required on the function (set with `supabase secrets set ...`, NOT committed):
//   TELEGRAM_BOT_TOKEN          the bot's token from @BotFather
//   SUPABASE_URL                (provided automatically in the Edge runtime)
//   SUPABASE_ANON_KEY           (provided automatically)
//   SUPABASE_SERVICE_ROLE_KEY   (provided automatically)
// Optional:
//   TG_AUTH_MAX_AGE_SECONDS     how old initData may be (default 86400 = 24h)
//   TG_EMAIL_DOMAIN             deterministic email domain for Telegram users (default "telegram.deutschkompass.uz")
//
// NOTE: the owner sets TELEGRAM_BOT_TOKEN as a function secret. Until the profiles.telegram_id migration is
// applied, the telegram_id lookup/upsert degrades gracefully (users are matched by their deterministic email
// instead) — but apply the migration before go-live so the telegram_id link is stored. The signature check
// (step 1) runs before any user creation, so an unsigned request never creates an account.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const MAX_AGE = Number(Deno.env.get("TG_AUTH_MAX_AGE_SECONDS") ?? "86400");
const EMAIL_DOMAIN = Deno.env.get("TG_EMAIL_DOMAIN") ?? "telegram.deutschkompass.uz";

// ---- Telegram initData signature verification (HMAC-SHA256) ----
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
async function hmacSha256(keyBytes: ArrayBuffer | Uint8Array, msg: string): Promise<ArrayBuffer> {
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes as ArrayBuffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
}
const toHex = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function verifyInitData(
  initData: string,
  botToken: string,
): Promise<{ ok: boolean; reason?: string; params?: URLSearchParams }> {
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(initData);
  } catch {
    return { ok: false, reason: "bad_init_data" };
  }
  const hash = params.get("hash");
  if (!hash) return { ok: false, reason: "no_hash" };

  // Build the data-check-string: every field except hash, sorted by key, "key=value" joined by "\n".
  const pairs: string[] = [];
  for (const [k, v] of params) {
    if (k === "hash") continue;
    pairs.push(`${k}=${v}`);
  }
  pairs.sort();
  const dataCheckString = pairs.join("\n");

  // secret_key = HMAC_SHA256(key="WebAppData", message=bot_token)
  const secretKey = await hmacSha256(new TextEncoder().encode("WebAppData"), botToken);
  const computed = toHex(await hmacSha256(secretKey, dataCheckString));

  // Constant-time-ish compare.
  if (computed.length !== hash.length) return { ok: false, reason: "bad_signature" };
  let diff = 0;
  for (let i = 0; i < computed.length; i++) diff |= computed.charCodeAt(i) ^ hash.charCodeAt(i);
  if (diff !== 0) return { ok: false, reason: "bad_signature" };

  // Freshness: reject stale initData (replay protection).
  const authDate = Number(params.get("auth_date") ?? "0");
  if (!authDate || Number.isNaN(authDate)) return { ok: false, reason: "no_auth_date" };
  const ageSec = Math.floor(Date.now() / 1000) - authDate;
  if (ageSec > MAX_AGE) return { ok: false, reason: "expired" };

  return { ok: true, params };
}

type TgUser = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!botToken || !url || !anon || !service) return json({ error: "not_configured" }, 503);

  let payload: { initData?: string };
  try {
    payload = await req.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const initData = (payload.initData ?? "").toString();
  if (!initData) return json({ error: "missing_init_data" }, 400);

  // 1) Verify the signature on the server. Never trust the client's identity claim without this.
  const v = await verifyInitData(initData, botToken);
  if (!v.ok || !v.params) return json({ error: "invalid_init_data", reason: v.reason }, 401);

  let tgUser: TgUser;
  try {
    tgUser = JSON.parse(v.params.get("user") ?? "null");
  } catch {
    tgUser = null as unknown as TgUser;
  }
  if (!tgUser || typeof tgUser.id !== "number") return json({ error: "no_user" }, 400);

  const telegramId = tgUser.id;
  const admin = createClient(url, service, { auth: { persistSession: false } });

  // 2) Find or create the Supabase auth user for this Telegram account (keyed by profiles.telegram_id).
  //    A deterministic, non-deliverable email is used as the auth identity; the account is email-confirmed
  //    server-side so no email is ever sent.
  const email = `tg${telegramId}@${EMAIL_DOMAIN}`;
  let userId: string | null = null;

  const { data: existing } = await admin
    .from("profiles")
    .select("id")
    .eq("telegram_id", telegramId)
    .maybeSingle();
  if (existing?.id) {
    userId = existing.id;
  } else {
    // Create the auth user. If one already exists for this email (re-run / race), fall back to looking it up.
    const { data: created, error: cErr } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: {
        provider: "telegram",
        telegram_id: telegramId,
        first: tgUser.first_name ?? "",
        last: tgUser.last_name ?? "",
        username: tgUser.username ?? "",
        avatar: tgUser.photo_url ?? "",
      },
    });
    if (created?.user?.id) {
      userId = created.user.id;
    } else if (cErr) {
      // Likely already registered: find the existing auth user by email (paged lookup).
      for (let page = 1; page <= 20 && !userId; page++) {
        const { data: list } = await admin.auth.admin.listUsers({ page, perPage: 200 });
        const hit = list?.users?.find((u) => (u.email ?? "").toLowerCase() === email.toLowerCase());
        if (hit) userId = hit.id;
        if (!list || list.users.length < 200) break;
      }
      if (!userId) return json({ error: "user_create_failed" }, 500);
    } else {
      return json({ error: "user_create_failed" }, 500);
    }
  }

  // Upsert the profile row so telegram_id, name and level stay in sync with the web app's profiles shape.
  const fullName = [tgUser.first_name ?? "", tgUser.last_name ?? ""].join(" ").trim();
  await admin.from("profiles").upsert(
    {
      id: userId,
      email,
      telegram_id: telegramId,
      full_name: fullName || (tgUser.username ?? `tg${telegramId}`),
    },
    { onConflict: "id" },
  );

  // 3) Mint a real Supabase session via admin generateLink -> verifyOtp (magiclink).
  const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email,
  });
  const hashed = linkData?.properties?.hashed_token;
  if (linkErr || !hashed) return json({ error: "link_failed" }, 500);

  const anonClient = createClient(url, anon, { auth: { persistSession: false } });
  const { data: sess, error: vErr } = await anonClient.auth.verifyOtp({
    type: "magiclink",
    token_hash: hashed,
  });
  if (vErr || !sess?.session) return json({ error: "session_failed" }, 500);

  const s = sess.session;
  return json({
    access_token: s.access_token,
    refresh_token: s.refresh_token,
    expires_in: s.expires_in ?? 3600,
    token_type: "bearer",
    user: {
      id: userId,
      email,
      telegram_id: telegramId,
      first: tgUser.first_name ?? "",
      last: tgUser.last_name ?? "",
      username: tgUser.username ?? "",
      avatar: tgUser.photo_url ?? "",
    },
  });
});
