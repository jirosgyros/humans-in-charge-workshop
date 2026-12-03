// Tracing for the quote agent. No packages needed.
// Every step the agent takes becomes a "span": a timed record with an input and an output.
// Spans are saved to a local file and printed as a waterfall in the terminal.
// Nothing here talks to Langfuse yet. You add that in the workshop (see README, "Connect Langfuse").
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
    const s = {name, type, spanId: hex(8), parentId: parent ? parent.spanId : null, start: nowNs(), end: null, input: null, output: null, model: null, usage: null, level: 'DEFAULT', message: ''};
    if (input !== undefined) s.input = json(clean(input));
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
  output(s, value) { s.output = json(clean(value)); }
  set(s, key, value) { s[key] = value; }
  fail(s, message) { s.level = 'ERROR'; s.message = String(message).slice(0, 500); }
  end(s) { if (!s.end) s.end = nowNs() > s.start ? nowNs() : s.start + 1000000n; }

  finish(verdict) {
    this.end(this.root);
    this.verdict = verdict;
    return this;
  }

  // Save to a local file. Always runs, so you have a record even with no Langfuse account.
  async saveLocal() {
    await mkdir(traceDir(), {recursive: true});
    const lines = this.spans.map(s => JSON.stringify({
      traceId: this.traceId, spanId: s.spanId, parentId: s.parentId, name: s.name, type: s.type, level: s.level, message: s.message,
      startMs: Number(s.start / 1000000n), durationMs: Number(((s.end ?? s.start) - s.start) / 1000000n),
      input: s.input, output: s.output, model: s.model, usage: s.usage
    }));
    await appendFile(path.join(traceDir(), new Date().toISOString().slice(0, 10) + '.jsonl'), lines.join('\n') + '\n', 'utf8');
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
