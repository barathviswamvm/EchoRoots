// Re-sample locally so Safari's MP4 and Chrome's WebM take the same path.
export async function wave(file: Blob) {
  if (file.size > 8 * 1024 * 1024) throw Error("Choose a clip under 8 MB.");
  const decoder = new OfflineAudioContext(1, 16000, 16000);
  const src = await decoder
    .decodeAudioData(await file.arrayBuffer())
    .catch(() => {
      throw Error("Cannot open this recording. Try a WAV, M4A or MP3 file.");
    });
  if (src.duration > 25.2 || src.duration < 0.5)
    throw Error("Please choose a recording between 0.5 and 25 seconds.");
  const n = Math.min(src.length, 400000),
    b = new ArrayBuffer(44 + 2 * n),
    v = new DataView(b);
  const label = (at: number, s: string) =>
    [...s].forEach((x, i) => v.setUint8(at + i, x.charCodeAt(0)));
  label(0, "RIFF");
  v.setUint32(4, b.byteLength - 8, true);
  label(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 16000, true);
  v.setUint32(28, 32000, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  label(36, "data");
  v.setUint32(40, n * 2, true);
  const channels = Array.from({ length: src.numberOfChannels }, (_, i) =>
    src.getChannelData(i),
  );
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const sample =
      channels.reduce((total, c) => total + c[i], 0) / channels.length;
    peak = Math.max(peak, Math.abs(sample));
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
  }
  if (peak < 0.002)
    throw Error("That recording sounds silent. Please try again.");
  return new Blob([b], { type: "audio/wav" });
}
