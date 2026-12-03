# Quote Desk

The renovation quoting app from Workshop 1, finished. The AI reads a customer's request and suggests a scope, plain code prices it from a rate sheet, and a person reviews the draft. Nothing is ever sent to a customer.

In Workshop 2 you add tracing to this app, send the traces to Langfuse (a free tool), and use them to find and fix a mistake you cannot see on the screen.

## Step 1: Run it and try three requests (5 minutes)

You need Node.js 20 or newer (`node --version`). Nothing to install.

```
npm start
```

Open http://localhost:3000. It uses a simulated AI by default, so it needs no key and costs nothing. The pill at the top says which AI is active.

Click each example, then **Prepare quote**: **Complete bathroom**, **Kitchen, few details**, **Kitchen floor**. Read the customer's words, then read each quote.

Is each quote right? Check every one against what the customer asked for. You will not be able to tell everything from this screen. That is the point of tracing.

## Step 2: Get a free Langfuse account (10 minutes)

1. Sign up free at https://cloud.langfuse.com (EU) or https://us.cloud.langfuse.com (US). Create an organization and a project.
2. In the project open **Settings, API Keys, Create new API key**. Copy both keys. The secret key is shown once.
3. In this folder create a file named `.env` (plain text) with your keys. If you signed up on the US site, use the US host.

```
LANGFUSE_PUBLIC_KEY=pk-lf-...
LANGFUSE_SECRET_KEY=sk-lf-...
LANGFUSE_HOST=https://cloud.langfuse.com
```

Keep your keys private. Never paste them into chat, email or a screenshot. `.env` is ignored by git.

## Step 3: Add tracing (10 minutes)

The `workshop-steps` folder holds the tracing code. Read each file, then copy them in:

| Copy this | To here | What it does |
|---|---|---|
| `workshop-steps/tracing.js` | `src/tracing.js` | Records each step: when it ran, what went in, what came out |
| `workshop-steps/langfuse.js` | `src/langfuse.js` | Sends the finished trace to Langfuse (about 50 lines, no library) |
| `workshop-steps/ai.js` | `src/ai.js` (replace) | The AI step, now recording every turn and every tool call |
| `workshop-steps/server.js` | `server.js` (replace) | The "Prepare quote" request, now one trace with a span per step |

Prefer to work with your AI coding assistant? Say what you want in plain English: there is an example in [`../prompts/04-add-tracing.md`](../prompts/04-add-tracing.md). The exact step-by-step prompt in `prompts/add-tracing.md` also works. Either way, review what it changes.

Restart the app (`npm start`). The terminal prints a `[trace]` line after each quote: "Sent to ..." or what went wrong. A message about 401 means a key or the region is wrong.

## Step 4: Read the traces (15 minutes)

Run the three requests again. In Langfuse open **Tracing** and click each trace.

- **model.generate** is one turn of the AI. There are usually three: it asks for the price sheet, asks for an estimate, then writes a note. Open one: the messages it was given (system, user, and what came back from tools), the assistant's reply, the model and the tokens. A reply can be a request to call tools.
- **validate_format** checks the AI's reply is something the app can act on: a tool call or a final note.
- **tool: get_rate_sheet** is the AI asking for the price sheet. Open it to see every rate that came back.
- **validate_tool_args** checks the AI's arguments before anything is priced.
- **tool: calculate_estimate** is plain code pricing the quote with the arguments **the AI chose**. The input is the AI's decision (project, area, and which extras it said yes or no to). The output is the lines and the total.
- **human_review** records that a person has to review the quote. Nothing is approved or sent automatically.

Questions for each trace:
1. What did the customer ask for?
2. What did the AI say it found?
3. What did the quote include?
4. Do they agree?

One of the three is wrong, and the screen did not tell you. Find it.

## Step 5: Fix it and prove it (10 minutes)

Look at where the AI's answer first went wrong. The AI follows the instructions in `SYSTEM_PROMPT` in `src/ai.js`. Change those instructions so the AI gets it right, restart, and run the same request again.

Then open both traces in Langfuse side by side. What changed in the AI's reply? What changed in the quote? This is how you check a fix instead of hoping.

## Stretch

- Add a check that compares the customer's words with the AI's scope, so a mistake like this is flagged on the screen next time.
- Write a request of your own that the AI gets wrong. Trace it.
- Trace one step of a tool you use in your own work.

## Files

| Piece | Where |
|---|---|
| The AI: works in turns and calls tools (simulated, your own Claude session, OpenAI, Anthropic or Gemini) | `src/ai.js` |
| Pricing | `src/pricing.js`, `src/rate-card.js` |
| Pricing sheet upload (CSV) | `public/rate-card-csv.js`, template in `data/` |
| The page | `public/` |
| Server | `server.js` |

`npm test` runs the checks.

## Use a real model (optional)

Copy `.env.example` to `.env`, uncomment one provider and add its key. Or set `AI_PROVIDER=claude` to use your own signed-in Claude Code session: a real model with real token counts and no API credits (the `claude` command must be installed). A real model may get the kitchen-floor request right on its own, so the planted mistake belongs to the simulated AI. Keys stay on the server. API usage may cost extra, and a chat subscription does not always include API access. The simulated AI is in `src/simulated-model.js` and is not part of the lesson.

## Honest limits

A training prototype. Fictional company and rates. Rates sent from the browser are fine for a workshop but not for production. Pricing needs verification, a site visit and contractor approval.
