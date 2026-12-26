export type Memory = {
  id: string;
  created: number;
  speaker: string;
  title: string;
  transcript: string;
  translated: string;
  // Older notes stored English glosses, or Tamil when the source was English.
  translationLocale?: string;
  question: string;
  locale: string;
  clip?: Blob;
  words: { text: string; start: number; end: number }[];
  diary?: string;
  proof?: { service: string; ms: number }[];
  dub?: { audio: Blob; lang: string; ms?: number };
  replyTo?: string;
  relayStart?: number;
};
function archive<T>(action: (store: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open("echo-roots-v1", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore("stories", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result,
        tx = db.transaction("stories", "readwrite");
      const request = action(tx.objectStore("stories"));
      tx.oncomplete = () => {
        db.close();
        resolve(request.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export const list = () =>
  archive<Memory[]>((s) => s.getAll()).then((a) =>
    a.sort((x, y) => y.created - x.created),
  );
export const save = (memory: Memory) => archive((s) => s.put(memory));
export const remove = (id: string) => archive((s) => s.delete(id));
// An async export must never re-create a story deleted while it was processing.
export function updateDub(id: string, dub: Memory["dub"]) {
  return archive((s) => {
    const read = s.get(id);
    read.onsuccess = () => {
      if (!read.result) {
        s.transaction.abort();
        return;
      }
      const story = read.result as Memory;
      if (dub) story.dub = dub;
      else delete story.dub;
      s.put(story);
    };
    return read;
  });
}
