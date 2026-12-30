// STAGING ONLY. Stand-in for the Anthropic Messages API. Checks the x-api-key header and answers by content markers,
// so the scoring path, timeouts, rate limits, provider errors and refusals can each be tested deterministically.
import http from 'node:http';
export function startMockAnthropic({ port, apiKey }) {
  const stats = { calls: 0, lastKeyOk: null };
  const server = http.createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    stats.calls++;
    stats.lastKeyOk = req.headers['x-api-key'] === apiKey;
    if (!stats.lastKeyOk) { res.writeHead(401, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } })); }
    const text = JSON.stringify(body.messages || '');
    const reply = (status, obj) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
    const ok = (payloadText, stop = 'end_turn') => reply(200, { id: 'msg_test', type: 'message', role: 'assistant', model: body.model, content: [{ type: 'text', text: payloadText }], stop_reason: stop, usage: { input_tokens: 10, output_tokens: 10 } });
    if (text.includes('SLOW')) { await new Promise(r => setTimeout(r, 4000)); return ok('{}'); }
    if (text.includes('RATE')) return reply(429, { type: 'error', error: { type: 'rate_limit_error', message: 'rate limited' } });
    if (text.includes('PROVIDERERR')) return reply(500, { type: 'error', error: { type: 'api_error', message: 'internal' } });
    if (text.includes('BADJSON')) return ok('this is not json');
    if (text.includes('REFUSE')) return ok('', 'refusal');
    if (text.includes('OUTOFRANGE')) return ok(JSON.stringify({ task: 9, grammar: -3, vocabulary: 4.6, structure: 4, coherence: 4, task_uz: 'x', grammar_uz: 'x', vocabulary_uz: 'x', structure_uz: 'x', coherence_uz: 'x', corrections: [], tip_uz: 'x' }));
    return ok(JSON.stringify({ task: 4, grammar: 4, vocabulary: 3, structure: 4, coherence: 4, task_uz: 'Yaxshi.', grammar_uz: 'Yaxshi.', vocabulary_uz: 'Yaxshi.', structure_uz: 'Yaxshi.', coherence_uz: 'Yaxshi.', corrections: [{ wrong: 'ich bin', right: 'ich bin', why_uz: 'x' }], tip_uz: 'Davom eting.' }));
  });
  return new Promise(resolve => server.listen(port, '127.0.0.1', () => resolve({ server, stats, close: () => server.close() })));
}
