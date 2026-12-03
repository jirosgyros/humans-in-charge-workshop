# 3. Trace the quoting app (10 to 15 minutes)

A trace is a written record of what the app did, step by step. You are asking for it in plain English.

**Say something like this:**

```text
Quote Desk is a small quoting app. When someone clicks "Prepare quote", the AI reads the customer's request, the app checks the answer, and plain code prices it. Right now all I can see is the final quote. I can't tell what the AI was actually asked, what it said, or what happened in between.

I want every "Prepare quote" recorded as a trace in Langfuse. I have a free account. I want to open a trace and see each step: what went to the AI and what it replied (with the model and how much it used), whether the reply was in the right shape, and every tool the AI asked for with what it asked and what came back. The AI in this app works in turns and can call tools (it asks for the price sheet, then asks for an estimate), so I want each turn recorded as a real chat: the system message, my customer's message, the assistant's reply, any tool calls with their arguments, and the tool results. I want to see the arguments the AI chose when it asked for the estimate. At the end I want a note that a person still has to review it, and that nothing was approved or sent. One trace per quote, and each quote in its own Langfuse session. If the AI is the simulated one, an estimate of how much it used is fine, but say it's an estimate.

Ground rules. Keep the app simple: no new packages or frameworks. My Langfuse keys are in the .env file and must stay on the server: never in the web page and never inside a trace. If Langfuse is unreachable or my keys are wrong, the quote must still work. Just print one short line in the terminal and carry on. Don't print customer details in the terminal.

Look up Langfuse's current documentation for how to send traces. If you can't look it up, tell me what you assumed. Tell me your plan before you change anything. Then make the smallest change that works, run the tests, and tell me honestly what you changed.
```

**What you should see:** a plan first (say yes if it matches the ground rules). Then restart the app, run the three example requests, and open **Tracing** in Langfuse. Each quote is one trace: a few turns of the AI, the tool calls between them, and the checks. Open the estimate tool call and you see the exact arguments the AI chose. If nothing shows up, the terminal line tells you why (a 401 usually means a key or the region is wrong). Tell your assistant exactly what you see.

If you would rather copy the finished files in yourself, `app/workshop-steps/` has them and `app/README.md` explains how.
