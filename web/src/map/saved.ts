// Map data saved on this device (#124), so the app does not download the whole
// campus again on every visit: opening the 3D view otherwise fetches about
// 16 MB of locations to use a few hundred. Entries are kept for a day; the
// source changes rarely, and it does not let the browser ask whether it has
// changed. What is read back is checked again by the map adapter like any
// other map data.
//
// Saving is an extra: where the browser has no IndexedDB, or refuses it (as
// some private modes do), the app downloads as before.
const DB = 'orion-map'
const STORE = 'saved'
export const MAX_AGE = 24 * 60 * 60 * 1000

type Entry = { savedAt: number; value: unknown }

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function run<T>(mode: IDBTransactionMode, use: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then((db) => new Promise<T>((resolve, reject) => {
    const request = use(db.transaction(STORE, mode).objectStore(STORE))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  }).finally(() => db.close()))
}

/** The value saved under `key` if it is younger than a day, else null. */
export async function readSaved(key: string, now = Date.now()): Promise<unknown> {
  if (typeof indexedDB === 'undefined') return null
  try {
    const entry = (await run('readonly', (store) => store.get(key))) as Entry | undefined
    return entry && now - entry.savedAt < MAX_AGE ? entry.value : null
  } catch {
    return null
  }
}

/** Saves a value under `key`; does nothing where the browser cannot save. */
export async function save(key: string, value: unknown, now = Date.now()): Promise<void> {
  if (typeof indexedDB === 'undefined') return
  try {
    const entry: Entry = { savedAt: now, value }
    await run('readwrite', (store) => store.put(entry, key))
  } catch {
    // Not saved: the next visit downloads again.
  }
}
