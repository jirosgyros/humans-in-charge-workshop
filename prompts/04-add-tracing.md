# 3. Trace the quoting app (10 to 15 minutes)

A trace is a written record of what the app did, step by step. You are asking for it in plain English.

**Say something like this:**

```text
Quote Desk is a small quoting app. When someone clicks "Prepare quote", the AI reads the customer's request, the app checks the answer, and plain code prices it. Right now all I can see is the final quote. I can't tell what the AI was actually asked, what it said, or what happened in between.

I want every "Prepare quote" recorded as a trace in Langfuse. I have a free account. I want to open a trace and see each step: what went to the AI and what it replied (with the model and how much it used), whether the reply was in the right shape, whether anything important was missing, and how the price was worked out. One trace per quote, with four steps: the AI call, the shape check, the missing-information check, and the pricing. If the AI is the simulated one, an estimate of how much it used is fine, but say it's an estimate.

Ground rules. Keep the app simple: no new packages or frameworks. My Langfuse keys are in the .env file and must stay on the server: never in the web page and never inside a trace. If Langfuse is unreachable or my keys are wrong, the quote must still work. Just print one short line in the terminal and carry on. Don't print customer details in the terminal.

Look up Langfuse's current documentation for how to send traces. If you can't look it up, tell me what you assumed. Tell me your plan before you change anything. Then make the smallest change that works, run the tests, and tell me honestly what you changed.
```

**What you should see:** a plan first (say yes if it matches the ground rules). Then restart the app, run the three example requests, and open **Tracing** in Langfuse. Each quote is one trace with four steps. If nothing shows up, the terminal line tells you why (a 401 usually means a key or the region is wrong). Tell your assistant exactly what you see.

If you would rather copy the finished files in yourself, `app/workshop-steps/` has them and `app/README.md` explains how.
