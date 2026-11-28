// Minimal IndexedDB wrapper — all projects, user materials and templates live on the device.
const NAME = 'asad-decor-studio';
const STORES = ['projects', 'materials', 'templates'];
let dbp: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (!dbp) {
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(NAME, 1);
      r.onupgradeneeded = () => { for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  return dbp;
}
const wrap = <T>(req: IDBRequest<T>) => new Promise<T>((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });

export const db = {
  async all<T>(store: string): Promise<T[]> { const d = await open(); return wrap(d.transaction(store).objectStore(store).getAll() as IDBRequest<T[]>); },
  async get<T>(store: string, id: string): Promise<T | undefined> { const d = await open(); return wrap(d.transaction(store).objectStore(store).get(id) as IDBRequest<T | undefined>); },
  async put(store: string, val: unknown): Promise<void> { const d = await open(); await wrap(d.transaction(store, 'readwrite').objectStore(store).put(val)); },
  async del(store: string, id: string): Promise<void> { const d = await open(); await wrap(d.transaction(store, 'readwrite').objectStore(store).delete(id)); },
};
