# The quote agent, and how to trace it

A small finished agent. It reads a customer's renovation request, works out the scope, prices it, then checks its own work. It never sends anything to a customer. A person reviews every draft.

It already keeps a trace of every run on your computer. In the workshop you connect it to Langfuse, a free tool that shows traces as a clickable timeline. Nothing about Langfuse is set up in this folder yet. That is your job.

## Step 1: Run it (2 minutes, no account)

You need Node.js 20 or newer (check with `node --version`). Nothing else to install.

```
node serve.js
```

Open http://localhost:3100. Click **Example 1**, run it, then **Example 2**, run it. Each gives you a draft price. (Prefer the terminal? `node run.js` runs both.)

Look at the two quotes. Both look fine. One of them is wrong, and nothing on this screen tells you which. That is the problem tracing solves. The AI here is simulated, so you need no key. It is deliberately imperfect, like a real one.

Try your own request too, for example: "Bathroom, 60 sq ft. Replace the vanity and tile."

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

4. In the same file, under the line that says `WORKSHOP STEP 3`, add:

```js
  console.log((await sendToLangfuse(trace)).detail);
```

5. Restart `node serve.js` and run both examples again. The terminal where it runs now prints "Sent to ..." for each run, or tells you what went wrong. A message about a 401 means a key or the region is wrong.

### Step 4: Read the traces

In Langfuse open **Tracing**. You will see two traces named `quote-request`. Click each. One passed. One failed, and this is the first place you can tell.

- **model.generate** is a generation. Open it: the system message, the user message, the reply, the model name and the token counts.
- **calculate_estimate** is a tool call. Plain code, so the price is the same every time.
- **scope_check** is the check. On the failing trace it is red, with the reason.
- The failing trace's **validate_format** step is NOT red. The format was fine. The mistake was in what was left out.

## Your turn

1. Add a fifth step to `src/agent.js` called `check_discount`: if the customer asks for a discount over 10%, make the trace fail with a clear message. Copy the shape of the `scope_check` step.
2. Write a request that makes the agent fail in a way the scope check does not catch. What check would catch it?
3. Point this at your own tool: wrap one step of something you use in `trace.step(...)` and look at it in Langfuse.

## How the tracing works

It is in `src/tracing.js` and `src/agent.js`. Each step is wrapped in `trace.step(name, type, input, fn)`, which records when it started and stopped, what went in, and what came out. At the end the trace is kept in `traces/`. Your connector adds one more thing: sending it to Langfuse over its OpenTelemetry endpoint.

## Using a real model (optional)

Add `AI_PROVIDER=openai` and `OPENAI_API_KEY=...` to `.env`. This costs a small amount per run and is not needed for the workshop.

## Tests

`npm test` checks the agent. After step 3, `npm run test:langfuse` checks the connector, including that your secret key never appears in what is sent.
