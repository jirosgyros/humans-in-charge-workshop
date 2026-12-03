# Prompt: add tracing to Quote Desk

Paste this into your AI coding assistant with this folder open. Review every change it makes.

```text
This is a dependency-free Node.js app (Quote Desk). Keep that. Do not add packages, frameworks or a database.

Add tracing so each "Prepare quote" request (POST /api/prepare in server.js) produces ONE trace. The AI step in src/ai.js (runQuoteAgent) is a small agent: it works in turns, and the model can ask for tools. Record the real conversation, in this order, as children of one root step:
  - model.generate (type generation), once per model turn: the full message list so far as input (system, user, assistant tool_calls, tool results), the assistant message as output (content, or tool_calls with name and JSON arguments), the model name, and input/output/total token counts
  - validate_format (type guardrail), after each model turn: the reply checked for shape
  - tool: get_rate_sheet (type tool): the arguments in, the rates out
  - validate_tool_args (type guardrail), before the estimate: whether the arguments the AI chose are valid (warning level if not)
  - tool: calculate_estimate (type tool): the arguments the AI chose as input, the lines and total as output
  - human_review (type guardrail), last: the quote is preliminary, approved false and sent_to_customer false (or, if information was missing, that it is not ready)
Put every quote request in its own Langfuse session (langfuse.session.id).

Send each finished trace to Langfuse using its OpenTelemetry endpoint: POST {LANGFUSE_HOST}/api/public/otel/v1/traces with OTLP JSON, Basic auth built from LANGFUSE_PUBLIC_KEY and LANGFUSE_SECRET_KEY, and the header x-langfuse-ingestion-version: 4. Use Langfuse attribute names such as langfuse.observation.type, langfuse.observation.input, langfuse.observation.output, langfuse.observation.model.name and langfuse.observation.usage_details. Check the current Langfuse OpenTelemetry documentation first.

Rules: read the keys from .env on the server only. Never put keys, or anything that looks like a key, in a trace. If Langfuse is unreachable or the keys are wrong, the quote must still work: print one plain line to the terminal and carry on. Do not log customer data to the terminal. Make the smallest change that works, run npm test, and tell me what you changed.
```
