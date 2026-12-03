// Checks the Langfuse step once you have copied langfuse.js into src/. Run: node --test workshop-steps/
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {runQuoteAgent} from '../src/agent.js';
import {sendToLangfuse, toOtlp, langfuseConfig} from '../src/langfuse.js';

process.env.AI_PROVIDER = 'mock';

test('OTLP payload has the shape Langfuse reads', async () => {
  const r = await runQuoteAgent('Kitchen, 12 x 14 ft. New cabinets. Remove old floor.', {sessionId: 's1'});
  const spans = toOtlp(r.trace).resourceSpans[0].scopeSpans[0].spans;
  assert.equal(spans.length, 5);
  assert.match(spans[0].traceId, /^[0-9a-f]{32}$/);
  assert.ok(spans.slice(1).every(s => s.parentSpanId === spans[0].spanId));
  const attr = (s, k) => s.attributes.find(a => a.key === k)?.value;
  assert.equal(attr(spans[0], 'langfuse.trace.name').stringValue, 'quote-request');
  assert.equal(attr(spans[1], 'langfuse.observation.type').stringValue, 'generation');
  assert.equal(attr(spans[1], 'langfuse.observation.model.name').stringValue, 'simulated-demo');
  assert.equal(attr(spans[4], 'langfuse.observation.level').stringValue, 'ERROR');
  assert.equal(spans[4].status.code, 2);
});

test('sends with basic auth and the version header, and never leaks the secret', async () => {
  let seen;
  const server = http.createServer((req, res) => {
    let body = ''; req.on('data', c => body += c);
    req.on('end', () => { seen = {url: req.url, headers: req.headers, body}; res.writeHead(200); res.end('{}'); });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  Object.assign(process.env, {LANGFUSE_PUBLIC_KEY: 'pk-lf-test', LANGFUSE_SECRET_KEY: 'sk-lf-secret-xyz', LANGFUSE_HOST: 'http://127.0.0.1:' + server.address().port});
  try {
    const r = await runQuoteAgent('Bathroom, 100 sq ft. Remove the old tile and replace the shower plumbing.');
    const out = await sendToLangfuse(r.trace, langfuseConfig());
    assert.equal(out.sent, true);
    assert.equal(seen.url, '/api/public/otel/v1/traces');
    assert.equal(seen.headers.authorization, 'Basic ' + Buffer.from('pk-lf-test:sk-lf-secret-xyz').toString('base64'));
    assert.equal(seen.headers['x-langfuse-ingestion-version'], '4');
    assert.ok(!seen.body.includes('sk-lf-secret-xyz'));
  } finally { server.close(); }
});

test('a bad key gives a plain message and does not crash', async () => {
  const server = http.createServer((req, res) => { res.writeHead(401); res.end('no'); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    const r = await runQuoteAgent('Bathroom, 100 sq ft. Remove the old tile and replace the shower plumbing.');
    const out = await sendToLangfuse(r.trace, {host: base, url: base + '/api/public/otel/v1/traces', auth: 'Basic x'});
    assert.equal(out.sent, false);
    assert.match(out.detail, /401.*keys/);
  } finally { server.close(); }
});

test('with no keys nothing is sent', async () => {
  delete process.env.LANGFUSE_PUBLIC_KEY; delete process.env.LANGFUSE_SECRET_KEY;
  const r = await runQuoteAgent('Bathroom, 100 sq ft. Remove the old tile and replace the shower plumbing.');
  assert.equal((await sendToLangfuse(r.trace, null)).sent, false);
});
