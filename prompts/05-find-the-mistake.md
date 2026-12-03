# 3. Find the mistake the screen hides (15 minutes)

One of the three quotes is wrong, and nothing on the screen says so.

**Say something like this:**

```text
In Quote Desk I ran the example customer requests. I think one of the quotes is wrong, but the screen doesn't show me why. I'm going to paste you each trace, one at a time (the details from Langfuse).

For each one, tell me in plain English: what did the customer ask for, what did the AI say it found, what did the quote actually include, and do those three agree? Compare the customer's words in the notes with what the AI step returned and what the pricing step used. Point to the exact place where they first stop agreeing. Don't fix anything and don't guess. If you can't tell from what I've pasted, tell me what else you need.
```

**What you should see:** for the right request, an explanation like "the customer asked for X, the AI said Y, so the quote left out Z". Check it yourself against the customer's actual words. The assistant can be wrong too.
