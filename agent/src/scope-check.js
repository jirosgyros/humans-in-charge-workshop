// A plain-code check that compares the customer's words with what the AI extracted.
// Teaching point: the format check ("are the fields present?") cannot see a missing or invented item.
// This check can. Set CHECK_SCOPE=off to show the room what happens without it.
const CUES = {
  demolition: /\b(remov\w*|tear(?:ing)? out|rip(?:ping)? out|take out|demo(?:lish|lition)?|haul\w*|dispos\w*)\b/i,
  plumbing: /\b(plumb\w*|pipes?|drain\w*|(?:move|relocat\w*|shift\w*)\s+(?:the\s+)?(?:sink|toilet|shower|tub))\b/i,
  electrical: /\b(electric\w*|wiring|rewir\w*|outlets?|lighting|breaker|panel)\b/i
};
const NEGATION = /\b(no|not|without|don't|do not|doesn't|never|skip)\b/i;
const sentences = text => String(text || '').split(/(?<=[.!?])\s+|\n+/);
const mentioned = (notes, key) => sentences(notes).some(s => CUES[key].test(s) && !NEGATION.test(s));


export function compareRequestToScope(notes, scope) {
  const warnings = [];
  for (const key of Object.keys(CUES)) {
    const asked = mentioned(notes, key);
    if (asked && scope[key] !== true) {
      warnings.push({ field: key, kind: 'omitted', why: `The notes mention ${key} work, but the scope says ${scope[key] === null ? 'unknown' : 'no'}.` });
    } else if (!asked && scope[key] === true) {
      warnings.push({ field: key, kind: 'invented', why: `The scope includes ${key}, but the notes never mention it.` });
    }
  }
  return warnings;
}
