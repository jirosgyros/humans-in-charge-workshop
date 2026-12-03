// The quote agent: read a customer request, work out the scope, price it, then CHECK it.
// Four steps, each one a span in the trace:
//   1. model.generate   (generation) the AI reads the request and returns the scope as JSON
//   2. validate_format  (guardrail)  are the fields present and the right type
//   3. calculate_estimate (tool)     plain code prices the scope
//   4. scope_check      (guardrail)  does the scope match what the customer actually asked for
// The agent never sends anything to a customer. A person reviews every draft.
import {Trace} from './tracing.js';
import {callModel, modelInfo, SYSTEM_PROMPT} from './model.js';
import {calculateEstimate} from './pricing.js';
import {compareRequestToScope} from './scope-check.js';

function validate(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) throw new Error('AI returned an invalid object.');
  for (const k of ['project', 'area', 'demolition', 'plumbing', 'electrical', 'missingInformation']) if (!(k in r)) throw new Error('AI result is missing the field ' + k + '.');
  if (r.project !== null && !['bathroom', 'kitchen'].includes(r.project)) throw new Error('AI returned an unsupported project type.');
  if (r.area !== null && (typeof r.area !== 'number' || !(r.area > 0))) throw new Error('AI returned an invalid area.');
  for (const k of ['demolition', 'plumbing', 'electrical']) if (r[k] !== null && typeof r[k] !== 'boolean') throw new Error('AI returned an invalid ' + k + ' value.');
  return r;
}

export async function runQuoteAgent(request, {label = 'quote', sessionId} = {}) {
  const trace = new Trace('quote-request', {input: {request}, sessionId, tags: ['workshop2', label]});
  const {provider, model} = modelInfo();
  let verdict = 'pass', warnings = [], draft = null, scope = null, error = null;
  try {
    // 1. The model call. Langfuse shows this as a "generation" with the messages, model and tokens.
    const raw = await trace.step('model.generate', 'generation', [{role: 'system', content: SYSTEM_PROMPT}, {role: 'user', content: request}], async s => {
      const out = await callModel(request);
      trace.set(s, 'langfuse.observation.model.name', model);
      trace.set(s, 'langfuse.observation.usage_details', JSON.stringify({input: out.inputTokens ?? 0, output: out.outputTokens ?? 0}));
      trace.set(s, 'langfuse.observation.metadata.provider', provider);
      trace.output(s, out.text);
      return out.text;
    });
    // 2. Format check. This passes a reply that quietly leaves work out, which is why step 4 exists.
    scope = await trace.step('validate_format', 'guardrail', {reply: raw}, async s => {
      const v = validate(JSON.parse(raw.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim()));
      trace.output(s, {ok: true});
      return v;
    });
    // 3. A tool call. Plain code, not the AI, so the price is the same every time.
    draft = await trace.step('calculate_estimate', 'tool', {project: scope.project, area: scope.area, demolition: scope.demolition, plumbing: scope.plumbing, electrical: scope.electrical}, async s => {
      const d = calculateEstimate({project: scope.project, area: scope.area, demolition: scope.demolition, plumbing: scope.plumbing, electrical: scope.electrical, discount: 0});
      trace.output(s, {total: d.total, lines: d.lines.map(l => l.label)});
      return d;
    });
    // 4. The check that compares the customer's words with the scope. A mismatch marks the trace as FAILED.
    warnings = await trace.step('scope_check', 'guardrail', {request, scope}, async s => {
      const w = compareRequestToScope(request, scope);
      trace.output(s, {warnings: w});
      if (w.length) trace.fail(s, w.map(x => x.why).join(' '));
      return w;
    });
    if (warnings.length) verdict = 'fail';
  } catch (e) {
    verdict = 'fail';
    error = e.message;
  }
  if (verdict === 'fail') trace.fail(trace.root, error || warnings.map(w => w.why).join(' '));
  trace.output(trace.root, {verdict, total: draft?.total ?? null, warnings, error});
  trace.finish(verdict);
  return {verdict, warnings, draft, scope, error, trace};
}
