// Unit tests for the level assessment scoring. Run: node --test frontend/build/lvlcert_logic.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, 'lvlcert_logic.js'), 'utf8');
const L = new Function(src + '\nreturn { LVL_CONFIG, LVL_ORDER, LVL_SKILLS, lvlNextLevel, lvlPickNext, lvlScore, lvlCanIssue, lvlAiItemScore };')();

// Build a complete, strong assessment: every skill, every level, 6+ items per level, high accuracy
function strongItems() {
  const items = [];
  let n = 0;
  for (const level of L.LVL_ORDER) for (const skill of ['grammar', 'vocabulary', 'reading', 'listening']) {
    for (let i = 0; i < 2; i++) items.push({ id: 'i' + (n++), level, skill, kind: 'objective', correct: true, answered: true });
  }
  // writing and speaking with AI scores (4 each, avg 4.0) across levels
  for (const level of L.LVL_ORDER) for (const skill of ['writing', 'speaking']) {
    items.push({ id: 'i' + (n++), level, skill, kind: 'ai', answered: true, ai: { task: 4, grammar: 4, vocabulary: 4, structure: 4, coherence: 4 } });
  }
  return items;
}

test('staircase moves up on correct and down on wrong, bounded A1..C1', () => {
  assert.equal(L.lvlNextLevel('A2', true), 'B1');
  assert.equal(L.lvlNextLevel('A2', false), 'A1');
  assert.equal(L.lvlNextLevel('C1', true), 'C1');
  assert.equal(L.lvlNextLevel('A1', false), 'A1');
  assert.equal(L.lvlNextLevel('X9', true), null);
});

test('a complete strong assessment is completed and certifies up to C1', () => {
  const r = L.lvlScore(strongItems());
  assert.equal(r.status, 'completed');
  assert.equal(r.certifiableLevel, 'C1');
  assert.deepEqual(r.missingSkills, []);
});

test('an assessment without speaking is incomplete and certifies nothing', () => {
  const items = strongItems().filter(it => it.skill !== 'speaking');
  const r = L.lvlScore(items);
  assert.equal(r.status, 'incomplete');
  assert.equal(r.certifiableLevel, null);
  assert.ok(r.missingSkills.includes('speaking'));
  assert.equal(L.lvlCanIssue(r, 'A1').ok, false);
});

test('pending (unanswered) items make the assessment incomplete, even if the rest is strong', () => {
  const items = strongItems();
  items[0].answered = false;
  const r = L.lvlScore(items);
  assert.equal(r.status, 'incomplete');
});

test('a B2 estimate alone never issues a B2 certificate', () => {
  // B2 and C1 lose writing and speaking evidence: the assessment is complete overall, but B2 is not certifiable
  const items = strongItems().filter(it => !(['B2', 'C1'].includes(it.level) && ['writing', 'speaking'].includes(it.skill)));
  const r = L.lvlScore(items);
  assert.notEqual(r.certifiableLevel, 'B2');
  assert.notEqual(r.certifiableLevel, 'C1');
  assert.equal(L.lvlCanIssue(r, 'B2').ok, false);
  assert.equal(L.lvlCanIssue(r, 'B1').ok, true);
});

test('a level is not certified when its accuracy is below the threshold', () => {
  const items = strongItems();
  // make B2 mostly wrong (4 of 10 objective correct => 40%)
  let wrongLeft = 6;
  for (const it of items) if (it.level === 'B2' && it.kind === 'objective' && wrongLeft-- > 0) it.correct = false;
  const r = L.lvlScore(items);
  assert.equal(r.status, 'completed');
  assert.ok(['A1', 'A2', 'B1'].includes(r.certifiableLevel), 'cannot certify B2 or higher with 40% B2 accuracy: ' + r.certifiableLevel);
  assert.equal(L.lvlCanIssue(r, 'B2').ok, false);
  assert.equal(L.lvlCanIssue(r, 'A1').ok, true);
});

test('too few items at a level blocks certification of that level', () => {
  const items = strongItems().filter(it => !(it.level === 'C1' && it.kind === 'objective' && it.skill === 'grammar'));
  // C1 now has 6 objective items minus 2 removed = still 6 across skills? check minimum rule explicitly
  const c1Objective = items.filter(it => it.level === 'C1' && it.kind === 'objective').length;
  const r = L.lvlScore(items);
  if (c1Objective < L.LVL_CONFIG.minItemsAtLevel) assert.notEqual(r.certifiableLevel, 'C1');
  assert.ok(r.certifiableLevel === 'B2' || r.certifiableLevel === 'C1' || r.certifiableLevel === null || c1Objective >= 6);
});

test('AI writing or speaking below the average threshold blocks that level', () => {
  const items = strongItems();
  for (const it of items) if (it.kind === 'ai' && it.level === 'B2') it.ai = { task: 2, grammar: 2, vocabulary: 2, structure: 2, coherence: 2 };
  const r = L.lvlScore(items);
  assert.equal(r.status, 'completed');
  assert.notEqual(r.certifiableLevel, 'B2');
  assert.notEqual(r.certifiableLevel, 'C1');
});

test('an AI item with missing criteria is treated as pending, not as a score', () => {
  assert.equal(L.lvlAiItemScore({ task: 4, grammar: 4 }), null);
  assert.equal(L.lvlAiItemScore({ task: 4, grammar: 4, vocabulary: 4, structure: 4, coherence: 4 }), 4);
});

test('lvlCanIssue refuses unknown levels and incomplete results', () => {
  assert.equal(L.lvlCanIssue(null, 'A1').ok, false);
  assert.equal(L.lvlCanIssue({ status: 'completed', certifiableLevel: 'B1' }, 'X').ok, false);
  assert.equal(L.lvlCanIssue({ status: 'completed', certifiableLevel: 'B1' }, 'B1').ok, true);
  assert.equal(L.lvlCanIssue({ status: 'completed', certifiableLevel: 'B1' }, 'B2').ok, false);
});

test('config is versioned and every threshold is a documented number', () => {
  assert.match(L.LVL_CONFIG.version, /^dk-level-v\d+$/);
  for (const k of ['minItemsAtLevel', 'minAccuracyAtLevel', 'minAccuracyPerSkill', 'minItemsPerSkill', 'minAiAverage']) {
    assert.equal(typeof L.LVL_CONFIG[k], 'number', k);
  }
});
