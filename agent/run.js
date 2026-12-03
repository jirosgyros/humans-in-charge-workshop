// Run the quote agent.
//   node run.js            runs the two demo requests: one that passes and one that fails
//   node run.js "text"     runs your own request
import './src/env.js';
import {runQuoteAgent} from './src/agent.js';
import {traceDir} from './src/tracing.js';

export const DEMO = [
  {label: 'pass', request: 'Bathroom, 100 sq ft. Remove the old tile and replace the shower plumbing.'},
  {label: 'fail', request: 'Kitchen, 12 x 14 ft. New cabinets. Remove old floor.'}
];

const arg = process.argv.slice(2).join(' ').trim();
const cases = arg ? [{label: 'custom', request: arg}] : DEMO;
const session = 'workshop-' + new Date().toISOString().slice(0, 16);

for (const c of cases) {
  console.log('\n' + '='.repeat(72) + '\nREQUEST: ' + c.request);
  const r = await runQuoteAgent(c.request, {label: c.label, sessionId: session});
  await r.trace.saveLocal();
  console.log('\n' + r.trace.waterfall());
  if (r.draft) console.log(`\nDraft price: $${r.draft.total.toLocaleString()} (${r.draft.status})`);
  if (r.verdict === 'pass') console.log('RESULT: PASS. Request and scope agree. A person still reviews before anything is sent.');
  else {
    console.log('RESULT: FAIL.');
    for (const w of r.warnings) console.log('  - ' + w.why);
    if (r.error) console.log('  - ' + r.error);
  }
  // WORKSHOP STEP 3: send this trace to Langfuse here. See README, "Connect Langfuse".
}
console.log('\nTraces are saved in: ' + traceDir());
