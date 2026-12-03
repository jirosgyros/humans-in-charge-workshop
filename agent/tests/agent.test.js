import test from 'node:test';
import assert from 'node:assert/strict';
import {runQuoteAgent} from '../src/agent.js';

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

