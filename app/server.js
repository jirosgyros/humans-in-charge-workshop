import './src/env.js';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {calculateEstimate} from './src/pricing.js';
import {interpretNotes, describeModel} from './src/ai.js';
import {defaultRateCard, POLICY} from './src/rate-card.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(root, 'public');
const mime = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.csv': 'text/csv; charset=utf-8'};
const port = Number(process.env.PORT || 3000);

// No framework or npm dependencies. Only binds to localhost for classroom use.
http.createServer(async (req, res) => {
  const send = (status, data) => { res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}); res.end(JSON.stringify(data)); };
  try {
    if (req.url === '/api/interpret' && req.method === 'POST') {
      const body = await readJson(req);
      return send(200, {result: await interpretNotes(body.notes)});
    }
    if (req.url === '/api/prepare' && req.method === 'POST') {
      // One request does the whole job: read the request, check it has what it needs, price it.
      const body = await readJson(req);
      const scope = await interpretNotes(body.notes);
      const missing = [];
      if (!scope.project) missing.push('Project type');
      if (!scope.area) missing.push('Project area');
      const quote = missing.length ? null : calculateEstimate({project: scope.project, area: scope.area, demolition: scope.demolition === true, plumbing: scope.plumbing === true, electrical: scope.electrical === true, ...(body.rateCard ? {rateCard: body.rateCard} : {})});
      return send(200, {result: {scope, missing, quote}});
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
