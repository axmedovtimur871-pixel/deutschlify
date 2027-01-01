// DEUTSCH KOMPASS · Telegram Mini App auth bridge (Supabase Edge Function)
// Deployed with verify_jwt=false: this IS the sign-in endpoint. It authenticates the caller itself by verifying
// the signature of Telegram's initData on the server; the bot token never reaches the browser.
//
// POST { initData }              -> session of this Telegram user's account (created on first use)
// POST { initData, link_token }  -> link the website account that owns link_token, then return its session
// POST { initData, unlink:true } -> release the linked website account, return the Telegram-only session
//
// Secrets: TELEGRAM_BOT_TOKEN. SUPABASE_URL / _ANON_KEY / _SERVICE_ROLE_KEY are injected by the runtime.
// Optional: TG_AUTH_MAX_AGE_SECONDS (default 86400), TG_EMAIL_DOMAIN (default telegram.deutschkompass.uz).
// The logic and the reasons behind it live in core.mjs (tested by core.test.mjs).

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { linkUser, resolveUser, telegramEmail, unlinkUser, verifyInitData } from "./core.mjs";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const MAX_AGE = Number(Deno.env.get("TG_AUTH_MAX_AGE_SECONDS") ?? "86400");
const DOMAIN = Deno.env.get("TG_EMAIL_DOMAIN") ?? "telegram.deutschkompass.uz";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!botToken || !url || !anon || !service) return json({ error: "not_configured" }, 503);

  let body: { initData?: unknown; link_token?: unknown; unlink?: unknown };
  try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
  if (!body || typeof body.initData !== "string" || !body.initData) return json({ error: "missing_init_data" }, 400);

  const v = await verifyInitData(body.initData, botToken, MAX_AGE);
  if (!v.ok || !v.params) return json({ error: "invalid_init_data", reason: v.reason }, 401);
  let tgUser = null;
  try { tgUser = JSON.parse(v.params.get("user") ?? "null"); } catch { /* handled below */ }
  if (!tgUser || typeof tgUser.id !== "number") return json({ error: "no_user" }, 400);

  const opts = { auth: { persistSession: false, autoRefreshToken: false } };
  const admin = createClient(url, service, opts);

  let res;
  if (typeof body.link_token === "string" && body.link_token) {
    res = await linkUser(admin, tgUser.id, body.link_token, DOMAIN);
  } else {
    if (body.unlink === true) {
      const un = await unlinkUser(admin, tgUser.id, DOMAIN);
      if (un.error) return json({ error: un.error }, un.status);
    }
    res = await resolveUser(admin, tgUser, await telegramEmail(tgUser.id, botToken, DOMAIN));
  }
  if (res.error) return json({ error: res.error }, res.status);

  // A real Supabase session for the resolved account. Always that account's own address.
  const { data: link, error: linkErr } = await admin.auth.admin.generateLink({ type: "magiclink", email: res.user.email });
  const hashed = link?.properties?.hashed_token;
  if (linkErr || !hashed) return json({ error: "link_failed" }, 500);
  const { data: sess, error: vErr } = await createClient(url, anon, opts).auth.verifyOtp({ type: "magiclink", token_hash: hashed });
  if (vErr || !sess?.session) return json({ error: "session_failed" }, 500);

  const s = sess.session;
  return json({
    access_token: s.access_token,
    refresh_token: s.refresh_token,
    expires_in: s.expires_in ?? 3600,
    token_type: "bearer",
    user: { id: res.user.id, email: res.user.email, telegram_id: tgUser.id },
    linked: !res.user.email.endsWith("@" + DOMAIN),
  });
});
