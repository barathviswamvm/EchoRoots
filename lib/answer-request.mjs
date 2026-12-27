// Keep the microphone disabled if the network stalls. Cancellation of the
// parent session also cancels both headers and response-body reads. No
// timeout is presented as evidence that a detail is absent.
export async function readQuestion(url, body, type, signal, limit = 12000) {
  signal.throwIfAborted();
  const local = new AbortController();
  const cancel = () => local.abort();
  signal.addEventListener("abort", cancel, { once: true });
  const timeout = setTimeout(cancel, limit);
  try {
    const response = await fetch(url, {
      method: "POST",
      signal: local.signal,
      headers: { "Content-Type": type, "x-echo-request": "story" },
      body,
    });
    const data = await response.json();
    local.signal.throwIfAborted();
    return { response, data };
  } catch {
    signal.throwIfAborted();
    throw Error("Search failed. Please try again.");
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener("abort", cancel);
  }
}

export function requestAnswer(payload, signal) {
  return readQuestion(
    "/api/ask",
    JSON.stringify(payload),
    "application/json",
    signal,
  );
}
