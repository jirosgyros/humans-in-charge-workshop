# The quote agent, and how to trace it

A small finished agent. It reads a customer's renovation request, works out the scope, prices it, then checks its own work. It never sends anything to a customer. A person reviews every draft.

It already keeps a trace of every run on your computer. In the workshop you connect it to Langfuse, a free tool that shows traces as a clickable timeline. Nothing about Langfuse is set up in this folder yet. That is your job.

## Step 1: Run it (2 minutes, no account)

Two ways, same agent. The web app is easiest to look at:

```
node serve.js
```

Then open http://localhost:3100. Click **Example that passes**, run it, then **Example that fails**, run it. The terminal version is below.

You need Node.js 20 or newer (check with `node --version`). Nothing else to install.

In the terminal, from this `agent` folder:

```
node run.js
```

It runs two requests and prints a trace for each:

| Request | Result | Why |
|---|---|---|
| Bathroom, 100 sq ft. Remove the old tile and replace the shower plumbing. | PASS | The scope matches what the customer asked for |
| Kitchen, 12 x 14 ft. New cabinets. Remove old floor. | FAIL | The customer asked to remove the old floor. The AI's scope says no demolition. A price still came out, and it looks fine |

The model is simulated, so you need no key. It is deliberately imperfect, like a real one. The FAIL is the lesson: the format check passed, the price looked normal, and only the trace and the scope check show the problem.

Try your own: `node run.js "Bathroom, 60 sq ft. Replace the vanity and tile."` (the simulated model invents plumbing work for a vanity. Does the check catch it?)

## Connect Langfuse (about 15 minutes)

### Step 2: Get your keys

1. Sign up free at https://cloud.langfuse.com (EU) or https://us.cloud.langfuse.com (US). Create an organization and a project.
2. In the project open **Settings, API Keys, Create new API key**. Copy both keys. The secret key is shown once.
3. In this folder create a file named `.env` (a plain text file) with these lines, using your keys. If you signed up on the US site, use the US host.

```
LANGFUSE_PUBLIC_KEY=pk-lf-...
LANGFUSE_SECRET_KEY=sk-lf-...
LANGFUSE_HOST=https://cloud.langfuse.com
```

Keep your keys private. Never paste them into chat, email or a screenshot. `.env` is ignored by git.

### Step 3: Add the connector

1. Copy `workshop-steps/langfuse.js` into the `src` folder, so you have `src/langfuse.js`.
2. Open it and read it. It is about 50 lines. It renames our span fields to the names Langfuse reads and sends them with a plain web request. There is no Langfuse library.
3. Open `src/publish.js`. It is 6 lines and it decides what happens to a trace when a run ends. Add this line at the top:

```js
import {sendToLangfuse} from './langfuse.js';
```

4. In the same file, replace the `return 'Saved on this computer only...'` line with:

```js
  return (await sendToLangfuse(trace)).detail;
```

5. Run `node run.js` again, or start the web app (below). Each run now ends with "Sent to ..." or tells you what went wrong. A message about a 401 means a key or the region is wrong.

### Step 4: Read the traces

In Langfuse open **Tracing**. You will see two traces named `quote-request`. Click each.

- **model.generate** is a generation. Open it: the system message, the user message, the reply, the model name and the token counts.
- **calculate_estimate** is a tool call. Plain code, so the price is the same every time.
- **scope_check** is the check. On the failing trace it is red, with the reason.
- The failing trace's **validate_format** step is NOT red. The format was fine. The mistake was in what was left out.

## Your turn

1. Add a fifth step to `src/agent.js` called `check_discount`: if the customer asks for a discount over 10%, make the trace fail with a clear message. Copy the shape of the `scope_check` step.
2. Write a request that makes the agent fail in a way the scope check does not catch. What check would catch it?
3. Point this at your own tool: wrap one step of something you use in `trace.step(...)` and look at it in Langfuse.

## How the tracing works

It is in `src/tracing.js` and `src/agent.js`. Each step is wrapped in `trace.step(name, type, input, fn)`, which records when it started and stopped, what went in, and what came out. At the end the trace is saved to `traces/` and printed as a waterfall. Your connector adds one more thing: sending it to Langfuse over its OpenTelemetry endpoint.

## Using a real model (optional)

Add `AI_PROVIDER=openai` and `OPENAI_API_KEY=...` to `.env`. This costs a small amount per run and is not needed for the workshop.

## Tests

`npm test` checks the agent. After step 3, `npm run test:langfuse` checks the connector, including that your secret key never appears in what is sent.
