// STAGING ONLY. End to end in a real browser: the built app, the staging gateway, the Deno Edge Function, the staging
// database and the Anthropic stand-in. Synthetic accounts only. Nothing here touches production.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { startGateway } from './gateway.mjs';
import { startMockAnthropic } from './mock-anthropic.mjs';
import { HERE, ROOT, PORTS, AI_KEY, secret, anonKey, serviceKey, USERS, userToken, psql, seedUsers, startFunction, DB } from './common.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const APP = 'http://127.0.0.1:8123/index.html';
const results = []; let fails = 0;
const check = (name, cond, detail = '') => { const line = cond ? 'PASS ' + name : 'FAIL ' + name + (detail ? ' :: ' + String(detail).slice(0, 240) : ''); if (!cond) fails++; results.push(line); console.log(line); };
const appSbKey = (fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8').match(/SB_KEY='(sb_publishable_[^']+)'/) || [])[1];
if (!appSbKey) throw new Error('publishable key not found in the build');

// Forward every request to the staging gateway. The app's publishable key is replaced by the staging anon key, because the
// staging gateway accepts only its own signed keys. The app itself is unchanged.
const sentToFunction = [];
async function forward(route) {
  const req = route.request();
  const u = new URL(req.url());
  if (u.pathname.startsWith('/functions/v1/')) { try { sentToFunction.push(Object.keys(JSON.parse(req.postData() || '{}')).sort().join(',')); } catch (e) { sentToFunction.push('unparsable'); } }
  const headers = { ...req.headers() }; delete headers.host; delete headers['content-length'];
  if (headers.authorization === 'Bearer ' + appSbKey) headers.authorization = 'Bearer ' + anonKey;
  if (headers.apikey === appSbKey) headers.apikey = anonKey;
  const r = await fetch(`http://127.0.0.1:${PORTS.gateway}${u.pathname}${u.search}`, { method: req.method(), headers, body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postData() });
  const body = Buffer.from(await r.arrayBuffer());
  if (r.status >= 400) console.log('HTTP', r.status, req.method(), u.pathname, body.toString('utf8').slice(0, 160));
  await route.fulfill({ status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'access-control-allow-origin': '*' }, body });
}
async function session(browser, uid, name, role) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('dk_assess_seen', '1'); sessionStorage.setItem('dk_intro', '1'); } catch (e) {} });
  await ctx.route(/supabase\.co\//, forward);
  const tok = userToken(uid, 'authenticated', { role: 'authenticated' });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  p.errors = errs;
  await p.goto(APP, { waitUntil: 'networkidle' });
  await p.addScriptTag({ path: require.resolve('jsqr/dist/jsQR.js') });
  await p.evaluate(() => { window.__jsqr = (d, w, h) => jsQR(d, w, h); });
  await p.evaluate(([t, uid, name, r]) => { store.set('cloud', { at: t, rt: 'x', exp: Date.now() + 3600e3, email: 'staging@invalid' }); store.set('me', { id: uid, email: uid.slice(-4) + '@staging.invalid', role: r === 'admin' ? 'admin' : 'student', full_name: name }); }, [tok, uid, name, role]);
  return { ctx, p, errs, role };
}

async function main() {
  execFileSync('bash', [path.join(HERE, 'setup-db.sh')], { env: { ...process.env, STAGING_ADMIN_URL: 'postgres://postgres@127.0.0.1:55433/postgres' }, stdio: 'ignore' });
  seedUsers();
  const mock = await startMockAnthropic({ port: PORTS.mock, apiKey: AI_KEY });
  const gw = await startGateway({ port: PORTS.gateway, dbUrl: DB, secret, anonKey, serviceKey, functionUrl: `http://127.0.0.1:${PORTS.fn}/` });
  const fn = await startFunction({ port: PORTS.fn, aiKey: AI_KEY, timeoutMs: 20000 });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox'] });
  const keys = Object.fromEntries(psql(`select item_key || '|' || answer_index from public.level_assessment_items where kind = 'objective'`).split('\n').map(l => l.split('|')));
  const TEXT = 'Ich wohne in Berlin und arbeite als Lehrer. Ich mag meine Arbeit sehr.';
  try {
    // ---------- A. student: full assessment in the browser
    const st = await session(browser, USERS.student, 'Aylin Karimova', 'student');
    const p = st.p;
    await p.evaluate(() => nav('lvl')); await p.waitForTimeout(300);
    await p.locator('.lvl-pick', { hasText: 'B1' }).click();
    await p.locator('button', { hasText: 'Einstufung starten' }).click(); await p.waitForTimeout(500);
    let steps = 0, writes = 0, speaks = 0;
    // speech stand-in: a fixed transcript, used only where the device would record
    await p.evaluate(() => { class R { start() { setTimeout(() => this.onresult && this.onresult({ results: [[{ transcript: 'Ich wohne in Berlin und arbeite als Lehrer an einer Schule.' }]] }), 50); } } Object.defineProperty(window, 'webkitSpeechRecognition', { configurable: true, value: R }); Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: R }); });
    while (steps++ < 200) {
      if (await p.locator('#lvl-root .lvl-answer').count()) {
        const q = (await p.locator('#lvl-root .lvl-card h2').allInnerTexts()).pop();
        const row = psql(`select item_key from public.level_assessment_items where kind='objective' and question = '${q.replace(/'/g, "''")}'`);
        if (!row) { console.log('NOMATCH question:', JSON.stringify(q)); break; }
        const key = row;
        await p.locator('#lvl-root .lvl-answer').nth(Number(keys[key])).click();
        await p.waitForTimeout(160);
      } else if (await p.locator('#lvl-root .lvl-write').count()) {
        await p.locator('#lvl-root .lvl-write').fill(TEXT);
        await p.locator('#lvl-root button', { hasText: 'Text bewerten' }).click(); writes++;
        await p.waitForTimeout(400);
      } else if (await p.locator('#lvl-root button', { hasText: 'Aufnehmen' }).count()) {
        await p.locator('#lvl-root button', { hasText: 'Aufnehmen' }).click(); speaks++;
        await p.waitForTimeout(600);
      } else { console.log('STOP: no answer, writing or speaking card at step', steps, await p.locator('#lvl-root').innerText().then(t => t.slice(0, 160))); break; }
    }
    await p.waitForTimeout(500);
    const res = await p.locator('#lvl-root').innerText();
    const done = psql(`select count(*) from public.level_assessment_answers a join public.level_assessment_attempts t on t.id = a.attempt_id where t.user_id = '${USERS.student}' and (a.correct is not null or a.ai_scores is not null)`);
    check('student: the assessment reaches a server result', /Auswertung abgeschlossen|Einstufung unvollständig/.test(res), res.slice(0, 200));
    check('student: writing and speaking were scored by the Edge Function (stored with model)', Number(psql(`select count(*) from public.level_assessment_answers a join public.level_assessment_attempts t on t.id=a.attempt_id where t.user_id='${USERS.student}' and a.ai_model='claude-haiku-5-5'`)) >= 10, 'writes=' + writes + ' speaks=' + speaks);
    check('student: the browser sent only attempt, item and text to the scoring function', sentToFunction.length >= 1 && sentToFunction.every(k => k === 'attempt,item,text'), [...new Set(sentToFunction)].join(' / '));
    check('student: the result certifies C1 on the server', /C1/.test(res) || psql(`select result->>'certifiableLevel' from public.level_assessment_attempts where user_id='${USERS.student}' order by started_at desc limit 1`) === 'C1', res.slice(0, 200));
    check('student: no page errors', st.errs.length === 0, st.errs[0]);
    await st.ctx.close();

    // ---------- B. admin: review the stored writing and speaking, issue the five levels, revoke one
    const admin = await session(browser, USERS.admin, 'Testadmin', 'admin');
    const ap = admin.p;
    await ap.evaluate(() => nav('certadm')); await ap.waitForTimeout(700);
    await ap.locator('button', { hasText: 'KI-Antworten geprüft' }).first().click(); await ap.waitForTimeout(500);
    const reviewed = psql(`select count(*) from public.level_assessment_answers a join public.level_assessment_attempts t on t.id=a.attempt_id where t.user_id='${USERS.student}' and a.ai_unverified = false and a.ai_scores is not null`);
    check('admin: the review confirms every stored writing and speaking answer', Number(reviewed) >= 10, reviewed);
    const issued = [];
    for (const L of ['A1', 'A2', 'B1', 'B2', 'C1']) {
      const row = ap.locator('article.cert-row', { hasText: 'Einstufung' }).first();
      await row.locator('select').selectOption(L);
      await row.locator('button', { hasText: 'Ausstellen' }).click(); await ap.waitForTimeout(450);
      issued.push(psql(`select count(*) from public.certificates where user_id='${USERS.student}' and level='${L}' and status='valid'`) === '1');
    }
    check('admin: all five levels issued through the admin screen', issued.every(Boolean), issued.join(','));
    const dup = await ap.evaluate(async () => { try { return await sbRest('POST', 'rpc/admin_issue_level_certificate', { p_attempt: (await sbRest('GET', 'level_assessment_attempts?select=id&limit=1'))[0].id, p_level: 'C1' }); } catch (e) { return { err: e.message }; } });
    check('admin: a duplicate C1 is refused by the server', dup && dup.ok === false && dup.reason === 'duplicate valid certificate', JSON.stringify(dup));
    // revoke A2 with a reason through the admin screen
    const a2row = ap.locator('article.cert-row', { hasText: 'DK-2026-A2-' }).first();
    if (!(await a2row.count())) { console.log('ADMIN PAGE TEXT:', (await ap.locator('#cert-root').innerText()).slice(0, 900)); }
    await a2row.locator('input').fill('Staging-Prüfung: Widerruf getestet');
    await a2row.locator('button', { hasText: 'Widerrufen' }).click(); await ap.waitForTimeout(500);
    check('admin: revocation is stored with status revoked and the reason', psql(`select status || '|' || revoke_reason from public.certificates where user_id='${USERS.student}' and level='A2' order by issued_at desc limit 1`) === 'revoked|Staging-Prüfung: Widerruf getestet');
    check('admin: the revocation is in the audit trail', Number(psql(`select count(*) from public.certificate_audit_logs where action='revoked'`)) >= 1);
    check('admin: no page errors', admin.errs.length === 0, admin.errs[0]);
    await admin.ctx.close();

    // ---------- C. all seven types: fixtures for the two types that have no issuance function yet (course, achievement)
    psql(`insert into public.certificates (certificate_no, verification_code, user_id, holder_name, kind, course_key, template_id, issued_by) values
      ('DK-2026-C-000101','CRSEFIXTURE000001','${USERS.student}','Aylin Karimova','course','a1-grundlagen','course_v1','${USERS.admin}') on conflict do nothing;
      insert into public.certificates (certificate_no, verification_code, user_id, holder_name, kind, achievement_key, template_id, issued_by) values
      ('DK-2026-A-000101','ACHFIXTURE0000001','${USERS.student}','Aylin Karimova','achievement','wortschatz-500','achievement_v1','${USERS.admin}') on conflict do nothing;`);

    // ---------- D. student: gallery, zoom, QR, PDF and public verification
    const s2 = await session(browser, USERS.student, 'Aylin Karimova', 'student');
    const g = s2.p;
    await g.evaluate(() => nav('certs')); await g.waitForTimeout(1500);
    const cards = await g.locator('.cv-card').count();
    check('gallery: all seven certificates are shown (5 levels, course, achievement)', cards === 7, cards);
    check('gallery: the revoked A2 is marked revoked', await g.locator('.cv-card.is-revoked', { hasText: 'DK-' }).count() === 1);
    const outDir = path.join(HERE, '.build'); fs.mkdirSync(outDir, { recursive: true });
    const rows = JSON.parse(psql(`select json_agg(json_build_object('no', certificate_no, 'code', verification_code, 'status', status, 'kind', kind, 'level', coalesce(level, course_key, achievement_key))) from public.certificates where user_id='${USERS.student}'`) || '[]');
    const types = [];
    for (const c of rows) {
      const card = g.locator('.cv-card', { hasText: c.no });
      if (c.status !== 'valid') {
        let downloaded = false; g.once('download', () => { downloaded = true; });
        await card.locator('button', { hasText: 'PDF' }).click(); await g.waitForTimeout(300);
        check('revoked ' + c.no + ' cannot be downloaded', !downloaded);
        continue;
      }
      const [dl] = await Promise.all([g.waitForEvent('download', { timeout: 20000 }), card.locator('button', { hasText: 'PDF' }).click()]);
      const pdfPath = path.join(outDir, c.no + '.pdf'); await dl.saveAs(pdfPath);
      const head = fs.readFileSync(pdfPath).slice(0, 4).toString();
      check('PDF download ' + c.no + ' is a PDF', head === '%PDF', head);
      const pages = execFileSync('pdfinfo', [pdfPath]).toString().match(/Pages:\s+(\d+)/)[1];
      check('PDF ' + c.no + ' has one page', pages === '1', pages);
      execFileSync('pdftoppm', ['-r', '220', '-png', '-singlefile', pdfPath, path.join(outDir, c.no)]);
      // decode the QR code from the rendered PDF, in the browser, with the same decoder library the app would need
      const dataUrl = 'data:image/png;base64,' + fs.readFileSync(path.join(outDir, c.no + '.png')).toString('base64');
      const decoded = await g.evaluate(async (src) => {
        const img = new Image(); img.src = src; await img.decode();
        const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
        const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
        const d = cx.getImageData(0, 0, cv.width, cv.height);
        return window.__jsqr(d.data, d.width, d.height);
      }, dataUrl).catch(e => 'ERR ' + e.message);
      const url = decoded && decoded.data ? decoded.data : '';
      check('QR on ' + c.no + ' decodes to its verification link', url.endsWith('#verify/' + c.code), url || JSON.stringify(decoded).slice(0, 120));
      types.push(c.kind + ':' + c.level + ':' + c.no);
      // public verification from the decoded link (no sign-in)
      const vp = await s2.ctx.newPage(); await vp.route(/supabase\.co\//, forward);
      await vp.goto(url, { waitUntil: 'networkidle' }); await vp.waitForTimeout(1600);
      const vt = await vp.locator('#cert-root').innerText();
      check('verification ' + c.no + ': status shown as ' + (c.status === 'valid' ? 'valid' : 'revoked'), c.status === 'valid' ? /Gültig/.test(vt) : /Widerrufen/.test(vt), vt.slice(0, 120));
      check('verification ' + c.no + ': initials only, no full name', /A\. K\./.test(vt) && !/Aylin|Karimova/.test(vt));
      await vp.close();
    }
    check('all seven certificate types were exercised (five levels, course, achievement; one level revoked)', types.length === 6, types.join(' | '));
    // an open app receives a verification link as a hash change (the QR code of a certificate that is already on screen)
    const hashCode = psql(`select verification_code from public.certificates where user_id='${USERS.student}' and level='B1' and status='valid' limit 1`);
    await g.evaluate((c) => { location.hash = '#verify/' + c; }, hashCode); await g.waitForTimeout(1500);
    check('open app: a verification link arriving as a hash change shows the verdict', /Gültig/.test(await g.locator('#cert-root').innerText().catch(() => '')));
    // Admin-only items for a student: the admin screen shows no other student's data and no actions succeed
    const forbidden = await g.evaluate(async () => { try { return await sbRest('POST', 'rpc/admin_revoke_certificate', { p_id: '00000000-0000-0000-0000-000000000000', p_reason: 'x' }); } catch (e) { return { err: e.message }; } });
    check('student cannot revoke through the API (refused)', forbidden && forbidden.err && /forbidden|db 403/.test(forbidden.err), JSON.stringify(forbidden));
    check('student: no page errors in the gallery', s2.errs.length === 0, s2.errs[0]);
    await s2.ctx.close();

    // ---------- E. other student sees none of these certificates
    const o = await session(browser, USERS.other, 'Bek Test', 'student');
    await o.p.evaluate(() => nav('certs')); await o.p.waitForTimeout(1200);
    check('other student: sees zero certificates of another person', await o.p.locator('.cv-card').count() === 0);
    await o.ctx.close();
  } finally {
    await browser.close(); fn.proc.kill(); await gw.close(); mock.close();
  }
  console.log(results.join('\n'));
  console.log(`e2e result: ${results.length - fails} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
}
main().catch(e => { console.error('CRASH', e.stack.slice(0, 800)); process.exit(1); });
