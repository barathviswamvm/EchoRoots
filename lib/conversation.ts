export type Reference = { question: string; source: number; first: number };

// Playback must finish (including the device's output latency) before the
// next recorder is created. Pausing the context also pauses this promise.
export async function playReply(
  context: AudioContext,
  clip: Blob,
  signal: AbortSignal,
) {
  const decoded = await context.decodeAudioData(await clip.arrayBuffer());
  signal.throwIfAborted();
  if (context.state !== "running")
    throw Error("Playback paused. Tap Play excerpt to listen.");
  const node = context.createBufferSource();
  node.buffer = decoded;
  node.connect(context.destination);
  await new Promise<void>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>;
    function cleanup() {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      node.onended = null;
      node.disconnect();
    }
    function cancel() {
      cleanup();
      node.stop();
      reject(signal.reason);
    }
    signal.addEventListener("abort", cancel, { once: true });
    node.onended = () => {
      timer = setTimeout(
        () => {
          cleanup();
          resolve();
        },
        350 + 1000 * (context.outputLatency || 0),
      );
    };
    node.start();
  });
}
