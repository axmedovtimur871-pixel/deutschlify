// Shared staging setup: secrets generated per run (never stored), synthetic users, process helpers.
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { signJwt } from './gateway.mjs';
export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '../..');
export const DENO = process.env.DENO_BIN || '/tmp/claude-0/s/645135154352/scratchpad/tools/node_modules/.bin/deno';
export const DENO_CACHE = process.env.DENO_DIR || '/tmp/claude-0/s/645135154352/scratchpad/tools/denocache';
export const DB = 'postgres://postgres@127.0.0.1:55433/dk_staging';
export const PORTS = { gateway: 54321, mock: 18080, fn: 54400, fnNoKey: 54401 };
export const AI_KEY = 'test-key-not-real';
export const secret = crypto.randomBytes(32).toString('hex');
const now = Math.floor(Date.now() / 1000);
export const anonKey = signJwt({ iss: 'staging', role: 'anon', iat: now, exp: now + 7200 }, secret);
export const serviceKey = signJwt({ iss: 'staging', role: 'service_role', iat: now, exp: now + 7200 }, secret);
export const USERS = {
  student: '00000000-0000-0000-0000-00000000000a',
  other: '00000000-0000-0000-0000-00000000000b',
  admin: '00000000-0000-0000-0000-0000000000ad',
};
export const userToken = (uid, role = 'authenticated', extra = {}, sec = secret) =>
  signJwt({ sub: uid, role, aud: 'authenticated', email: uid.slice(-4) + '@staging.invalid', iat: now, exp: Math.floor(Date.now() / 1000) + 3600, ...extra }, sec);

export function psql(sql) {
  return execFileSync('psql', ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', DB, '-c', sql], { encoding: 'utf8' }).trim();
}
export function seedUsers() {
  psql(`insert into auth.users (id) values ('${USERS.student}'),('${USERS.other}'),('${USERS.admin}') on conflict do nothing;
        insert into public.profiles (id, full_name, role) values
          ('${USERS.student}', 'Aylin Karimova', 'student'), ('${USERS.other}', 'Bek Test', 'student'), ('${USERS.admin}', 'Testadmin', 'admin')
        on conflict (id) do update set full_name = excluded.full_name, role = excluded.role;`);
}
export function startFunction({ port, aiKey, timeoutMs = 2500 }) {
  const dir = path.join(HERE, '.edge', 'level-score-' + port);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['index.ts', 'rubric.ts']) fs.copyFileSync(path.join(ROOT, 'supabase/functions/level-score', f), path.join(dir, f));
  fs.writeFileSync(path.join(dir, 'deno.json'), JSON.stringify({ nodeModulesDir: 'auto' }));
  const env = {
    PATH: process.env.PATH, HOME: process.env.HOME, DENO_DIR: DENO_CACHE, DENO_NO_UPDATE_CHECK: '1',
    SUPABASE_URL: `http://127.0.0.1:${PORTS.gateway}`, SUPABASE_ANON_KEY: anonKey, SUPABASE_SERVICE_ROLE_KEY: serviceKey,
    ANTHROPIC_BASE_URL: `http://127.0.0.1:${PORTS.mock}`, AI_TIMEOUT_MS: String(timeoutMs), DENO_SERVE_ADDRESS: `tcp:127.0.0.1:${port}`,
  };
  if (aiKey) env.ANTHROPIC_API_KEY = aiKey;
  const proc = spawn(DENO, ['run', '--allow-net', '--allow-env', '--allow-read', '--allow-write', '--config', 'deno.json', 'index.ts'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; const logFile = path.join(HERE, '.build', 'fn-' + port + '.log'); fs.mkdirSync(path.dirname(logFile), { recursive: true });
  proc.stdout.on('data', d => { log += d; fs.appendFileSync(logFile, d); }); proc.stderr.on('data', d => { log += d; fs.appendFileSync(logFile, d); });
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('function did not start: ' + log.slice(-400))), 120000);
    const poll = async () => {
      try { await fetch(`http://127.0.0.1:${port}/`, { method: 'OPTIONS' }); clearTimeout(t); resolve({ proc, getLog: () => log }); }
      catch { setTimeout(poll, 300); }
    };
    poll();
  });
}
