# 3. Fix it and prove it (10 minutes)

**Say something like this:**

```text
We found where the AI got a request wrong. I want the smallest fix that makes it get this kind of request right without breaking the others. The AI follows the instructions in SYSTEM_PROMPT in src/ai.js.

First show me what you'd change and why, in plain English, and wait for my OK. Then make the change, restart, and run the same request again. Run all the tests too.

Then help me compare the before and after: open the two traces and tell me what changed in the AI's reply and what changed in the quote. I want evidence that the fix worked, not just a promise. Finally, tell me one other kind of request that this fix might have made worse, and how we would check.
```

**What you should see:** a small change, a corrected quote, and two traces side by side that show the difference. If the assistant says "it's fixed" without showing you the second trace, answer: "Show me the new trace."

**Stretch:** ask for a check that compares the customer's words with the AI's scope, so the next mistake like this is flagged on the screen.
