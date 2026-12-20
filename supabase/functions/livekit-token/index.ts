// DEUTSCH KOMPASS · LiveKit room access token (Supabase Edge Function)
//
// POST /functions/v1/livekit-token  { session_id: uuid }
//   -> { token, url, room, role, identity }
//
// Issues a short-lived LiveKit access token for one live lesson.
// - The caller must be signed in (Supabase Auth JWT is checked by the gateway and again with getUser).
// - Access is decided by the database, through the caller's own session: the lesson must be visible
//   to the caller (RLS) and must be status 'live'. Teachers of the group (or admins) join as host.
// - Active group members join as participants and get their attendance row recorded.
// - LiveKit secrets live only in function secrets: LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET.
//   Without them the function answers 503 and never pretends that video is available.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const enc = (s: string) => b64url(new TextEncoder().encode(s));

async function signToken(apiKey: string, apiSecret: string, identity: string, name: string, grant: Record<string, unknown>, ttlSeconds: number) {
  const now = Math.floor(Date.now() / 1000);
  const header = enc(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = enc(JSON.stringify({
    iss: apiKey, sub: identity, name, nbf: now, exp: now + ttlSeconds, video: grant,
  }));
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(apiSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${header}.${payload}`)));
  return `${header}.${payload}.${b64url(sig)}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const url = Deno.env.get("LIVEKIT_URL");
  const apiKey = Deno.env.get("LIVEKIT_API_KEY");
  const apiSecret = Deno.env.get("LIVEKIT_API_SECRET");
  if (!url || !apiKey || !apiSecret) {
    return json({ error: "livekit_not_configured", message: "LiveKit secrets are not set on this function." }, 503);
  }

  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return json({ error: "signin" }, 401);

  let body: { session_id?: string };
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const sessionId = String(body.session_id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) return json({ error: "bad_session_id" }, 400);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const db = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: auth } } });

  const { data: userData, error: userErr } = await db.auth.getUser();
  if (userErr || !userData?.user) return json({ error: "signin" }, 401);
  const uid = userData.user.id;

  // RLS: returns the row only if the caller may see this group's lessons.
  const { data: session, error: sErr } = await db
    .from("live_sessions")
    .select("id, group_id, status, livekit_room, title")
    .eq("id", sessionId)
    .maybeSingle();
  if (sErr) return json({ error: "db" }, 500);
  if (!session) return json({ error: "not_found" }, 404);
  if (session.status !== "live") return json({ error: "not_live", status: session.status }, 409);

  const { data: isHost, error: hErr } = await db.rpc("can_manage_group", { gid: session.group_id });
  if (hErr) return json({ error: "db" }, 500);

  const { data: profile } = await db.from("profiles").select("full_name, email").eq("id", uid).maybeSingle();
  const name = (profile?.full_name || profile?.email || "Foydalanuvchi").slice(0, 80);
  const room = session.livekit_room || `dk-${session.id}`;

  if (!isHost) {
    // Students: must be an active member (RLS-checked insert below would fail otherwise).
    const { data: member } = await db
      .from("group_members").select("user_id")
      .eq("group_id", session.group_id).eq("user_id", uid).eq("status", "active").maybeSingle();
    if (!member) return json({ error: "forbidden" }, 403);
    await db.from("attendance").upsert(
      { session_id: session.id, user_id: uid, joined_at: new Date().toISOString(), left_at: null },
      { onConflict: "session_id,user_id" },
    );
  }

  const grant = {
    room,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
    roomAdmin: !!isHost,
  };
  const token = await signToken(apiKey, apiSecret, uid, name, grant, 60 * 60);
  return json({ token, url, room, role: isHost ? "teacher" : "student", identity: uid });
});
