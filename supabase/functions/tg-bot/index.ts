// DEUTSCH KOMPASS · Telegram bot webhook (Supabase Edge Function)
//
// Handles /start and the reply-keyboard menu. Netlify is static and cannot run a bot backend, so the webhook
// lives here (Deno can reach api.telegram.org). Deploy with verify_jwt=false (Telegram sends no Supabase JWT);
// every request is instead authenticated by a shared secret header that Telegram echoes back.
//
// POST (Telegram update)   header X-Telegram-Bot-Api-Secret-Token: <TELEGRAM_WEBHOOK_SECRET>
//
// Env / secrets on the function:
//   TELEGRAM_BOT_TOKEN        the bot token (already set for tg-auth; reused)
//   TELEGRAM_WEBHOOK_SECRET   a random string; the same value is passed to setWebhook(secret_token=...)
//   SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY   (auto-injected) — read the user's OWN profile/progress by telegram_id
//   TG_MINI_APP_URL           optional, default https://deutschkompass.uz/tg
//   TG_PREMIUM_EMOJI_MAP      optional JSON {"🧭":"<custom_emoji_id>", ...}; when set those emoji are sent as
//                             Telegram custom_emoji entities. Unset = normal emoji (always safe). custom_emoji ids
//                             must belong to a sticker set the bot owns, else the API rejects them. Never used in
//                             setMyDescription / bio (Telegram does not support custom emoji there).
//
// Pure routing/rendering lives in ./lib.mjs (unit-tested in reply.test.js). Nothing here touches the website or
// existing functions. DRAFT: deploy + setWebhook are production steps, done with approval.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { makeRenderers, route, quickStats, buildEntities } from "./lib.mjs";

const APP_URL = Deno.env.get("TG_MINI_APP_URL") ?? "https://deutschkompass.uz/tg";
const R = makeRenderers(APP_URL);

async function tgCall(token: string, method: string, payload: Record<string, unknown>) {
  await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok", { status: 200 });

  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const secret = Deno.env.get("TELEGRAM_WEBHOOK_SECRET");
  if (!token || !secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return new Response("forbidden", { status: 401 });
  }

  let update: Record<string, unknown>;
  try { update = await req.json(); } catch { return new Response("ok", { status: 200 }); }

  const r = route(update);
  if (!r || !r.chatId) return new Response("ok", { status: 200 }); // ack so Telegram does not retry

  let emojiMap: Record<string, string> = {};
  try { emojiMap = JSON.parse(Deno.env.get("TG_PREMIUM_EMOJI_MAP") ?? "{}"); } catch { emojiMap = {}; }
  void buildEntities; // (used inside renderStart via lib)

  let action: { method: string; payload: Record<string, unknown> } | null = null;
  if (r.intent === "start") action = R.renderStart(r.firstName ?? "", emojiMap);
  else if (r.intent === "kurslar" || r.intent === "wortschatz" || r.intent === "imtihonlar") action = R.renderSection(r.intent);
  else if (r.intent === "open") action = { method: "sendMessage", payload: { text: "🚀 Yuqoridagi “Ilovani ochish” tugmasini bosing yoki /start — menyudan oching." } };
  else if (r.intent === "progress" || r.intent === "profil") {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data: prof } = await admin.from("profiles").select("id, full_name, level, goal").eq("telegram_id", r.fromId).maybeSingle();
    if (!prof) action = r.intent === "progress" ? R.renderProgress(null) : R.renderProfile(null);
    else if (r.intent === "profil") action = R.renderProfile({ name: prof.full_name || "—", level: prof.level || "A1", goal: prof.goal || "" });
    else {
      const { data: ud } = await admin.from("user_data").select("data").eq("user_id", prof.id).maybeSingle();
      action = R.renderProgress(quickStats(ud?.data || {}));
    }
  } else {
    action = { method: "sendMessage", payload: { text: "Menyudan tanlang yoki /start 👇", reply_markup: R.mainKeyboard() } };
  }

  if (action) await tgCall(token, action.method, { chat_id: r.chatId, ...action.payload });
  return new Response("ok", { status: 200 });
});
