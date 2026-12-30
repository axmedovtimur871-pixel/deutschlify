// STAGING ONLY. Supabase-compatible gateway for the local staging database.
// It is a STAND-IN for PostgREST and GoTrue, which cannot be downloaded in this environment. It reproduces the parts the
// app and the Edge Function use: JWT verification (HS256), the role switch per request (anon, authenticated, service_role)
// with the user id in request.jwt.claims, RPC calls, table reads with RLS, and the function route.
// Limits: no embedding, no PostgREST filter grammar beyond eq and order/limit, no GoTrue flows.
import http from 'node:http';
import crypto from 'node:crypto';
import pg from 'pg';

const b64 = (b) => Buffer.from(b).toString('base64url');
export function signJwt(payload, secret) {
  const head = b64(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64(JSON.stringify(payload));
  const sig = crypto.createHmac('sha256', secret).update(head + '.' + body).digest('base64url');
  return head + '.' + body + '.' + sig;
}
export function verifyJwt(token, secret) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const want = crypto.createHmac('sha256', secret).update(parts[0] + '.' + parts[1]).digest('base64url');
  const a = Buffer.from(want), c = Buffer.from(parts[2]);
  if (a.length !== c.length || !crypto.timingSafeEqual(a, c)) return null;
  const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  if (claims.exp && claims.exp * 1000 < Date.now()) return null;
  return claims;
}

const TABLES = new Set(['certificates', 'certificate_templates', 'certificate_audit_logs', 'level_assessment_attempts', 'level_assessment_answers']);
const IDENT = /^[a-z_][a-z0-9_]*$/;

export function startGateway({ port, dbUrl, secret, anonKey, serviceKey, functionUrl }) {
  const pool = new pg.Pool({ connectionString: dbUrl, max: 4 });
  const send = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(body === undefined ? '' : JSON.stringify(body)); };

  // Resolve the caller: service key, a signed user token, or the anon key (role anon, no user)
  function caller(req) {
    const auth = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (auth === serviceKey) return { role: 'service_role', sub: null };
    if (auth === anonKey) return { role: 'anon', sub: null };
    const claims = verifyJwt(auth, secret);
    if (!claims) return null;
    return { role: claims.role === 'service_role' ? 'service_role' : 'authenticated', sub: claims.sub || null, email: claims.email || null };
  }
  // Run one statement as the caller's role, with the user id visible to auth.uid()
  async function asCaller(who, sql, params = []) {
    const c = await pool.connect();
    try {
      await c.query('begin');
      await c.query(`set local role ${who.role}`);
      await c.query(`select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claims', $2, true)`,
        [who.sub || '', JSON.stringify({ sub: who.sub, role: who.role, email: who.email || null })]);
      const r = await c.query(sql, params);
      await c.query('commit');
      return r;
    } catch (e) {
      await c.query('rollback').catch(() => {});
      throw e;
    } finally { c.release(); }
  }
  const pgError = (res, e) => {
    const denied = e.code === '42501';
    send(res, denied ? 403 : 400, { code: e.code || 'P0001', message: e.message, details: null, hint: null });
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const chunks = []; for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString('utf8');

    // Edge Function route: forwarded unchanged (the function does its own JWT check)
    if (url.pathname === '/functions/v1/level-score') {
      try {
        const up = await fetch(functionUrl, { method: req.method, headers: { 'Content-Type': 'application/json', authorization: req.headers.authorization || '', apikey: req.headers.apikey || '' }, body: raw || undefined });
        const txt = await up.text();
        res.writeHead(up.status, { 'Content-Type': 'application/json' }); res.end(txt);
      } catch (e) { send(res, 502, { error: 'function_unreachable' }); }
      return;
    }

    const who = caller(req);
    if (url.pathname === '/auth/v1/user') {
      if (!who || who.role === 'anon') return send(res, 401, { msg: 'invalid JWT' });
      return send(res, 200, { id: who.sub, aud: 'authenticated', role: 'authenticated', email: who.email });
    }

    if (url.pathname.startsWith('/rest/v1/rpc/')) {
      if (!who) return send(res, 401, { message: 'invalid JWT' });
      const fn = url.pathname.slice('/rest/v1/rpc/'.length);
      if (!IDENT.test(fn) || fn.startsWith('t_')) return send(res, 404, { message: 'not found' });
      let args = {}; try { args = raw ? JSON.parse(raw) : {}; } catch { return send(res, 400, { message: 'bad json' }); }
      const keys = Object.keys(args);
      if (!keys.every(k => /^p_[a-z_]+$/.test(k))) return send(res, 400, { message: 'bad argument name' });
      try {
        const meta = await asCaller({ role: 'postgres', sub: null }, `select p.proretset from pg_proc p where p.proname = $1 and p.pronamespace = 'public'::regnamespace`, [fn]);
        if (!meta.rows.length) return send(res, 404, { message: 'function not found' });
        const named = keys.map((k, i) => `${k} => $${i + 1}`).join(', ');
        const vals = keys.map(k => args[k]);
        const setof = meta.rows[0].proretset;
        const sql = setof
          ? `select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) as r from public.${fn}(${named}) t`
          : `select to_jsonb(public.${fn}(${named})) as r`;
        const r = await asCaller(who, sql, vals);
        return send(res, 200, r.rows[0].r);
      } catch (e) { return pgError(res, e); }
    }

    if (url.pathname.startsWith('/rest/v1/') && req.method === 'GET') {
      if (!who) return send(res, 401, { message: 'invalid JWT' });
      const table = url.pathname.slice('/rest/v1/'.length);
      if (!TABLES.has(table)) return send(res, 404, { message: 'relation not exposed' });
      const cols = (url.searchParams.get('select') || '*').split(',').map(c => c.trim());
      if (!cols.every(c => c === '*' || IDENT.test(c))) return send(res, 400, { message: 'bad select' });
      const colList = cols.includes('*') ? '*' : cols.join(', ');
      const where = [], vals = [];
      for (const [k, v] of url.searchParams) {
        if (['select', 'order', 'limit'].includes(k)) continue;
        if (!IDENT.test(k)) return send(res, 400, { message: 'bad filter' });
        const m = /^eq\.(.*)$/.exec(v); if (!m) return send(res, 400, { message: 'unsupported filter' });
        vals.push(m[1]); where.push(`${k} = $${vals.length}`);
      }
      let order = '';
      const o = url.searchParams.get('order');
      if (o) { const [c, d] = o.split('.'); if (!IDENT.test(c)) return send(res, 400, { message: 'bad order' }); order = ` order by ${c} ${d === 'desc' ? 'desc' : 'asc'}`; }
      const lim = url.searchParams.get('limit'); const limit = lim && /^\d+$/.test(lim) ? ` limit ${Number(lim)}` : '';
      try {
        const r = await asCaller(who, `select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) as r from (select ${colList} from public.${table}${where.length ? ' where ' + where.join(' and ') : ''}${order}${limit}) t`, vals);
        return send(res, 200, r.rows[0].r);
      } catch (e) { return pgError(res, e); }
    }

    send(res, 404, { message: 'not found: ' + url.pathname });
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve({ server, pool, close: async () => { server.close(); await pool.end(); } })));
}
