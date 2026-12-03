// Tracing for the quote agent. No packages needed.
// Every step the agent takes becomes a "span" (a timed record with an input and an output).
// Spans are saved to a local file, printed as a waterfall, and, if you add Langfuse keys,
// sent to Langfuse over its OpenTelemetry (OTLP/HTTP, JSON) endpoint.
import {randomBytes} from 'node:crypto';
import {appendFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const traceDir = () => process.env.TRACE_DIR || path.join(here, '..', 'traces');

const hex = bytes => randomBytes(bytes).toString('hex');
const nowNs = () => BigInt(Date.now()) * 1000000n;
const json = v => (typeof v === 'string' ? v : JSON.stringify(v));

// Never let a credential into a trace.
const SECRET = /(key|secret|password|authorization|bearer)$/i;
const scrub = (_k, v) => v;
export function clean(obj) {
  return JSON.parse(JSON.stringify(obj ?? {}, (k, v) => (SECRET.test(k) ? '[removed]' : scrub(k, v))));
}

function attr(key, value) {
  if (Array.isArray(value)) return {key, value: {arrayValue: {values: value.map(x => ({stringValue: String(x)}))}}};
  if (typeof value === 'boolean') return {key, value: {boolValue: value}};
  if (typeof value === 'number') return Number.isInteger(value) ? {key, value: {intValue: String(value)}} : {key, value: {doubleValue: value}};
  return {key, value: {stringValue: String(value)}};
}

export function langfuseConfig() {
  const pk = process.env.LANGFUSE_PUBLIC_KEY, sk = process.env.LANGFUSE_SECRET_KEY;
  if (!pk || !sk) return null;
  const host = (process.env.LANGFUSE_HOST || 'https://cloud.langfuse.com').replace(/\/+$/, '');
  return {host, url: host + '/api/public/otel/v1/traces', auth: 'Basic ' + Buffer.from(pk + ':' + sk).toString('base64')};
}

export class Trace {
  constructor(name, {input, sessionId, tags = []} = {}) {
    this.name = name;
    this.traceId = hex(16);
    this.sessionId = sessionId;
    this.tags = tags;
    this.spans = [];
    this.root = this._make(name, null, 'agent', {input});
  }
  _make(name, parent, type, {input} = {}) {
    const s = {name, type, spanId: hex(8), parentId: parent ? parent.spanId : null, start: nowNs(), end: null, attrs: {}, level: 'DEFAULT', message: ''};
    if (input !== undefined) s.attrs['langfuse.observation.input'] = json(clean(input));
    this.spans.push(s);
    return s;
  }
  // Run one step. type is one of: span, generation, tool, guardrail.
  async step(name, type, input, fn) {
    const s = this._make(name, this.root, type, {input});
    try {
      return await fn(s);
    } catch (e) {
      this.fail(s, e.message);
      throw e;
    } finally {
      this.end(s);
    }
  }
  output(s, value) { s.attrs['langfuse.observation.output'] = json(clean(value)); }
  set(s, key, value) { s.attrs[key] = value; }
  fail(s, message) { s.level = 'ERROR'; s.message = String(message).slice(0, 500); }
  end(s) { if (!s.end) s.end = nowNs() > s.start ? nowNs() : s.start + 1000000n; }

  finish(verdict) {
    this.end(this.root);
    this.verdict = verdict;
    return this;
  }

  toOtlp() {
    const spans = this.spans.map(s => {
      const a = {...s.attrs, 'langfuse.observation.type': s.type, 'langfuse.observation.level': s.level, 'langfuse.environment': 'workshop'};
      if (s.message) a['langfuse.observation.status_message'] = s.message;
      if (!s.parentId) {
        a['langfuse.trace.name'] = this.name;
        a['langfuse.trace.tags'] = this.tags;
        if (this.sessionId) a['langfuse.session.id'] = this.sessionId;
      }
      return {
        traceId: this.traceId, spanId: s.spanId, ...(s.parentId ? {parentSpanId: s.parentId} : {}),
        name: s.name, kind: 1, startTimeUnixNano: String(s.start), endTimeUnixNano: String(s.end ?? nowNs()),
        attributes: Object.entries(a).map(([k, v]) => attr(k, v)),
        status: s.level === 'ERROR' ? {code: 2, message: s.message} : {code: 1}
      };
    });
    return {resourceSpans: [{resource: {attributes: [attr('service.name', 'quote-agent')]}, scopeSpans: [{scope: {name: 'workshop2-quote-agent'}, spans}]}]};
  }

  // Save to a local file. Always runs, so you have a record even with no Langfuse account.
  async saveLocal() {
    await mkdir(traceDir(), {recursive: true});
    const lines = this.spans.map(s => JSON.stringify({
      traceId: this.traceId, spanId: s.spanId, parentId: s.parentId, name: s.name, type: s.type, level: s.level, message: s.message,
      startMs: Number(s.start / 1000000n), durationMs: Number(((s.end ?? s.start) - s.start) / 1000000n), ...clean(s.attrs)
    }));
    await appendFile(path.join(traceDir(), new Date().toISOString().slice(0, 10) + '.jsonl'), lines.join('\n') + '\n', 'utf8');
  }

  // Send to Langfuse. Returns {sent, detail}. Never throws, so a Langfuse problem cannot break the agent.
  async sendToLangfuse(cfg = langfuseConfig()) {
    if (!cfg) return {sent: false, detail: 'No Langfuse keys set, so this trace stayed on your computer.'};
    try {
      const res = await fetch(cfg.url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: cfg.auth, 'x-langfuse-ingestion-version': '4'},
        body: JSON.stringify(this.toOtlp()),
        signal: AbortSignal.timeout(15000)
      });
      if (!res.ok) {
        const hint = res.status === 401 ? ' Check LANGFUSE_PUBLIC_KEY and LANGFUSE_SECRET_KEY, and that LANGFUSE_HOST matches your region.' : '';
        return {sent: false, detail: `Langfuse answered HTTP ${res.status}.${hint}`};
      }
      return {sent: true, detail: `Sent to ${cfg.host}`};
    } catch (e) {
      return {sent: false, detail: 'Could not reach Langfuse: ' + e.message};
    }
  }

  // A text waterfall for the terminal, so you can see the trace with no account at all.
  waterfall() {
    const t0 = this.spans[0].start;
    const total = Number((this.spans[0].end ?? t0) - t0) || 1;
    const lines = [`trace ${this.traceId}  ${this.verdict?.toUpperCase() ?? ''}`];
    for (const s of this.spans) {
      const off = Math.round(Number(s.start - t0) / total * 30), len = Math.max(1, Math.round(Number((s.end ?? s.start) - s.start) / total * 30));
      const bar = ' '.repeat(Math.min(off, 29)) + (s.level === 'ERROR' ? '!' : '#').repeat(Math.min(len, 30 - Math.min(off, 29)));
      lines.push(`${(s.parentId ? '  ' : '') + s.name}`.padEnd(24) + `[${s.type}]`.padEnd(13) + bar.padEnd(31) + (s.level === 'ERROR' ? ' ' + s.message : ''));
    }
    return lines.join('\n');
  }
}
