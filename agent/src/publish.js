// What happens to a trace when a run ends. Both the terminal runner and the web app call this.
// Today it only keeps a copy on your computer. In the workshop you send it to Langfuse from here (README, step 3).
export async function publish(trace) {
  await trace.saveLocal();
  // WORKSHOP STEP 3: send the trace to Langfuse here.
}
