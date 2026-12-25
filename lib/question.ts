import { wave } from "./audio";
import { detectPause } from "./listening.mjs";

export type MicStatus = { elapsed: number; level: number; finish: () => void };

// Keep microphone access scoped to a single question. Stop every track before
// decoding, uploading or playing any sound, including on permission races.
export async function captureQuestion(
  context: AudioContext,
  signal: AbortSignal,
  update: (status: MicStatus) => void,
) {
  const stream = await navigator.mediaDevices
    .getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    })
    .catch(() => {
      throw Error(
        "Couldn’t access the mic. Allow microphone access or type your question.",
      );
    });
  let timer: ReturnType<typeof setInterval> | undefined;
  let source: MediaStreamAudioSourceNode | undefined;
  try {
    signal.throwIfAborted();
    const recorder = new MediaRecorder(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    source = context.createMediaStreamSource(stream);
    source.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const detect = detectPause();
    const chunks: Blob[] = [];
    return await new Promise<Blob>((resolve, reject) => {
      const dispose = () => {
        clearInterval(timer);
        signal.removeEventListener("abort", cancel);
        if (recorder.state !== "inactive") recorder.stop();
      };
      const fail = (message: string) => {
        reject(Error(message));
        dispose();
      };
      const cancel = () => fail("Question cancelled.");
      const finish = () => {
        if (performance.now() - start < 550)
          return fail(
            "That was too short. Say your question or type it below.",
          );
        dispose();
      };
      signal.addEventListener("abort", cancel, { once: true });
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () =>
        fail("Couldn’t record. Try again or type your question.");
      stream.getAudioTracks()[0].onended = () =>
        fail("Microphone disconnected. Try again or type your question.");
      recorder.onstop = () => {
        dispose();
        resolve(new Blob(chunks, { type: recorder.mimeType }));
      };
      recorder.start();
      const start = performance.now();
      update({ elapsed: 0, level: 0, finish });
      timer = setInterval(() => {
        const elapsed = performance.now() - start;
        analyser.getFloatTimeDomainData(samples);
        let total = 0;
        for (const sample of samples) total += sample * sample;
        const rms = Math.sqrt(total / samples.length);
        const decision = detect(elapsed, rms);
        if (decision === "quiet")
          return fail(
            "I didn’t hear a question. Move closer to the mic or type it below.",
          );
        if (decision === "finish") return finish();
        update({
          elapsed: Math.floor(elapsed / 1000),
          level: Math.min(1, rms * 9),
          finish,
        });
      }, 50);
    });
  } finally {
    clearInterval(timer);
    source?.disconnect();
    stream.getTracks().forEach((track) => track.stop());
  }
}

export async function transcribeQuestion(blob: Blob, signal: AbortSignal) {
  const body = await wave(blob);
  signal.throwIfAborted();
  const response = await fetch("/api/transcribe?locale=en-IN", {
    method: "POST",
    body,
    signal,
    headers: { "Content-Type": "audio/wav", "x-echo-request": "story" },
  });
  const { transcript, error } = await response.json();
  if (!response.ok)
    throw Error(
      error || "Couldn’t transcribe. Try again or type your question.",
    );
  if (
    typeof transcript !== "string" ||
    !/[a-z]/i.test(transcript) ||
    transcript.trim().length < 2
  )
    throw Error("I didn’t catch that. Ask in English or type your question.");
  if (transcript.trim().length > 240)
    throw Error("Please ask a shorter question, up to 240 characters.");
  return transcript.trim();
}
