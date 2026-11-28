const DB_NAME = "trailbook-offline";
const DB_VERSION = 2;
const MUTATION_STORE = "mutation_queue";
const VIEW_CACHE_STORE = "view_cache";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(MUTATION_STORE)) {
        db.createObjectStore(MUTATION_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(VIEW_CACHE_STORE)) {
        db.createObjectStore(VIEW_CACHE_STORE, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function runTransaction<T>(
  storeName: string,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const request = run(store);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        tx.oncomplete = () => db.close();
      }),
  );
}

/** Thin promise wrapper around the two object stores this app needs — no
 * general-purpose IndexedDB abstraction, since this is the only
 * client-side data that genuinely needs deliberate, explicit storage:
 * the offline mutation queue, and a small per-route view cache (see
 * DECISIONS.md M7-01, M7-04). */
export const mutationQueueStore = {
  put<T>(record: T): Promise<void> {
    return runTransaction(MUTATION_STORE, "readwrite", (store) => store.put(record)).then(
      () => undefined,
    );
  },
  delete(id: string): Promise<void> {
    return runTransaction(MUTATION_STORE, "readwrite", (store) => store.delete(id)).then(
      () => undefined,
    );
  },
  getAll<T>(): Promise<T[]> {
    return runTransaction(MUTATION_STORE, "readonly", (store) => store.getAll());
  },
};

export const viewCacheStore = {
  put<T>(record: T): Promise<void> {
    return runTransaction(VIEW_CACHE_STORE, "readwrite", (store) =>
      store.put(record),
    ).then(() => undefined);
  },
  get<T>(key: string): Promise<T | undefined> {
    return runTransaction(VIEW_CACHE_STORE, "readonly", (store) => store.get(key));
  },
};
