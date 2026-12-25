// The 0.0.42 SDK logs signed, per-call URLs and raw frames on parse failures.
// Suppress these diagnostics at bundle time, without changing window.console.
module.exports = function voicePrivacy(source) {
  return source.replace(/console\.(log|error)\("(?:\[SDK\] (?:Got signed URL|Final WebSocket URL|Fetching signed URL from)|Raw message):", \w+\);/g, "void 0;");
};
