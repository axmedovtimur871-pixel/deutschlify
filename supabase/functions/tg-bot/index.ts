// DEUTSCH KOMPASS · Telegram bot webhook (Supabase Edge Function), deployed with verify_jwt=false.
// Telegram sends no Supabase JWT; each request is authenticated by the secret header set in setWebhook.
//
// Secrets / env:
//   TELEGRAM_BOT_TOKEN     shared with tg-auth
//   TG_MINI_APP_URL        optional Mini App address
//   TG_PREMIUM_EMOJI_MAP   optional JSON {"🧭":"<custom_emoji_id>"}; needs a bot owner with Telegram Premium.
//                          If Telegram refuses such a message, it is sent again with normal emoji.
// The webhook secret is derived from the bot token (tg-setup derives the same one), so there is nothing to store.
// Texts, buttons and routing live in lib.mjs (tested by reply.test.js).

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { makeRenderers, premium, quickStats, route } from "./lib.mjs";

const R = makeRenderers(Deno.env.get("TG_MINI_APP_URL") ?? "https://deutsch-kompass-tg.vercel.app/");
const enc = new TextEncoder();

async function webhookSecret(token: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(token), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode("dk-webhook-v1"));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function tgCall(token: string, method: string, payload: Record<string, unknown>) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    if (r.ok) return true;
    const d = await r.json().catch(() => ({}));
    console.error("telegram", method, r.status, d.description); // never log the URL: it contains the token
  } catch { console.error("telegram", method, "network error"); }
  return false;
}

// The user's own account. app_metadata is the proof of the link; see tg-auth/core.mjs.
async function account(telegramId: number) {
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: prof, error } = await admin.from("profiles").select("id, full_name, level, goal").eq("telegram_id", telegramId).maybeSingle();
  if (error) throw new Error("profiles");
  if (!prof) return null;
  const { data, error: uErr } = await admin.auth.admin.getUserById(prof.id);
  if (uErr) throw new Error("user");
  if (Number(data.user?.app_metadata?.telegram_id) !== telegramId) return null;
  return { admin, prof, linked: data.user?.user_metadata?.provider !== "telegram" };
}

async function render(r: { intent: string; fromId: number; firstName: string }) {
  if (r.intent === "start") return R.renderStart(r.firstName);
  if (r.intent === "unknown") return R.renderUnknown();
  if (r.intent !== "progress" && r.intent !== "profil") return R.renderSection(r.intent);
  try {
    const a = await account(r.fromId);
    if (r.intent === "profil") {
      return R.renderProfile(a && { name: a.prof.full_name || "—", level: a.prof.level || "A1", goal: a.prof.goal || "", linked: a.linked });
    }
    if (!a) return R.renderProgress(null);
    const { data, error } = await a.admin.from("user_data").select("data").eq("user_id", a.prof.id).maybeSingle();
    if (error) throw new Error("user_data");
    return R.renderProgress(quickStats(data?.data ?? {}));
  } catch (e) {
    console.error("render", r.intent, (e as Error).message);
    return R.renderError();
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
  if (!token || req.headers.get("x-telegram-bot-api-secret-token") !== await webhookSecret(token)) {
    return new Response("forbidden", { status: 401 });
  }
  let update;
  try { update = await req.json(); } catch { return new Response("ok"); }
  const r = route(update);
  if (!r) return new Response("ok"); // acknowledge, so Telegram does not retry

  if (r.callbackId) await tgCall(token, "answerCallbackQuery", { callback_query_id: r.callbackId });
  const { method, payload } = await render(r);
  let map = {};
  try { map = JSON.parse(Deno.env.get("TG_PREMIUM_EMOJI_MAP") ?? "{}"); } catch { console.error("TG_PREMIUM_EMOJI_MAP is not JSON"); }
  const text = premium(payload.text, map);
  const sent = await tgCall(token, method, { chat_id: r.chatId, ...payload, text });
  if (!sent && text !== payload.text) await tgCall(token, method, { chat_id: r.chatId, ...payload });
  return new Response("ok");
});
