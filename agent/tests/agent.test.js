import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {runQuoteAgent} from '../src/agent.js';
import {langfuseConfig} from '../src/tracing.js';

process.env.AI_PROVIDER = 'mock';
process.env.TRACE_DIR = new URL('../../.test-traces', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

test('a request that matches the scope passes', async () => {
  const r = await runQuoteAgent('Bathroom, 100 sq ft. Remove the old tile and replace the shower plumbing.');
  assert.equal(r.verdict, 'pass');
  assert.equal(r.warnings.length, 0);
  assert.equal(r.draft.total, 21200);
});

test('a dropped demolition item fails the scope check even though the format check passed', async () => {
  const r = await runQuoteAgent('Kitchen, 12 x 14 ft. New cabinets. Remove old floor.');
  assert.equal(r.verdict, 'fail');
  assert.equal(r.warnings[0].field, 'demolition');
  assert.ok(r.draft, 'a price was still produced');
  const names = r.trace.spans.map(s => s.name);
  assert.deepEqual(names, ['quote-request', 'model.generate', 'validate_format', 'calculate_estimate', 'scope_check']);
  assert.equal(r.trace.spans.find(s => s.name === 'validate_format').level, 'DEFAULT');
  assert.equal(r.trace.spans.find(s => s.name === 'scope_check').level, 'ERROR');
});

test('OTLP payload has the shape Langfuse reads', async () => {
  const r = await runQuoteAgent('Kitchen, 12 x 14 ft. New cabinets. Remove old floor.', {sessionId: 's1'});
  const p = r.trace.toOtlp();
  const spans = p.resourceSpans[0].scopeSpans[0].spans;
  assert.equal(spans.length, 5);
  assert.match(spans[0].traceId, /^[0-9a-f]{32}$/);
  assert.match(spans[0].spanId, /^[0-9a-f]{16}$/);
  assert.ok(spans.slice(1).every(s => s.parentSpanId === spans[0].spanId));
  const attr = (s, k) => s.attributes.find(a => a.key === k)?.value;
  assert.equal(attr(spans[0], 'langfuse.trace.name').stringValue, 'quote-request');
  assert.equal(attr(spans[1], 'langfuse.observation.type').stringValue, 'generation');
  assert.equal(attr(spans[1], 'langfuse.observation.model.name').stringValue, 'simulated-demo');
  assert.ok(JSON.parse(attr(spans[1], 'langfuse.observation.usage_details').stringValue).input > 0);
  assert.equal(attr(spans[4], 'langfuse.observation.level').stringValue, 'ERROR');
  assert.equal(spans[4].status.code, 2);
  assert.ok(BigInt(spans[1].endTimeUnixNano) > BigInt(spans[1].startTimeUnixNano));
});

test('sends to Langfuse with basic auth and the version header, and never leaks the secret', async () => {
  let seen;
  const server = http.createServer((req, res) => {
    let body = ''; req.on('data', c => body += c);
    req.on('end', () => { seen = {url: req.url, headers: req.headers, body}; res.writeHead(200, {'Content-Type': 'application/json'}); res.end('{}'); });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  Object.assign(process.env, {LANGFUSE_PUBLIC_KEY: 'pk-lf-test', LANGFUSE_SECRET_KEY: 'sk-lf-secret-xyz', LANGFUSE_HOST: 'http://127.0.0.1:' + server.address().port});
  try {
    const r = await runQuoteAgent('Bathroom, 100 sq ft. Remove the old tile and replace the shower plumbing.');
    const out = await r.trace.sendToLangfuse(langfuseConfig());
    assert.equal(out.sent, true);
    assert.equal(seen.url, '/api/public/otel/v1/traces');
    assert.equal(seen.headers.authorization, 'Basic ' + Buffer.from('pk-lf-test:sk-lf-secret-xyz').toString('base64'));
    assert.equal(seen.headers['x-langfuse-ingestion-version'], '4');
    assert.ok(!seen.body.includes('sk-lf-secret-xyz'));
  } finally { server.close(); delete process.env.LANGFUSE_PUBLIC_KEY; delete process.env.LANGFUSE_SECRET_KEY; delete process.env.LANGFUSE_HOST; }
});

test('a bad key gives a plain-English message and does not crash', async () => {
  const server = http.createServer((req, res) => { res.writeHead(401); res.end('no'); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const cfg = {host: 'http://127.0.0.1:' + server.address().port, url: 'http://127.0.0.1:' + server.address().port + '/api/public/otel/v1/traces', auth: 'Basic x'};
  try {
    const r = await runQuoteAgent('Bathroom, 100 sq ft. Remove the old tile and replace the shower plumbing.');
    const out = await r.trace.sendToLangfuse(cfg);
    assert.equal(out.sent, false);
    assert.match(out.detail, /401.*LANGFUSE_PUBLIC_KEY/);
  } finally { server.close(); }
});

test('with no keys nothing is sent and the detail says why', async () => {
  const r = await runQuoteAgent('Bathroom, 100 sq ft. Remove the old tile and replace the shower plumbing.');
  const out = await r.trace.sendToLangfuse(null);
  assert.equal(out.sent, false);
  assert.match(out.detail, /No Langfuse keys/);
});
