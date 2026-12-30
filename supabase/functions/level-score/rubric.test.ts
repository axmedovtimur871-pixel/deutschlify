import { test } from "node:test";
import assert from "node:assert/strict";
import { checkText, parseScores, feedbackFrom, TEXT_MAX } from "./rubric.ts";

test("text: missing, short, long and valid boundaries", () => {
  assert.equal(checkText(undefined), "text_missing");
  assert.equal(checkText("   "), "text_missing");
  assert.equal(checkText("zu kurz"), "text_too_short");
  assert.equal(checkText("x".repeat(19)), "text_too_short");
  assert.equal(checkText("x".repeat(20)), null);
  assert.equal(checkText("x".repeat(TEXT_MAX)), null);
  assert.equal(checkText("x".repeat(TEXT_MAX + 1)), "text_too_long");
});

test("scores: every criterion required, rounded and clamped", () => {
  const ok = parseScores({ task: 4.4, grammar: 6, vocabulary: -2, structure: 3, coherence: 2.5 });
  assert.deepEqual(ok, { task: 4, grammar: 5, vocabulary: 0, structure: 3, coherence: 3 });
  assert.equal(parseScores({ task: 4, grammar: 4, vocabulary: 4, structure: 4 }), null);
  assert.equal(parseScores({ task: "4", grammar: 4, vocabulary: 4, structure: 4, coherence: 4 }), null);
  assert.equal(parseScores({ task: NaN, grammar: 4, vocabulary: 4, structure: 4, coherence: 4 }), null);
  assert.equal(parseScores(null), null);
});

test("feedback: corrections and comments are limited and empty corrections are dropped", () => {
  const s = parseScores({ task: 3, grammar: 3, vocabulary: 3, structure: 3, coherence: 3 })!;
  const fb = feedbackFrom({
    task_uz: "a".repeat(900),
    corrections: [{ wrong: "ich bin", right: "ich bin", why_uz: "x" }, { wrong: "", right: "y" }, ...Array.from({ length: 12 }, (_, i) => ({ wrong: "w" + i, right: "r", why_uz: "" }))],
  }, s);
  assert.equal(fb.comments.task.length, 400);
  assert.equal(fb.corrections.length, 8);
  assert.ok(fb.corrections.every((c) => c.wrong && c.right));
});
