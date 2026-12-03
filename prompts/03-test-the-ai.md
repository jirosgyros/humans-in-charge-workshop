# 2. Test it (20 minutes)

Here the AI being tested is the chat assistant you already use. You are the checker.

**Say something like this:**

```text
I'm going to test how an AI handles customer requests, using the prompt in interpret-prompt.md and the six requests in test-requests.txt. I'll paste each request and the AI's answer to you, and I'll tell you whether it passed against my checks in SCORECARD.md.

Please act as my record keeper, not my judge. For each test add a row to a mini trace: what I pasted, what the AI said, what I did next, pass or fail, and who checked. Don't tell me what the right answers are and don't score for me. If I say pass or fail, ask me which of my checks it was against, so I'm not just going on a feeling.

At the end, tell me which check failed most often, and which request was the hardest.
```

**What you should see:** a tidy table you can reuse on Monday, and a short summary of where the AI was weakest. Do not read the answers at the bottom of `test-requests.txt` until you have scored all six.
