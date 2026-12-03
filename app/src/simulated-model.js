// The simulated AI used when no API key is set. It is NOT part of the lesson, so you can skip this file.
// Like a real model, it follows the instructions it is given, and like a real model it is imperfect:
// with the starting instructions it does not treat removing a floor as "demolition", and it invents
// plumbing when a request mentions a vanity.
export function simulatedModel(notes, systemPrompt) {
  const direct = notes.match(/(\d+(?:\.\d+)?)\s*(?:sq|square)/i);
  const dims = notes.match(/(\d+)\s*(?:x|×|by)\s*(\d+)/i);
  const area = direct ? Number(direct[1]) : dims ? Number(dims[1]) * Number(dims[2]) : null;
  const project = /kitchen/i.test(notes) ? 'kitchen' : /bath/i.test(notes) ? 'bathroom' : null;
  const asked = /(remov|tear out|demol|haul)/i.test(notes);
  const knowsFloors = /(floor|tile|cabinet|fixture)[^.\n]*\bdemolition\b|\bdemolition\b[^.\n]*(floor|tile|cabinet|fixture)/i.test(systemPrompt)
    // A general rule about removal counts too ("any removal is demolition"), as it would for a real model.
    || /(remov|tear|rip|haul)[^.\n]*\bdemolition\b|\bdemolition\b[^.\n]*(remov|tear|rip|haul)/i.test(systemPrompt);
  const demolition = asked ? (/floor/i.test(notes) && !knowsFloors ? false : true) : null;
  const no = word => notes.split(/[.\n]/).some(s => /\b(?:no|without|skip)\b/i.test(s) && s.toLowerCase().includes(word));
  const plumbing = no('plumb') ? false : /plumb|shower|sink|vanity/i.test(notes) ? true : null;
  const electrical = no('electric') ? false : /electric|wiring|outlet/i.test(notes) ? true : null;
  const missingInformation = [];
  if (!area) missingInformation.push('Room area is missing');
  if (!project) missingInformation.push('Project type is missing');
  return new Promise(resolve => setTimeout(() => resolve(JSON.stringify({project, area, demolition, plumbing, electrical, missingInformation})), 450 + Math.random() * 250));
}

// The simulated AI as an agent. Like a real model, it works in turns: first it asks for the price sheet,
// then it asks for an estimate with the scope it found, then it writes a short note for the staff member.
// It reuses the scope logic above, so the same starting prompt still makes the same mistake.
export async function simulatedAgent(messages, systemPrompt) {
  const notes = messages.find(m => m.role === 'user').content;
  const last = messages[messages.length - 1];
  const scope = JSON.parse(await simulatedModel(notes, systemPrompt));
  const base = {project: scope.project, area: scope.area};
  if (last.role === 'user') return JSON.stringify({tool_calls: [{name: 'get_rate_sheet', arguments: {}}]});
  if (last.name === 'get_rate_sheet') {
    if (scope.project && scope.area) {
      const args = {...base};
      for (const k of ['demolition', 'plumbing', 'electrical']) if (scope[k] !== null) args[k] = scope[k];
      return JSON.stringify({tool_calls: [{name: 'calculate_estimate', arguments: args}]});
    }
    return JSON.stringify({message: 'I cannot price this yet. Information is missing.', missingInformation: scope.missingInformation, scope: base});
  }
  const result = JSON.parse(last.content);
  if (result.error) return JSON.stringify({message: 'The estimate could not be calculated: ' + result.error, missingInformation: scope.missingInformation, scope: base});
  return JSON.stringify({message: `Preliminary quote prepared: $${result.total}. A person must review it before anything goes to the customer.`, missingInformation: scope.missingInformation, scope: base});
}
