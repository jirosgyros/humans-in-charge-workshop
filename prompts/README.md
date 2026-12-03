# Talking to your AI assistant: Workshop 2

You do not need to write code or use special wording. Say what you want the way you would brief a colleague: the goal, what you are worried about, and what you want to see at the end. The examples below show the idea. Change them to fit you.

Three habits make these work:

1. **Say what you want to see, not how to build it.** "I want to open a trace and see what the AI was asked and what it said" works better than naming files or libraries.
2. **Ask for a plan first when it matters.** "Tell me your plan before you change anything" gives you a chance to say no.
3. **Make it prove it.** "Run the tests and show me the real output" and "tell me honestly what you changed" keep the work checkable. A confident answer is not evidence.

| Part of the workshop | Say this | File |
|---|---|---|
| Get Quote Desk running | Start it and explain it in plain words | [`01-get-it-running.md`](01-get-it-running.md) |
| 1. Define good | Help me write 5 checks before I test | [`02-define-good.md`](02-define-good.md) |
| 2. Test it | Keep my mini trace while I score | [`03-test-the-ai.md`](03-test-the-ai.md) |
| 3. Trace the app | Record every quote so I can see each step | [`04-add-tracing.md`](04-add-tracing.md) |
| 3. Find the mistake | Compare what was asked, found and priced | [`05-find-the-mistake.md`](05-find-the-mistake.md) |
| 3. Fix it and prove it | Smallest change, then show me before and after | [`06-fix-and-prove.md`](06-fix-and-prove.md) |
| 4. Your tool | Fill the scorecard for something I use | [`07-score-my-own-tool.md`](07-score-my-own-tool.md) |

## When your assistant asks you questions

| It asks | You say |
|---|---|
| Which AI should the app use? Do I need an API key? | The simulated AI that comes with the app. No key. The app does not need a real model for this workshop. |
| Which tracing tool? | Langfuse, the free cloud account I made. My keys are in the `.env` file in the app folder. |
| Which region? | The one I signed up on: Europe is `https://cloud.langfuse.com`, US is `https://us.cloud.langfuse.com`. |
| Can I install a library for it? | No. Keep it simple, no new packages. |
| Can traces include customer details? | Fake customers only, so the customer's request can go in the trace. Keys and secrets never do. |
| How much did the AI use (tokens)? | The simulated AI doesn't report it, so an estimate is fine as long as it's labeled an estimate. |
| Should the steps sit under a parent step? | Yes, one overall step for the quote request, with every step below it. One trace per quote, and each quote in its own session. |
| What if Langfuse is unreachable? | The quote must still work. Print one short line in the terminal and carry on. |
| Should I fix the quote problem now? | Not yet. First show me where it went wrong. |

## If it goes off track

- "Slow down. Only do this step."
- "Don't install anything. Keep it plain."
- "You said it works. Run it and show me the real output."
- "That's a bigger change than I wanted. Undo it and make the smallest change that works."
- "Explain that in plain English, like I'm new to this."
