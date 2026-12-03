# The quote agent, with tracing

A small finished agent. It reads a customer's renovation request, works out the scope, prices it, then checks its own work. Every step is traced. You run it, then look at the traces: one that passes and one that fails.

It never sends anything to a customer. A person reviews every draft.

## Run it (2 minutes, no account needed)

You need Node.js 20 or newer (check with `node --version`). Nothing else to install.

Open a terminal in this `agent` folder, then:

```
node run.js
```

It runs two requests and prints a trace for each:

| Request | Result | Why |
|---|---|---|
| Bathroom, 100 sq ft. Remove the old tile and replace the shower plumbing. | PASS | The scope matches what the customer asked for |
| Kitchen, 12 x 14 ft. New cabinets. Remove old floor. | FAIL | The customer asked to remove the old floor. The AI's scope says no demolition. A price still came out, and it looks fine |

The model here is simulated, so you need no key. It is deliberately imperfect, like a real one. The FAIL is the whole lesson: the format check passed, the price looked normal, and only the trace and the scope check show the problem.

Try your own request: `node run.js "Bathroom, 60 sq ft. Replace the vanity and tile."` (the simulated model invents plumbing work for a vanity request. Does the check catch it?)

## See the traces in Langfuse (10 minutes)

Langfuse is a free tool that shows traces as a clickable timeline.

1. Sign up free at https://cloud.langfuse.com (EU) or https://us.cloud.langfuse.com (US). Create an organization and a project.
2. In the project go to **Settings, API Keys, Create new API key**. Copy both keys. The secret key is shown once.
3. In this folder copy `.env.example` to `.env` and paste the two keys in. If you used the US site, set `LANGFUSE_HOST=https://us.cloud.langfuse.com`.
4. Run `node run.js` again. The last line of each run says "Sent to ..." or tells you what went wrong.
5. In Langfuse open **Tracing**. You will see two traces named `quote-request`. Click each.

What to look for:

- **model.generate** is a generation. Open it: the system message, the user message, the reply, the model name and the token counts.
- **calculate_estimate** is a tool call. Plain code, so the price is the same every time.
- **scope_check** is the check. On the failing trace it is red, with the reason.
- The failing trace's `validate_format` step is NOT red. The format was fine. The mistake was in what was left out.

Keep your keys private. Do not paste them into chat, email, or a screenshot. `.env` is ignored by git, and keys are never written into a trace.

## How the tracing works

Everything is in `src/tracing.js` and `src/agent.js`, about 150 lines. Each step is wrapped in `trace.step(name, type, input, fn)`. That records when it started and stopped, what went in, and what came out. At the end the trace is saved to `traces/`, printed as a waterfall, and, if keys are set, sent to Langfuse over its OpenTelemetry endpoint (`/api/public/otel/v1/traces`).

## Your turn

1. Add a fifth step to `src/agent.js` called `check_discount`: if the customer asks for a discount over 10%, make the trace fail with a clear message. Copy the shape of the `scope_check` step.
2. Write a request that makes the agent fail in a way the scope check does not catch. What check would catch it?
3. Point this at your own tool: wrap one step of something you use in `trace.step(...)` and look at it in Langfuse.

## Using a real model (optional)

Add `AI_PROVIDER=openai` and `OPENAI_API_KEY=...` to `.env`. This costs a small amount per run and is not needed for the workshop.

## Tests

`npm test` runs six checks, including that the Langfuse request is built correctly and that your secret key never appears in what is sent.
