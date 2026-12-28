export type FutureNote = {
  id: string;
  created: string;
  date: string;
  goal: number;
  audio: Blob;
};
const name = "amma-future-v1";
// One slot, held separately from all searchable and shared recordings.
// add() never overwrites an existing note, even from a second tab.
function slot(action: "read" | "store" | "erase", value?: FutureNote) {
  return new Promise<FutureNote | null>((resolve, reject) => {
    const open = indexedDB.open(name, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("self");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction(
          "self",
          action === "read" ? "readonly" : "readwrite",
        );
        const notes = tx.objectStore("self");
        const request = notes.get("note");
        let result: FutureNote | null = null;
        request.onsuccess = () => {
          result = request.result ?? null;
          if (action === "store" && value) {
            notes.add(value, "note");
            result = value;
          } else if (action === "erase" && result?.id === value?.id) {
            notes.delete("note");
            result = null;
          }
        };
        tx.onabort = () => reject(tx.error);
        tx.oncomplete = () => {
          if (action !== "read") {
            window.dispatchEvent(new Event(name));
            try {
              const channel = new BroadcastChannel(name);
              channel.postMessage("refresh");
              channel.close();
            } catch {}
          }
          resolve(result);
        };
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}
export const readNote = () => slot("read");
export const eraseNote = (value: FutureNote) => slot("erase", value);
export const putNote = (value: FutureNote) => slot("store", value);
export function watchNotes(refresh: () => void) {
  let channel: BroadcastChannel | undefined;
  try {
    channel = new BroadcastChannel(name);
    channel.onmessage = refresh;
  } catch {}
  window.addEventListener(name, refresh);
  window.addEventListener("pageshow", refresh);
  return () => {
    channel?.close();
    window.removeEventListener(name, refresh);
    window.removeEventListener("pageshow", refresh);
  };
}
