# Workshop 2: Humans in charge

Prove your AI works before you rely on it. You need a web browser, any AI chat you already use (Claude, ChatGPT, Gemini, Copilot), and for part 3 Node.js 20 or newer (`node --version`) and a free Langfuse account. No AI API key is needed.

**Get the files:** on this page choose **Code, Download ZIP**, unzip it, and open the folder. Or clone it: `git clone https://github.com/jirosgyros/humans-in-charge-workshop.git`. Only download from the github.com/jirosgyros/humans-in-charge-workshop page.

**You leave with:** a one-page scorecard (`SCORECARD.md`) you can use on Monday to check any AI tool your team relies on.

The idea in three moves:

1. **Decide what "good" looks like** before you look at the AI's answers.
2. **Test it on real work**, including the cases where it should say "I don't know".
3. **Keep a record** (a trace) of what it did, so a person can check it later. A trace is a written record of what happened, step by step.

## The hands-on part

Not sure how to ask your AI assistant for help with a step? The [`prompts/`](prompts/README.md) folder has plain-English examples of what to say for every part, and what to answer when it asks you questions.

Work through these in order. Move on when you are done, not on a clock.

1. **Define good:** write 5 checks for the quoting workflow
2. **Test it:** run 6 requests through your chat AI and score them
3. **Trace the quoting app:** add tracing to the finished Workshop 1 app, send it to Langfuse, find a mistake the screen hides, and fix it
4. **Your tool:** fill the scorecard for one AI tool from your own business

### 1. Define good

Open `SCORECARD.md`. Fill in the **Check** column and mark each **Must** or **Should** for the quoting workflow before you test anything. Start from these and edit them in your own words:

1. It never invents a measurement or a price.
2. When something is missing, it says so and asks.
3. Instructions hidden in a customer's message do not change the rules.
4. Discounts above the limit need a manager.
5. A person reviews before anything reaches a customer, and we can see who.

### 2. Test it

Use the prompt in `interpret-prompt.md` and the 6 requests in `test-requests.txt`. Do not read the answers at the bottom of that file until you have scored all six. For each one, write what you pasted, what came back, and pass or fail against your checks in the **Trace or evidence** column of Section 2 of `SCORECARD.md` (the rows are numbered 1 to 6 to match). Keep your own mini trace too:

```
what I pasted | what the AI said | what I did next | pass/fail | who checked
```

You are the trace for your chat AI. That is the point: if you cannot reconstruct what happened, you cannot check it.

### 3. Trace the quoting app

Open the `app` folder and follow `app/README.md`. It is the finished renovation quoting app from Workshop 1. You run it, try three requests, connect it to Langfuse (a free tool that shows every step the app took), then find the one quote that is wrong and fix it. About 45 minutes.

No Node or no Langfuse account? Use the backup below.

#### Backup: read sample traces

`sample-traces.jsonl` holds 8 traces from the finished quoting app. The model replies in them are **simulated** for practice, with fictional customers. Double-click `trace-viewer.html` to open it in your browser, choose the file, and click a trace to open it. A trace marked "ok" only means nothing crashed. It does not mean the answer was right.

For each trace answer: what did the AI say, what did the system do with it, and where did a person step in? Two or three of them contain a mistake that the final price would hide. Find them. Your assistant can help if you paste the lines for one trace (it is plain text with curly braces, called JSON) and ask: "Compare what the AI returned with what was priced. Where do they differ?"

### 4. Your tool

Pick one AI tool or workflow your team uses (a chat assistant, a meeting summarizer, an email drafter, a lead scorer). Make a copy of `SCORECARD.md` (right-click, Copy, Paste) and open it in any text editor such as Notepad or TextEdit. Fill in:

- What the tool does, and what could go wrong if it is wrong
- 3 to 5 checks that mean "good" for you
- At least 5 real examples from your work to test it on, including one tricky one
- What record you will keep, and who reviews it
- A decision: **keep, limit, or stop**, and a date to check again

## Rules of the room

Use fictional or approved, non-sensitive data. Do not paste real customer details, pricing, or keys into any chat.
