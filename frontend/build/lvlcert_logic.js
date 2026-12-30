/* DEUTSCH KOMPASS · Level assessment: scoring logic (pure, no DOM, no network).
   This file is the single source of truth for how a result becomes a level, and for what an
   incomplete assessment means. Every threshold lives in LVL_CONFIG and is versioned.

   IMPORTANT: these are proposed, platform-internal thresholds. They are not an official examination
   standard and are not recognised by Goethe-Institut, telc or any authority. Change LVL_CONFIG only with a
   documented decision (see docs/certificates/THRESHOLDS.md). */

const LVL_VERSION = 'dk-level-v1';
const LVL_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1'];
const LVL_SKILLS = ['grammar', 'vocabulary', 'reading', 'listening', 'writing', 'speaking'];

const LVL_CONFIG = {
  version: LVL_VERSION,
  // Adaptive staircase
  startLevelFromUser: true,     // the self-declared level is only the starting point
  // Evidence: how many scored items per level are needed before a level can be certified
  minItemsAtLevel: 6,
  // Accuracy at the certified level (objective items) and minimum per skill
  minAccuracyAtLevel: 0.70,
  minAccuracyPerSkill: 0.60,
  // Evidence per skill: at least this many scored items for every required skill
  minItemsPerSkill: 2,
  // Writing and speaking are scored 0..5 per criterion by the AI endpoint; average needed
  minAiAverage: 3.0,
  // Lower levels must also be passed, with this accuracy, before a higher level counts
  minAccuracyBelow: 0.60,
  // Skills that must be assessed before any certificate. Missing or pending skill = incomplete.
  requiredSkills: ['grammar', 'vocabulary', 'reading', 'listening', 'writing', 'speaking'],
};

/* Item: { id, level, skill, kind: 'objective'|'ai', correct?: boolean, ai?: {task,grammar,vocabulary,structure,coherence} }
   pending items are items the student has not answered yet; skills with pending items are not complete. */

function lvlIndex(level) { return LVL_ORDER.indexOf(level); }

// Staircase: correct answer moves up one level, wrong moves down one. Bounded A1..C1.
function lvlNextLevel(current, correct) {
  const i = lvlIndex(current);
  if (i < 0) return null;
  const j = correct ? Math.min(i + 1, LVL_ORDER.length - 1) : Math.max(i - 1, 0);
  return LVL_ORDER[j];
}

// Item selection for the adaptive run: the level of the next item follows the staircase.
function lvlPickNext(state) {
  return lvlNextLevel(state.level, state.lastCorrect);
}

function lvlAiItemScore(ai) {
  const c = ai || {};
  const vals = ['task', 'grammar', 'vocabulary', 'structure', 'coherence'].map(k => Number(c[k]));
  if (vals.some(v => !Number.isFinite(v))) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length; // 0..5
}

/* Main scoring. Input: items with answers; cfg optional (defaults to LVL_CONFIG).
   Output:
   {
     version, status: 'incomplete' | 'completed',
     reasons: [string], missingSkills: [skill],
     skills: { skill: { items, correct, accuracy, aiAverage, evidence: bool } },
     levels: { A1: { items, correct, accuracy }, ... },
     estimatedLevel: 'A1'..'C1' | null,    // diagnostic only, never a certificate by itself
     certifiableLevel: 'A1'..'C1' | null,  // highest level that meets every rule below
   }
*/
function lvlScore(items, cfg) {
  const C = Object.assign({}, LVL_CONFIG, cfg || {});
  const reasons = [];
  const scored = (items || []).filter(it => it && it.answered !== false);
  const skills = {};
  for (const s of LVL_SKILLS) skills[s] = { items: 0, correct: 0, accuracy: null, aiAverage: null, pending: 0, evidence: false, _ai: [] };
  const levels = {};
  for (const L of LVL_ORDER) levels[L] = { items: 0, correct: 0, accuracy: null };

  for (const it of items || []) {
    const sk = skills[it.skill];
    if (!sk) { reasons.push(`unknown skill ${it.skill}`); continue; }
    if (it.answered === false) { sk.pending++; continue; }
    if (it.kind === 'ai') {
      const avg = lvlAiItemScore(it.ai);
      if (avg === null) { sk.pending++; continue; }
      sk._ai.push(avg); sk.items++;
    } else {
      sk.items++;
      if (it.correct) sk.correct++;
    }
    if (levels[it.level]) {
      levels[it.level].items++;
      if (it.kind !== 'ai' && it.correct) levels[it.level].correct++;
    }
  }
  for (const s of LVL_SKILLS) {
    const sk = skills[s];
    const objective = sk.items - sk._ai.length;
    sk.accuracy = objective > 0 ? sk.correct / objective : null;
    sk.aiAverage = sk._ai.length ? sk._ai.reduce((a, b) => a + b, 0) / sk._ai.length : null;
    sk.evidence = (sk.items >= C.minItemsPerSkill);
    delete sk._ai;
  }
  for (const L of LVL_ORDER) {
    const lv = levels[L];
    lv.accuracy = lv.items ? lv.correct / lv.items : null;
  }

  // Completeness: every required skill needs evidence and no pending items
  const missingSkills = C.requiredSkills.filter(s => !skills[s].evidence || skills[s].pending > 0);
  const status = missingSkills.length === 0 ? 'completed' : 'incomplete';
  if (missingSkills.length) reasons.push('missing or pending evidence: ' + missingSkills.join(', '));

  // Per-level, per-skill evidence. A level counts only if every required skill was assessed AT that level.
  const perLevelSkill = {};
  for (const L of LVL_ORDER) {
    perLevelSkill[L] = {};
    for (const s of LVL_SKILLS) perLevelSkill[L][s] = { items: 0, correct: 0, ai: [] };
  }
  for (const it of items || []) {
    if (it.answered === false) continue;
    const cell = perLevelSkill[it.level] && perLevelSkill[it.level][it.skill];
    if (!cell) continue;
    if (it.kind === 'ai') {
      const avg = lvlAiItemScore(it.ai);
      if (avg !== null) { cell.items++; cell.ai.push(avg); }
    } else {
      cell.items++;
      if (it.correct) cell.correct++;
    }
  }

  // Certifiable level: climb the levels in order; stop at the first level that fails any rule.
  let certifiable = null;
  if (status === 'completed') {
    for (const L of LVL_ORDER) {
      const lv = levels[L];
      const failures = [];
      if (lv.items < C.minItemsAtLevel) failures.push(`${L}: ${lv.items} items, need ${C.minItemsAtLevel}`);
      if (lv.accuracy === null || lv.accuracy < C.minAccuracyAtLevel) failures.push(`${L}: accuracy below ${C.minAccuracyAtLevel}`);
      for (const s of C.requiredSkills) {
        const cell = perLevelSkill[L][s];
        if (cell.items < 1) { failures.push(`${L}: no ${s} evidence`); continue; }
        if (cell.ai.length) {
          const avg = cell.ai.reduce((x, y) => x + y, 0) / cell.ai.length;
          if (avg < C.minAiAverage) failures.push(`${L}: ${s} average ${avg.toFixed(2)} below ${C.minAiAverage}`);
        }
        const objective = cell.items - cell.ai.length;
        if (objective > 0 && cell.correct / objective < C.minAccuracyPerSkill) failures.push(`${L}: ${s} accuracy below ${C.minAccuracyPerSkill}`);
      }
      if (failures.length) { reasons.push('stopped at ' + L + ': ' + failures.join('; ')); break; }
      certifiable = L;
    }
    if (certifiable === null) reasons.push('no level meets every certification rule');
  }

  // Diagnostic estimate: the level with the best sample so far (never used for certification)
  let estimated = null;
  for (const L of LVL_ORDER) if (levels[L].items > 0 && levels[L].accuracy >= 0.5) estimated = L;

  return { version: C.version, status, reasons, missingSkills, skills, levels, estimatedLevel: estimated, certifiableLevel: certifiable };
}

// Certificate eligibility for one requested level. A certificate is never issued from an estimate.
function lvlCanIssue(result, level) {
  if (!result || result.status !== 'completed') return { ok: false, reason: 'assessment incomplete' };
  if (!result.certifiableLevel) return { ok: false, reason: 'no level meets the rules' };
  if (lvlIndex(level) < 0) return { ok: false, reason: 'unknown level' };
  if (lvlIndex(level) > lvlIndex(result.certifiableLevel)) return { ok: false, reason: `certifiable level is ${result.certifiableLevel}` };
  return { ok: true, reason: 'eligible' };
}
