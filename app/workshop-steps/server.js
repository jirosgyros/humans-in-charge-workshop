import './src/env.js';
import http from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {calculateEstimate} from './src/pricing.js';
import {interpretNotes, runQuoteAgent, describeModel} from './src/ai.js';
import {Trace} from './src/tracing.js';

import {sendToLangfuse} from './src/langfuse.js';
import {defaultRateCard, POLICY} from './src/rate-card.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(root, 'public');
const mime = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.csv': 'text/csv; charset=utf-8'};
const port = Number(process.env.PORT || 3000);

// No framework or npm dependencies. Only binds to localhost for classroom use.
http.createServer(async (req, res) => {
  const send = (status, data) => { res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}); res.end(JSON.stringify(data)); };
  try {
    if (req.url === '/api/prepare' && req.method === 'POST') {
      // One request does the whole job: the AI works in turns and calls tools, plain code prices, a person reviews.
      // Every step is recorded on one trace, which is sent to Langfuse at the end. Each quote request is its own session.
      const body = await readJson(req);
      const trace = new Trace('quote-request', {input: [{role: 'user', content: body.notes}], sessionId: body.sessionId || 'quote-' + randomBytes(4).toString('hex'), tags: ['workshop2', describeModel().simulated ? 'simulated' : describeModel().provider]});
      try {
        const {scope, missing, quote, messages} = await runQuoteAgent(body.notes, {rateCard: body.rateCard, trace});
        // The app never approves or sends anything. This step records that a person is next.
        await trace.step('human_review', 'guardrail', {ready_to_price: !missing.length, total: quote?.total ?? null}, async s => {
          trace.output(s, {status: quote ? 'PRELIMINARY: a person must review before anything reaches the customer' : 'NOT READY: ask the customer for the missing information', approved: false, sent_to_customer: false});
        });
        // The root step carries the conversation, so the trace list and Sessions view read as a chat: the customer's message in, the AI's turns and tool calls out.
        trace.output(trace.root, messages.slice(2));
        trace.io([{role: 'user', content: body.notes}], messages.slice(2));
        send(200, {result: {scope, missing, quote}});
      } catch (e) {
        trace.fail(trace.root, e.message);
        trace.output(trace.root, [{role: 'assistant', content: 'Error: ' + e.message}]);
        trace.io([{role: 'user', content: body.notes}], [{role: 'assistant', content: 'Error: ' + e.message}]);
        throw e;
      } finally {
        trace.finish();
        sendToLangfuse(trace).then(r => console.log('[trace]', r.detail));
      }
      return;
    }
    if (req.url === '/api/estimate' && req.method === 'POST') {
      return send(200, {result: calculateEstimate(await readJson(req))});
    }
    if (req.url === '/api/status' && req.method === 'GET') {
      return send(200, {result: {...describeModel(), maxSelfApprovedDiscount: POLICY.maxSelfApprovedDiscount, rateCard: defaultRateCard}});
    }
    if (req.method !== 'GET') return send(405, {error: 'Method not allowed'});
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const files = {'/': ['public', 'index.html'], '/index.html': ['public', 'index.html'], '/styles.css': ['public', 'styles.css'], '/app.js': ['public', 'app.js'], '/rate-card-csv.js': ['public', 'rate-card-csv.js'], '/rate-card-template.csv': ['data', 'rate-card-template.csv']};
    const file = files[pathname];
    if (!file) return send(404, {error: 'Not found'});
    const data = await readFile(path.join(root, ...file));
    const headers = {'Content-Type': mime[path.extname(file[1])] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff'};
    if (file[1].endsWith('.csv')) headers['Content-Disposition'] = 'attachment; filename="rate-card-template.csv"';
    res.writeHead(200, headers);
    res.end(data);
  } catch (e) { send(e.statusCode || 400, {error: e.message || 'Request failed'}); }
}).listen(port, '127.0.0.1', () => console.log(`Quote Desk: http://localhost:${port}`));

async function readJson(req) {
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 20000) throw new Error('Request too large'); }
  return JSON.parse(body || '{}');
}
