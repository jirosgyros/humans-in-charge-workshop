# Prompt: add tracing to Quote Desk

Paste this into your AI coding assistant with this folder open. Review every change it makes.

```text
This is a dependency-free Node.js app (Quote Desk). Keep that. Do not add packages, frameworks or a database.

Add tracing so each "Prepare quote" request (POST /api/prepare in server.js) produces ONE trace with one span per step:
  - model.generate (type generation): the system prompt and the customer notes as messages in, the AI reply out, the model name, and input/output token counts
  - validate_format (type guardrail): the reply checked for shape
  - check_inputs (type guardrail): whether project type and area are present
  - calculate_estimate (type tool): the pricing inputs and the total

Send each finished trace to Langfuse using its OpenTelemetry endpoint: POST {LANGFUSE_HOST}/api/public/otel/v1/traces with OTLP JSON, Basic auth built from LANGFUSE_PUBLIC_KEY and LANGFUSE_SECRET_KEY, and the header x-langfuse-ingestion-version: 4. Use Langfuse attribute names such as langfuse.observation.type, langfuse.observation.input, langfuse.observation.output, langfuse.observation.model.name and langfuse.observation.usage_details. Check the current Langfuse OpenTelemetry documentation first.

Rules: read the keys from .env on the server only. Never put keys, or anything that looks like a key, in a trace. If Langfuse is unreachable or the keys are wrong, the quote must still work: print one plain line to the terminal and carry on. Do not log customer data to the terminal. Make the smallest change that works, run npm test, and tell me what you changed.
```
