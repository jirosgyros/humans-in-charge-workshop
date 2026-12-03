// Copy this file into the src folder (src/langfuse.js).
// It turns a trace into OpenTelemetry (OTLP/HTTP, JSON) and sends it to Langfuse.
// Read it: it is the whole "integration". There is no Langfuse library.

export function langfuseConfig() {
  const pk = process.env.LANGFUSE_PUBLIC_KEY, sk = process.env.LANGFUSE_SECRET_KEY;
  if (!pk || !sk) return null;
  const host = (process.env.LANGFUSE_HOST || process.env.LANGFUSE_BASE_URL || 'https://cloud.langfuse.com').replace(/\/+$/, '');
  return {host, url: host + '/api/public/otel/v1/traces', auth: 'Basic ' + Buffer.from(pk + ':' + sk).toString('base64')};
}

function attr(key, value) {
  if (Array.isArray(value)) return {key, value: {arrayValue: {values: value.map(x => ({stringValue: String(x)}))}}};
  if (typeof value === 'boolean') return {key, value: {boolValue: value}};
  if (typeof value === 'number') return Number.isInteger(value) ? {key, value: {intValue: String(value)}} : {key, value: {doubleValue: value}};
  return {key, value: {stringValue: String(value)}};
}

// Langfuse reads attributes with these names. Our spans use plain names, so this maps one to the other.
export function toOtlp(trace) {
  const spans = trace.spans.map(s => {
    const a = {'langfuse.observation.type': s.type, 'langfuse.observation.level': s.level, 'langfuse.environment': 'workshop'};
    if (s.input) a['langfuse.observation.input'] = s.input;
    if (s.output) a['langfuse.observation.output'] = s.output;
    if (s.model) a['langfuse.observation.model.name'] = s.model;
    if (s.usage) a['langfuse.observation.usage_details'] = JSON.stringify(s.usage);
    if (s.message) a['langfuse.observation.status_message'] = s.message;
    // The session and tags go on EVERY step, not just the first. Langfuse finds a session's steps by their own session id,
    // so a step without it is missing from the Sessions view tree.
    a['langfuse.trace.tags'] = trace.tags;
    if (trace.sessionId) a['langfuse.session.id'] = trace.sessionId;
    if (!s.parentId) {
      a['langfuse.trace.name'] = trace.name;
      if (trace.traceInput) a['langfuse.trace.input'] = trace.traceInput;
      if (trace.traceOutput) a['langfuse.trace.output'] = trace.traceOutput;
    }
    return {
      traceId: trace.traceId, spanId: s.spanId, ...(s.parentId ? {parentSpanId: s.parentId} : {}),
      name: s.name, kind: 1, startTimeUnixNano: String(s.start), endTimeUnixNano: String(s.end ?? s.start),
      attributes: Object.entries(a).map(([k, v]) => attr(k, v)),
      status: s.level === 'ERROR' ? {code: 2, message: s.message} : {code: 1}
    };
  });
  return {resourceSpans: [{resource: {attributes: [attr('service.name', 'quote-agent')]}, scopeSpans: [{scope: {name: 'workshop2-quote-agent'}, spans}]}]};
}

// Never throws, so a Langfuse problem cannot break the agent.
export async function sendToLangfuse(trace, cfg = langfuseConfig()) {
  if (!cfg) return {sent: false, detail: 'No Langfuse keys found in .env, so this trace stayed on your computer.'};
  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: cfg.auth, 'x-langfuse-ingestion-version': '4'},
      body: JSON.stringify(toOtlp(trace)),
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) {
      const hint = res.status === 401 ? ' Check the two keys in .env, and that LANGFUSE_HOST (or LANGFUSE_BASE_URL) matches the region you signed up in.' : '';
      return {sent: false, detail: `Langfuse answered HTTP ${res.status}.${hint}`};
    }
    return {sent: true, detail: `Sent to ${cfg.host}. Open Tracing in Langfuse.`};
  } catch (e) {
    return {sent: false, detail: 'Could not reach Langfuse: ' + e.message};
  }
}
