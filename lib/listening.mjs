// The microphone is sampled every 50 ms. Require sustained voice activity
// before treating a pause as the end of a question.
export function detectPause() {
  let voiced = 0,
    lastSound = 0;
  return (elapsed, rms) => {
    if (rms > 0.012) {
      voiced++;
      lastSound = elapsed;
    }
    if (voiced < 3) return elapsed >= 7000 ? "quiet" : "listen";
    return elapsed - lastSound >= 1450 || elapsed >= 20000
      ? "finish"
      : "listen";
  };
}

// Match whole commands so a question such as "Where did they stop?" is safe.
export function endCommand(text) {
  return /^(?:please )?(?:stop|cancel|stop listening|end (?:the )?conversation|goodbye|that's all)(?: please)?$/.test(
    text
      .toLowerCase()
      .replace(/’/g, "'")
      .replace(/[,.!?]/g, "")
      .trim()
      .replace(/\s+/g, " "),
  );
}
