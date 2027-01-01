// DEUTSCH KOMPASS · one-off bot administration, so the bot token never has to leave Supabase.
// POST { key, action }. Disabled while SETUP_KEY_SHA256 is empty: put the SHA-256 (hex) of a random 32-byte key
// here when deploying, and deploy it empty again afterwards. Never commit a filled value.
//
//   status       read-only: bot name, webhook, menu button, commands, descriptions
//   texts        commands, description and short description ("bio")
//   photo        { jpeg_base64 } profile photo
//   webhook      connect tg-bot. Refuses to replace a webhook pointing elsewhere unless { force:true }
//   menu_button  { url } Mini App address behind the bot's menu button

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SETUP_KEY_SHA256 = "";

const COMMANDS = [
  ["start", "🚀 Boshlash va menyu"], ["kurslar", "📚 Kurslar"], ["wortschatz", "🧠 Wortschatz"],
  ["imtihonlar", "🎯 Imtihonlar"], ["progress", "📊 Progress"], ["profil", "👤 Profil"],
].map(([command, description]) => ({ command, description }));
const DESCRIPTION =
  "🧭 Deutsch Kompass — nemis tilini tartibli o‘rganish uchun yo‘l ko‘rsatkichingiz.\n\n" +
  "📚 Darajalar bo‘yicha darslar\n🧠 Wortschatz va aqlli takrorlash\n🎯 Mock test natijalari\n📊 Kunlik progress\n\n" +
  "deutschkompass.uz hisobingizni ulang va bitta progress bilan davom eting.\n\nBoshlash uchun START tugmasini bosing 👇";
const SHORT = "🧭 Nemis tilini o‘rganing: darslar, Wortschatz, imtihonlar va progress. deutschkompass.uz";

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (!SETUP_KEY_SHA256 || req.method !== "POST") return json({ error: "disabled" }, 404);
  const body = await req.json().catch(() => null);
  if (hex(await crypto.subtle.digest("SHA-256", enc.encode(String(body?.key ?? "")))) !== SETUP_KEY_SHA256) return json({ error: "forbidden" }, 403);
  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const hook = Deno.env.get("SUPABASE_URL") + "/functions/v1/tg-bot";
  if (!token) return json({ error: "not_configured" }, 503);

  const call = async (method: string, payload: Record<string, unknown> | FormData = {}) => {
    const form = payload instanceof FormData;
    try {
      const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
        method: "POST", body: form ? payload : JSON.stringify(payload), headers: form ? {} : { "Content-Type": "application/json" },
      });
      const d = await r.json();
      return d.ok ? d.result : { error: d.description };
    } catch { return { error: "network" }; } // the raw error would contain the token
  };

  switch (body.action) {
    case "status": {
      const names = ["getMe", "getWebhookInfo", "getChatMenuButton", "getMyCommands", "getMyDescription", "getMyShortDescription"];
      return json(Object.fromEntries(await Promise.all(names.map(async (n) => [n, await call(n)]))));
    }
    case "texts":
      return json({
        commands: await call("setMyCommands", { commands: COMMANDS }),
        description: await call("setMyDescription", { description: DESCRIPTION }),
        short: await call("setMyShortDescription", { short_description: SHORT }),
      });
    case "photo": {
      const bytes = Uint8Array.from(atob(String(body.jpeg_base64 ?? "")), (c) => c.charCodeAt(0));
      const f = new FormData();
      f.set("photo", JSON.stringify({ type: "static", photo: "attach://file" }));
      f.set("file", new Blob([bytes], { type: "image/jpeg" }), "bot.jpg");
      return json({ photo: await call("setMyProfilePhoto", f) });
    }
    case "webhook": {
      const now = await call("getWebhookInfo");
      if (now.error) return json(now, 502);
      if (now.url && now.url !== hook && body.force !== true) return json({ error: "other_webhook", url: now.url }, 409);
      const key = await crypto.subtle.importKey("raw", enc.encode(token), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      const secret = hex(await crypto.subtle.sign("HMAC", key, enc.encode("dk-webhook-v1")));
      return json({ webhook: await call("setWebhook", { url: hook, secret_token: secret, allowed_updates: ["message", "callback_query"] }) });
    }
    case "menu_button": {
      if (!/^https:\/\//.test(String(body.url))) return json({ error: "bad_url" }, 400);
      return json({ menu: await call("setChatMenuButton", { menu_button: { type: "web_app", text: "Ilova", web_app: { url: body.url } } }) });
    }
    default: return json({ error: "unknown_action" }, 400);
  }
});
