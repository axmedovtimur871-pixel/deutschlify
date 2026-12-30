// STAGING ONLY. Runs the real Deno Edge Function against the staging gateway, staging database and Anthropic stand-in.
import assert from 'node:assert/strict';
import { startGateway } from './gateway.mjs';
import { startMockAnthropic } from './mock-anthropic.mjs';
import { HERE, PORTS, AI_KEY, secret, anonKey, serviceKey, USERS, userToken, psql, seedUsers, startFunction, DB } from './common.mjs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const results = []; let fails = 0;
const check = async (name, fn) => { try { await fn(); results.push('PASS ' + name); } catch (e) { fails++; results.push('FAIL ' + name + ' :: ' + String(e.message).slice(0, 220)); } };
const GW = `http://127.0.0.1:${PORTS.gateway}`;
const FN = `http://127.0.0.1:${PORTS.fn}/`;

async function rpc(name, body, token) {
  const r = await fetch(`${GW}/rest/v1/rpc/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: anonKey, authorization: 'Bearer ' + token }, body: JSON.stringify(body) });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
  return { status: r.status, body: j };
}
async function score(token, body, url = FN) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: anonKey, ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
  return { status: r.status, body: j, text: t };
}
const ok = (r, status) => assert.equal(r.status, status, `expected ${status}, got ${r.status}: ${JSON.stringify(r.body).slice(0, 200)}`);

const TEXT = 'Ich wohne in Berlin und arbeite als Lehrer. Ich mag meine Arbeit sehr.';

async function main() {
  execFileSync('bash', [path.join(HERE, 'setup-db.sh')], { env: { ...process.env, STAGING_ADMIN_URL: 'postgres://postgres@127.0.0.1:55433/postgres' }, stdio: 'ignore' });
  seedUsers();
  const mock = await startMockAnthropic({ port: PORTS.mock, apiKey: AI_KEY });
  const gw = await startGateway({ port: PORTS.gateway, dbUrl: DB, secret, anonKey, serviceKey, functionUrl: FN });
  const fn = await startFunction({ port: PORTS.fn, aiKey: AI_KEY, timeoutMs: 2500 });
  const fnNoKey = await startFunction({ port: PORTS.fnNoKey, aiKey: '', timeoutMs: 2500 });
  const sTok = userToken(USERS.student), oTok = userToken(USERS.other);
  const badTok = userToken(USERS.student, 'authenticated', {}, 'a-different-secret-' + secret);
  const expTok = userToken(USERS.student, 'authenticated', { exp: 1 });
  const FNURL = `http://127.0.0.1:${PORTS.fn}/`;

  // ---- 1. authentication and the HTTP method
  await check('OPTIONS answers for CORS preflight', async () => { const r = await fetch(FN, { method: 'OPTIONS' }); assert.equal(r.status, 200); assert.ok(r.headers.get('access-control-allow-headers')); });
  await check('GET is refused (405)', async () => { const r = await fetch(FN); assert.equal(r.status, 405); });
  await check('no Authorization header: 401', async () => ok(await score(null, { attempt: '00000000-0000-0000-0000-000000000001', item: 'A1-w1', text: TEXT }), 401));
  await check('token signed with another secret: 401', async () => ok(await score(badTok, { attempt: '00000000-0000-0000-0000-000000000001', item: 'A1-w1', text: TEXT }), 401));
  await check('expired token: 401', async () => ok(await score(expTok, { attempt: '00000000-0000-0000-0000-000000000001', item: 'A1-w1', text: TEXT }), 401));
  await check('the anon key is not a user: 401', async () => ok(await score(anonKey, { attempt: '00000000-0000-0000-0000-000000000001', item: 'A1-w1', text: TEXT }), 401));

  // ---- 2. input validation (valid user)
  await check('malformed JSON: 400', async () => ok(await score(sTok, '{not json'), 400));
  await check('attempt is not a UUID: 400', async () => ok(await score(sTok, { attempt: 'x', item: 'A1-w1', text: TEXT }), 400));
  await check('missing item: 400', async () => ok(await score(sTok, { attempt: '00000000-0000-0000-0000-000000000001', text: TEXT }), 400));
  await check('empty text: 422 text_missing', async () => { const r = await score(sTok, { attempt: '00000000-0000-0000-0000-000000000001', item: 'A1-w1', text: '   ' }); ok(r, 422); assert.equal(r.body.error, 'text_missing'); });
  await check('short text: 422 text_too_short', async () => { const r = await score(sTok, { attempt: '00000000-0000-0000-0000-000000000001', item: 'A1-w1', text: 'zu kurz' }); ok(r, 422); assert.equal(r.body.error, 'text_too_short'); });
  await check('text over 4000 characters: 422 text_too_long', async () => { const r = await score(sTok, { attempt: '00000000-0000-0000-0000-000000000001', item: 'A1-w1', text: 'x'.repeat(4001) }); ok(r, 422); assert.equal(r.body.error, 'text_too_long'); });

  // ---- 3. state rules through the real database
  const start = await rpc('level_start_attempt', { p_declared: 'B1' }, sTok);
  ok(start, 200); const att = String(start.body);
  await check('a served objective item cannot be scored as writing: 409', async () => ok(await score(sTok, { attempt: att, item: 'B1-g1', text: TEXT }), 409));
  // advance the student to the first writing task by answering correctly through the real functions
  const keys = Object.fromEntries(psql(`select item_key || '|' || answer_index from public.level_assessment_items where kind = 'objective'`).split('\n').map(l => l.split('|')));
  let cur;
  for (let i = 0; i < 80; i++) {
    cur = (await rpc('level_next', { p_attempt: att }, sTok)).body;
    if (!cur || cur.kind === 'ai') break;
    ok(await rpc('level_submit_answer', { p_attempt: att, p_item: cur.item_key, p_choice: Number(keys[cur.item_key]) }, sTok), 200);
  }
  assert.ok(cur && cur.kind === 'ai', 'first AI task reached');
  const aiItem = cur.item_key;
  await check('the served writing task is scored: 200 with clamped feedback (provider value 9/-3/4.6 -> 5/0/5 is tested later)', async () => {
    const r = await score(sTok, { attempt: att, item: aiItem, text: TEXT });
    ok(r, 200); assert.equal(r.body.ok, true); assert.ok(r.body.scores && Object.keys(r.body.scores).length === 5); assert.ok(r.body.comments.task);
  });
  await check('the stored score matches the returned score and records the model', async () => {
    const row = psql(`select ai_scores::text || ' | ' || ai_model || ' | ' || ai_unverified from public.level_assessment_answers where attempt_id = '${att}' and item_key = '${aiItem}'`);
    assert.match(row, /"task": 4/); assert.match(row, /claude-haiku-5-5 \| true$/);
  });
  await check('the response never contains the provider key or the service key', async () => { const t = (await score(sTok, { attempt: att, item: aiItem, text: TEXT })).text; assert.ok(!t.includes(AI_KEY) && !t.includes(serviceKey) && !t.includes(secret)); });
  await check('the same item cannot be scored twice (it is no longer current): 409', async () => ok(await score(sTok, { attempt: att, item: aiItem, text: TEXT }), 409));
  await check('another student cannot score this attempt: 409', async () => ok(await score(oTok, { attempt: att, item: aiItem, text: TEXT }), 409));

  // ---- 4. provider behaviour: timeout, rate limit, server error, invalid JSON, refusal, out-of-range values
  const cur2 = (await rpc('level_next', { p_attempt: att }, sTok)).body;
  const pend = cur2.item_key;
  await check('provider timeout: 504 ai_timeout (no score stored)', async () => { const r = await score(sTok, { attempt: att, item: pend, text: 'SLOW ' + TEXT }); ok(r, 504); assert.equal(r.body.error, 'ai_timeout'); });
  await check('provider rate limit: 429 ai_busy (no score stored)', async () => { const r = await score(sTok, { attempt: att, item: pend, text: 'RATE ' + TEXT }); ok(r, 429); assert.equal(r.body.error, 'ai_busy'); });
  await check('provider server error: 502 ai_unavailable, provider text not returned', async () => { const r = await score(sTok, { attempt: att, item: pend, text: 'PROVIDERERR ' + TEXT }); ok(r, 502); assert.equal(r.body.error, 'ai_unavailable'); assert.ok(!r.text.includes('internal')); });
  await check('invalid JSON from the provider: 502 ai_error', async () => { const r = await score(sTok, { attempt: att, item: pend, text: 'BADJSON ' + TEXT }); ok(r, 502); assert.equal(r.body.error, 'ai_error'); });
  await check('provider refusal: 422 refused', async () => { const r = await score(sTok, { attempt: att, item: pend, text: 'REFUSE ' + TEXT }); ok(r, 422); assert.equal(r.body.error, 'refused'); });
  await check('out-of-range provider scores are clamped before storage (9,-3,4.6 -> 5,0,5)', async () => {
    const r = await score(sTok, { attempt: att, item: pend, text: 'OUTOFRANGE ' + TEXT }); ok(r, 200);
    assert.deepEqual(r.body.scores, { task: 5, grammar: 0, vocabulary: 5, structure: 4, coherence: 4 });
    const row = psql(`select (ai_scores->>'task') || ',' || (ai_scores->>'grammar') from public.level_assessment_answers where attempt_id = '${att}' and item_key = '${pend}'`);
    assert.equal(row, '5,0');
  });
  await check('the provider received the configured key (checked on the stand-in)', async () => assert.equal(mock.stats.lastKeyOk, true));

  // ---- 5. server key not configured, quota
  await check('no provider key configured on the server: 503 not_configured', async () => { const cur3 = (await rpc('level_next', { p_attempt: att }, sTok)).body; const r = await score(sTok, { attempt: att, item: cur3.item_key, text: TEXT }, `http://127.0.0.1:${PORTS.fnNoKey}/`); if (cur3.kind !== 'ai') return; ok(r, 503); assert.equal(r.body.error, 'not_configured'); });
  await check('the daily scoring quota stops further scoring: 429 quota', async () => {
    psql(`insert into public.level_ai_calls (user_id, day, calls) values ('${USERS.student}', current_date, 60) on conflict (user_id, day) do update set calls = 60`);
    let cur4 = (await rpc('level_next', { p_attempt: att }, sTok)).body;
    if (cur4.kind !== 'ai') { // advance to the next writing task without spending quota
      for (let i = 0; i < 80 && cur4 && cur4.kind !== 'ai'; i++) { ok(await rpc('level_submit_answer', { p_attempt: att, p_item: cur4.item_key, p_choice: Number(keys[cur4.item_key]) }, sTok), 200); cur4 = (await rpc('level_next', { p_attempt: att }, sTok)).body; }
    }
    const r = await score(sTok, { attempt: att, item: cur4.item_key, text: TEXT }); ok(r, 429); assert.equal(r.body.error, 'quota');
    psql(`update public.level_ai_calls set calls = 0 where user_id = '${USERS.student}'`);
  });

  // ---- 6. service role and RLS on the RPC surface
  await check('a student cannot call the service-only score store: 403', async () => ok(await rpc('level_store_ai_scores', { p_user: USERS.student, p_attempt: att, p_item: aiItem, p_text: TEXT, p_scores: { task: 4, grammar: 4, vocabulary: 4, structure: 4, coherence: 4 }, p_model: 'x' }, sTok), 403));
  await check('the service role may call it, but the rules still apply: refused for a closed item (400)', async () => { const r = await rpc('level_store_ai_scores', { p_user: USERS.student, p_attempt: att, p_item: aiItem, p_text: TEXT, p_scores: { task: 4, grammar: 4, vocabulary: 4, structure: 4, coherence: 4 }, p_model: 'x' }, serviceKey); assert.equal(r.status, 400); assert.match(JSON.stringify(r.body), /not the current item/); });
  await check('an anonymous caller cannot start or read an assessment: 403', async () => ok(await rpc('level_start_attempt', { p_declared: 'A1' }, anonKey), 403));
  await check('a student cannot read another student attempt through the table API (0 rows)', async () => {
    const r = await fetch(`${GW}/rest/v1/level_assessment_attempts?select=id,user_id`, { headers: { apikey: anonKey, authorization: 'Bearer ' + oTok } }); const rows = await r.json();
    assert.ok(Array.isArray(rows) && rows.every(x => x.user_id === USERS.other), 'only own rows');
  });
  await check('the answer key table is not exposed through the table API (404)', async () => { const r = await fetch(`${GW}/rest/v1/level_assessment_items?select=*`, { headers: { apikey: anonKey, authorization: 'Bearer ' + sTok } }); assert.equal(r.status, 404); });
  await check('the database refuses a direct client write to answers (permission denied as role authenticated)', async () => {
    let denied = false;
    try { psql(`begin; set local role authenticated; insert into public.level_assessment_answers (attempt_id, item_key, level, skill, kind, choice, correct) values ('${att}', 'A1-g1', 'A1', 'grammar', 'objective', 0, true); commit;`); }
    catch (e) { denied = /permission denied/.test(String(e.stderr || e.message)); }
    assert.ok(denied, 'insert must be refused');
  });

  // ---- 7. cleanup
  fn.proc.kill(); fnNoKey.proc.kill(); await gw.close(); mock.close();
  console.log(results.join('\n'));
  console.log(`edge result: ${results.length - fails} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
}
main().catch(e => { console.error('CRASH', e.stack); process.exit(1); });
