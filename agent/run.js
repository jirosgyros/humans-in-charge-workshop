// Run the quote agent from the terminal.
//   node run.js            runs the two demo requests
//   node run.js "text"     runs your own request
import './src/env.js';
import {runQuoteAgent} from './src/agent.js';
import {publish} from './src/publish.js';

export const DEMO = [
  {label: 'demo-1', request: 'Bathroom, 100 sq ft. Remove the old tile and replace the shower plumbing.'},
  {label: 'demo-2', request: 'Kitchen, 12 x 14 ft. New cabinets. Remove old floor.'}
];

const arg = process.argv.slice(2).join(' ').trim();
const cases = arg ? [{label: 'custom', request: arg}] : DEMO;
const session = 'workshop-' + new Date().toISOString().slice(0, 16);

for (const c of cases) {
  console.log('\nREQUEST: ' + c.request);
  const r = await runQuoteAgent(c.request, {label: c.label, sessionId: session});
  if (r.draft) {
    for (const l of r.draft.lines) console.log('  ' + l.label.padEnd(44) + '$' + l.amount.toLocaleString());
    console.log('  ' + 'TOTAL'.padEnd(44) + '$' + r.draft.total.toLocaleString() + '\n  ' + r.draft.status);
  } else console.log('  Could not draft a quote. A person should handle this request.');
  await publish(r.trace);
}
