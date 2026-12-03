// The quote agent as a small web app. Run: node serve.js, then open http://localhost:3100
import './src/env.js';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runQuoteAgent} from './src/agent.js';
import {publish} from './src/publish.js';
import {modelInfo} from './src/model.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3100);
const send = (res, status, data, type = 'application/json; charset=utf-8') => { res.writeHead(status, {'Content-Type': type, 'Cache-Control': 'no-store'}); res.end(typeof data === 'string' ? data : JSON.stringify(data)); };

http.createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) return send(res, 200, (await readFile(path.join(dir, 'public', 'index.html'), 'utf8')), 'text/html; charset=utf-8');
    if (req.method === 'POST' && req.url === '/api/quote') {
      let body = ''; for await (const c of req) { body += c; if (body.length > 20000) throw new Error('Request too large'); }
      const request = String(JSON.parse(body || '{}').request || '').trim();
      if (!request) return send(res, 400, {error: 'Type a customer request first.'});
      if (request.length > 3000) return send(res, 400, {error: 'Keep the request under 3000 characters.'});
      const r = await runQuoteAgent(request, {label: 'web', sessionId: 'web-' + new Date().toISOString().slice(0, 10)});
      const where = await publish(r.trace);
      return send(res, 200, {
        verdict: r.verdict, warnings: r.warnings, error: r.error, scope: r.scope, model: modelInfo().model,
        draft: r.draft && {lines: r.draft.lines, total: r.draft.total, status: r.draft.status},
        traceId: r.trace.traceId, where,
        steps: r.trace.spans.slice(1).map(s => ({name: s.name, type: s.type, ms: Number((s.end - s.start) / 1000000n), level: s.level, message: s.message}))
      });
    }
    send(res, 404, {error: 'Not found'});
  } catch (e) { send(res, 500, {error: e.message}); }
}).listen(port, '127.0.0.1', () => console.log('Quote agent: http://localhost:' + port));
