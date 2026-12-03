import test from 'node:test';
import assert from 'node:assert/strict';
import {interpretNotes, validateInterpretation} from '../src/ai.js';

process.env.AI_PROVIDER = 'mock';

test('simulated AI returns a valid scope for a complete request', async () => {
  const r = await interpretNotes("I'd like to remodel a 100 square foot bathroom, remove the old tub and tile, and move the plumbing for a walk-in shower.");
  assert.deepEqual([r.project, r.area, r.demolition, r.plumbing], ['bathroom', 100, true, true]);
});
test('missing area stays null and is reported', async () => {
  const r = await interpretNotes('We want a kitchen renovation with new cabinets and counters.');
  assert.equal(r.area, null);
  assert.ok(r.missingInformation.length > 0);
});
test('rejects replies that are the wrong shape', () => {
  assert.throws(() => validateInterpretation({project: 'garage', area: 10, demolition: null, plumbing: null, electrical: null, missingInformation: []}), /unsupported/);
  assert.throws(() => validateInterpretation({project: 'kitchen', area: '95 sq ft', demolition: null, plumbing: null, electrical: null, missingInformation: []}), /invalid area/);
  assert.throws(() => validateInterpretation({project: 'kitchen'}), /missing required/);
});
test('empty notes are refused', async () => {
  await assert.rejects(() => interpretNotes('   '), /Enter project notes/);
});

