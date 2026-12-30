// Pure rules for the server-side writing and speaking scoring (no network, no Deno APIs).
// Used by index.ts and tested with: node --experimental-strip-types --test rubric.test.ts

export const CRITERIA = ["task", "grammar", "vocabulary", "structure", "coherence"] as const;
export type Criterion = (typeof CRITERIA)[number];
export type Scores = Record<Criterion, number>;

export const TEXT_MIN = 20;
export const TEXT_MAX = 4000;

// Returns the text problem, or null when the text may be scored.
export function checkText(text: unknown): "text_missing" | "text_too_short" | "text_too_long" | null {
  if (typeof text !== "string") return "text_missing";
  const t = text.trim();
  if (t.length === 0) return "text_missing";
  if (t.length < TEXT_MIN) return "text_too_short";
  if (t.length > TEXT_MAX) return "text_too_long";
  return null;
}

// Model output must contain every criterion as a finite number. Values are rounded and clamped to 0..5.
// Anything else is rejected (no partial scores).
export function parseScores(raw: unknown): Scores | null {
  if (!raw || typeof raw !== "object") return null;
  const out = {} as Scores;
  for (const k of CRITERIA) {
    const v = (raw as Record<string, unknown>)[k];
    if (typeof v !== "number" || !Number.isFinite(v)) return null;
    out[k] = Math.min(5, Math.max(0, Math.round(v)));
  }
  return out;
}

export function clip(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

// Feedback shown to the learner. Scores are the stored values; comments and corrections are length-limited.
export function feedbackFrom(raw: Record<string, unknown>, scores: Scores) {
  const corrections = (Array.isArray(raw.corrections) ? raw.corrections : [])
    .map((c: any) => ({ wrong: clip(c?.wrong, 200), right: clip(c?.right, 200), why_uz: clip(c?.why_uz, 300) }))
    .filter((c) => c.wrong && c.right)
    .slice(0, 8);
  return {
    scores,
    comments: {
      task: clip(raw.task_uz, 400), grammar: clip(raw.grammar_uz, 400), vocabulary: clip(raw.vocabulary_uz, 400),
      structure: clip(raw.structure_uz, 400), coherence: clip(raw.coherence_uz, 400),
    },
    corrections,
    tip_uz: clip(raw.tip_uz, 300),
    disclaimer: "Amaliy fikr: bu taxminiy baho, rasmiy telc baho emas. / Practice feedback: an estimate, not an official exam result.",
  };
}
