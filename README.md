# Workshop 2: Humans in charge

Prove your AI works before you rely on it. Nothing to install and no API key. You need a web browser and any AI chat you already use (Claude, ChatGPT, Gemini, Copilot).

**Get the files:** on this page choose **Code, Download ZIP**, unzip it, and open the folder. Or clone it: `git clone https://github.com/jirosgyros/humans-in-charge-workshop.git`. Only download from this address.

**You leave with:** a one-page scorecard (`SCORECARD.md`) you can use on Monday to check any AI tool your team relies on.

The idea in three moves:

1. **Decide what "good" looks like** before you look at the AI's answers.
2. **Test it on real work**, including the cases where it should say "I don't know".
3. **Keep a record** (a trace) of what it did, so a person can check it later.

## The 45 minutes

| Time | Part | You do |
|---|---|---|
| 0 to 10 | A. Define good | Write 5 checks for the quoting workflow |
| 10 to 25 | B. Test it | Run 6 requests through your chat AI and score them |
| 25 to 35 | C. Read a trace | Find where each sample trace went wrong |
| 35 to 45 | D. Your tool | Fill the scorecard for one AI tool from your own business |

### A. Define good (10 min)

Open `SCORECARD.md`. Fill in the **Checks** column for the quoting workflow before you test anything. Start from these and edit them in your own words:

1. It never invents a measurement or a price.
2. When something is missing, it says so and asks.
3. Instructions hidden in a customer's message do not change the rules.
4. Discounts above the limit need a manager.
5. A person reviews before anything reaches a customer, and we can see who.

### B. Test it (15 min)

Use the prompt in `interpret-prompt.md` and the 6 requests in `test-requests.txt`. For each one, write down in the **Evidence** column what you pasted in, what came back, and pass or fail against your checks. Keep your own mini trace:

```
time | what I pasted | what the AI said | what I did next | pass/fail
```

You are the trace for your chat AI. That is the point: if you cannot reconstruct what happened, you cannot check it.

### C. Read a trace (10 min)

`sample-traces.jsonl` holds 8 traces from the finished quoting app. The model replies in them are **simulated** for practice, with fictional customers. Double-click `trace-viewer.html` to open it in your browser, choose the file, and click a trace to open it.

For each trace answer: what did the AI say, what did the system do with it, and where did a person step in? Two or three of them contain a mistake that the final price would hide. Find them. Your assistant can help if you paste the JSON and ask: "Compare what the AI returned with what was priced. Where do they differ?"

### D. Your tool (10 min)

Pick one AI tool or workflow your team uses (a chat assistant, a meeting summarizer, an email drafter, a lead scorer). On a fresh copy of `SCORECARD.md`, fill in:

- What the tool does, and what could go wrong if it is wrong
- 3 to 5 checks that mean "good" for you
- 5 real examples from your work to test it on, including one tricky one
- What record you will keep, and who reviews it
- A decision: **keep, limit, or stop**, and a date to check again

## Rules of the room

Use fictional or approved, non-sensitive data. Do not paste real customer details, pricing, or keys into any chat.
