// Tracing for the quote agent. No packages needed.
// Every step the agent takes becomes a "span": a timed record with an input and an output.
// langfuse.js (next to this file) sends the finished trace to Langfuse.
import {randomBytes} from 'node:crypto';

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
  // What the whole trace shows in Langfuse's trace list and Sessions view: the request in, the conversation out.
  io(input, output) { this.traceInput = json(clean(input)); this.traceOutput = json(clean(output)); }
  set(s, key, value) { s[key] = value; }
  fail(s, message) { s.level = 'ERROR'; s.message = String(message).slice(0, 500); }
  end(s) { if (!s.end) s.end = nowNs() > s.start ? nowNs() : s.start + 1000000n; }

  finish(verdict) {
    this.end(this.root);
    this.verdict = verdict;
    return this;
  }

}
