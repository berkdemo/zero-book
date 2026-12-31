/** Lesson videos an instructor adds on this machine. They live in the browser's own store, one per lesson, and are never sent anywhere. */
export interface CoachVideo {
  lessonId: string;
  coach: string;
  file: Blob;
}

function store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
  return new Promise((ok, no) => {
    const open = indexedDB.open("zerobook-videos", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("videos", { keyPath: "lessonId" });
    open.onsuccess = () => ok(open.result.transaction("videos", mode).objectStore("videos"));
    open.onerror = () => no(open.error);
  });
}

const settle = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((ok, no) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });

export const videoFor = async (lessonId: string): Promise<CoachVideo | undefined> => settle<CoachVideo | undefined>((await store("readonly")).get(lessonId));
export const videoIds = async (): Promise<string[]> => (await settle((await store("readonly")).getAllKeys())) as string[];
export const keepVideo = async (v: CoachVideo): Promise<void> => void (await settle((await store("readwrite")).put(v)));
export const dropVideo = async (lessonId: string): Promise<void> => void (await settle((await store("readwrite")).delete(lessonId)));
