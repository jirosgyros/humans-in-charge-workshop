// What happens to a trace when a run finishes. Both the terminal runner and the web app call this.
// Today it only saves the trace on your computer. In the workshop you add Langfuse here (README, step 3).
export async function publish(trace) {
  await trace.saveLocal();
  // WORKSHOP STEP 3: send the trace to Langfuse here.
  return 'Saved on this computer only. Langfuse is not connected yet.';
}
