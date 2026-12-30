// Local correctness check for the tg-auth initData verification algorithm.
// Run: node supabase/functions/tg-auth/verify.test.js  (no real token, no network, no deploy)
// Uses a DUMMY bot token only. No real secret, no network, no deploy.
// It (1) signs an initData string the way Telegram's servers do, then
// (2) runs a faithful port of supabase/functions/tg-auth verifyInitData() over it,
// asserting: valid accepted; tampered rejected; stale rejected; wrong-token rejected.
const crypto = require('crypto');

const DUMMY_TOKEN = '123456:DUMMY-not-a-real-token-AAAAAAAAAAAAAAAAAAAA';

// --- Telegram-side signer (reference: how Telegram computes the hash) ---
function signInitData(fields, token) {
  const dcs = Object.keys(fields).sort().map((k) => `${k}=${fields[k]}`).join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
  const hash = crypto.createHmac('sha256', secret).update(dcs).digest('hex');
  const p = new URLSearchParams(fields); p.set('hash', hash);
  return p.toString();
}

// --- Port of verifyInitData() from supabase/functions/tg-auth/index.ts (same logic) ---
const MAX_AGE = 86400;
function hmac(key, msg) { return crypto.createHmac('sha256', key).update(msg).digest(); }
function verifyInitData(initData, token) {
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return { ok: false, reason: 'no_hash' };
  const pairs = [];
  for (const [k, v] of params) { if (k === 'hash') continue; pairs.push(`${k}=${v}`); }
  pairs.sort();
  const dcs = pairs.join('\n');
  const secret = hmac('WebAppData', token);
  const computed = hmac(secret, dcs).toString('hex');
  if (computed.length !== hash.length) return { ok: false, reason: 'bad_signature' };
  let diff = 0; for (let i = 0; i < computed.length; i++) diff |= computed.charCodeAt(i) ^ hash.charCodeAt(i);
  if (diff !== 0) return { ok: false, reason: 'bad_signature' };
  const authDate = Number(params.get('auth_date') || '0');
  if (!authDate) return { ok: false, reason: 'no_auth_date' };
  if (Math.floor(Date.now() / 1000) - authDate > MAX_AGE) return { ok: false, reason: 'expired' };
  return { ok: true };
}

const nowSec = Math.floor(Date.now() / 1000);
const baseFields = {
  user: JSON.stringify({ id: 12345, first_name: 'Timur', username: 'timur' }),
  chat_instance: '-1234567890',
  chat_type: 'private',
  auth_date: String(nowSec),
  query_id: 'AAEl',
};

let pass = 0, fail = 0;
const check = (name, cond) => { if (cond) { pass++; console.log('ok  -', name); } else { fail++; console.log('FAIL-', name); } };

// 1) valid signature accepted
const valid = signInitData(baseFields, DUMMY_TOKEN);
check('valid initData accepted', verifyInitData(valid, DUMMY_TOKEN).ok === true);

// 2) tampered user field rejected (hash no longer matches)
const tampered = valid.replace(/user=[^&]*/, 'user=' + encodeURIComponent(JSON.stringify({ id: 99999, first_name: 'Mallory' })));
check('tampered user rejected', verifyInitData(tampered, DUMMY_TOKEN).reason === 'bad_signature');

// 3) wrong bot token rejected
check('wrong token rejected', verifyInitData(valid, '999:OTHER').reason === 'bad_signature');

// 4) stale auth_date rejected
const stale = signInitData({ ...baseFields, auth_date: String(nowSec - 90000) }, DUMMY_TOKEN);
check('stale auth_date rejected', verifyInitData(stale, DUMMY_TOKEN).reason === 'expired');

// 5) missing hash rejected
check('missing hash rejected', verifyInitData('user=%7B%7D&auth_date=' + nowSec, DUMMY_TOKEN).reason === 'no_hash');

console.log('\n' + (fail === 0 ? 'ALL PASS' : 'FAILURES: ' + fail) + ' (' + pass + '/' + (pass + fail) + ')');
process.exit(fail === 0 ? 0 : 1);
