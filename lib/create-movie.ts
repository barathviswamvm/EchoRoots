export function createMovie(
  canvas: HTMLCanvasElement,
  context: AudioContext,
  stream: MediaStream,
  type: string,
  signal: AbortSignal,
  draw: (t: number) => void,
  update: (percent: number) => void,
  duration: number,
  base: number,
) {
  return new Promise<Blob>((resolve, reject) => {
    const recorder = new MediaRecorder(stream, {
      mimeType: type,
      videoBitsPerSecond: 3600000,
      audioBitsPerSecond: 128000,
    });
    const parts: Blob[] = [];
    let id = 0;
    const stop = () => {
      window.clearInterval(id);
      signal.removeEventListener("abort", stop);
      if (recorder.state !== "inactive") recorder.stop();
    };
    recorder.ondataavailable = (e) => {
      if (e.data.size) parts.push(e.data);
    };
    recorder.onerror = () => {
      stop();
      reject(Error("Recording failed. Try another browser or a shorter note."));
    };
    recorder.onstop = () => {
      const result = new Blob(parts, { type: type.split(";")[0] });
      if (signal.aborted || !result.size) reject(Error("Video canceled."));
      else resolve(result);
    };
    draw(0);
    if (
      !canvas.width ||
      !stream.getAudioTracks().length ||
      !stream.getVideoTracks().length
    )
      throw Error("This browser could not include audio and video.");
    recorder.start();
    signal.addEventListener("abort", stop, { once: true });
    // Use the same clock for the drawing and original audio so long renders stay in sync.
    id = window.setInterval(() => {
      const elapsed = Math.max(0, context.currentTime - base);
      if (context.state !== "running") {
        stop();
        reject(Error("Audio was paused. Keep the app open and try again."));
        return;
      }
      draw(elapsed);
      update(Math.min(100, Math.floor((elapsed / duration) * 100)));
      if (elapsed >= duration) stop();
    }, 1000 / 24);
  });
}
