# 3. Fix it and prove it (10 minutes)

**Say something like this:**

```text
We found where the AI got a request wrong. I want the smallest fix that makes it get this kind of request right without breaking the others. The AI follows the instructions in SYSTEM_PROMPT in src/ai.js.

First show me what you'd change and why, in plain English, and wait for my OK. Then make the change, restart, and run the request that went wrong again (tell me which one you mean). Run the other example requests and all the tests too, so we know nothing else changed.

Then help me compare the before and after. If you can't open Langfuse, show me the AI's reply and the quote before and after. If I paste you the new trace, compare the two and tell me what changed in the AI's reply and what changed in the quote. I want evidence that the fix worked, not just a promise. Finally, tell me one other kind of request that this fix might have made worse, and how we would check.
```

**What you should see:** a small change, a corrected quote, and two traces side by side that show the difference. If the assistant says "it's fixed" without showing you the second trace, answer: "Show me the new trace."

**Stretch:** ask for a check that compares the customer's words with the AI's scope, so the next mistake like this is flagged on the screen.
