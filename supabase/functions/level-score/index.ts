// DEUTSCH KOMPASS · Level assessment: server-side scoring of writing and speaking.
// POST /functions/v1/level-score  { attempt: uuid, item: string, text: string }
//   -> { ok: true, scores, comments, corrections, tip_uz, disclaimer }
//
// Trust model
// - The caller must be signed in (JWT). The user is read from the JWT, never from the body.
// - The server decides which task the learner is on (level_describe_ai_task): the browser cannot pick a task
//   or a level, and can only score the item that is currently served.
// - Scores are produced here and written with the service role (level_store_ai_scores). Clients have no
//   write path for scores. Stored texts are reviewed by an administrator before any certificate is issued.
// - The Claude API key lives only in the function secret ANTHROPIC_API_KEY.
// NOT DEPLOYED. Deployment needs explicit approval.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Anthropic from "npm:@anthropic-ai/sdk@^0.136.0";
import { createClient } from "npm:@supabase/supabase-js@2";
import { checkText, parseScores, feedbackFrom, CRITERIA } from "./rubric.ts";

const MODEL = Deno.env.get("AI_MODEL") ?? "claude-haiku-5-5";
const AI_TIMEOUT_MS = Number(Deno.env.get("AI_TIMEOUT_MS") ?? "25000");
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const SCORE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [...CRITERIA, "task_uz", "grammar_uz", "vocabulary_uz", "structure_uz", "coherence_uz", "corrections", "tip_uz"],
  properties: {
    task: { type: "integer" }, grammar: { type: "integer" }, vocabulary: { type: "integer" },
    structure: { type: "integer" }, coherence: { type: "integer" },
    task_uz: { type: "string" }, grammar_uz: { type: "string" }, vocabulary_uz: { type: "string" },
    structure_uz: { type: "string" }, coherence_uz: { type: "string" },
    corrections: { type: "array", items: { type: "object", additionalProperties: false, required: ["wrong", "right", "why_uz"],
      properties: { wrong: { type: "string" }, right: { type: "string" }, why_uz: { type: "string" } } } },
    tip_uz: { type: "string" },
  },
};

function prompt(level: string, skill: string, task: string): string {
  const kind = skill === "speaking"
    ? "The learner's text is a speech transcript from speech recognition. Do not judge pronunciation; judge only the German content."
    : "The learner wrote this text for an assessment writing task.";
  return [
    "You are a German assessment assistant inside DEUTSCH KOMPASS, a German-learning platform for Uzbek speakers.",
    `Level: CEFR ${level}. ${kind}`,
    `Task the learner was given: ${task}`,
    "Score each criterion from 0 to 5 (whole numbers): task, grammar, vocabulary, structure, coherence.",
    "Write each *_uz comment in simple Uzbek (Latin script), two sentences at most.",
    "corrections: quote each real mistake exactly as written, with the correct German. Empty array if there are none.",
    "tip_uz: one short, encouraging Uzbek tip.",
    "State that this is an estimate for practice, not an official examiner's result.",
  ].join("\n");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  const auth = req.headers.get("Authorization") ?? "";
  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!auth.startsWith("Bearer ")) return json({ error: "signin" }, 401);

  let body: any;
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const attempt = typeof body.attempt === "string" ? body.attempt : "";
  const item = typeof body.item === "string" ? body.item.slice(0, 64) : "";
  if (!/^[0-9a-f-]{36}$/i.test(attempt) || !item) return json({ error: "bad_request" }, 400);
  const problem = checkText(body.text);
  if (problem) return json({ error: problem }, 422);
  const text: string = body.text.trim();

  const user = createClient(url, anon, { global: { headers: { Authorization: auth } } });
  const { data: who, error: whoErr } = await user.auth.getUser();
  if (whoErr || !who?.user) return json({ error: "signin" }, 401);

  // What the learner is on right now, decided by the server (also enforces the daily AI quota).
  const { data: task, error: taskErr } = await user.rpc("level_describe_ai_task", { p_attempt: attempt, p_item: item });
  if (taskErr || !task) {
    const msg = String(taskErr?.message ?? "");
    if (/quota/i.test(msg)) return json({ error: "quota" }, 429);
    return json({ error: "not_current_item" }, 409);
  }

  if (!apiKey) return json({ error: "not_configured" }, 503);
  // Bounded wait and one retry. Provider error texts are logged server-side only, never returned to the browser.
  const client = new Anthropic({ apiKey, baseURL: Deno.env.get("ANTHROPIC_BASE_URL") ?? undefined, timeout: AI_TIMEOUT_MS, maxRetries: 1 });
  let response: any;
  try {
    response = await client.messages.create({
      model: MODEL,
      max_tokens: 2000,
      system: prompt(task.level, task.skill, task.task ?? ""),
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCORE_SCHEMA } },
      messages: [{ role: "user", content: text.slice(0, 4000) }],
    });
  } catch (err: any) {
    console.error("level-score provider error", err?.name, err?.status);
    const timedOut = err instanceof Anthropic.APIConnectionTimeoutError;
    if (timedOut) return json({ error: "ai_timeout" }, 504);
    if (err?.status === 429) return json({ error: "ai_busy" }, 429);
    return json({ error: "ai_unavailable" }, 502);
  }
  if (response.stop_reason === "refusal") return json({ error: "refused" }, 422);

  let raw: any = null;
  try { raw = JSON.parse(response.content.flatMap((b: any) => (b.type === "text" ? [b.text] : [])).join("")); } catch { raw = null; }
  const scores = parseScores(raw);
  if (!raw || !scores) return json({ error: "ai_error" }, 502);

  // Stored with the service role; the function re-checks owner, attempt state and that the item is still open.
  const service = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { error: storeErr } = await service.rpc("level_store_ai_scores", {
    p_user: who.user.id, p_attempt: attempt, p_item: item, p_text: text, p_scores: scores, p_model: MODEL,
  });
  if (storeErr) {
    // Server log only: the database reason is never returned to the browser.
    console.error("level-score store refused", storeErr.code ?? "", storeErr.message ?? "");
    return json({ error: "not_stored" }, 409);
  }

  return json({ ok: true, ...feedbackFrom(raw, scores) });
});
