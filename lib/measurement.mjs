import { AsyncLocalStorage } from "node:async_hooks";
const scope = new AsyncLocalStorage();
export function measure(run, whole = "") {
  return scope.run([], async () => {
    const started = performance.now();
    const response = await run();
    if (!response.ok) return response;
    const items = whole
      ? [{ service: whole, ms: Math.round(performance.now() - started) }]
      : scope.getStore();
    if (items.length)
      response.headers.set("X-Walk-Operations", JSON.stringify(items));
    return response;
  });
}
export function elapsed(service, started) {
  scope
    .getStore()
    ?.push({ service, ms: Math.round(performance.now() - started) });
}
