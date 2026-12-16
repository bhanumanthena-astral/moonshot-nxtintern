/** Uploaded material files, kept in this browser's IndexedDB (they're too big for localStorage) until the backend lands. */
import { frameHtml, type Material } from "./materials";

const DB = "ni-material-files";
const STORE = "files";

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB unavailable"));
  });
}
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const req = fn(d.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB request failed"));
  });
}

export const putMaterialFile = (id: string, html: string) => run("readwrite", (s) => s.put(html, id)).then(() => undefined);
export const deleteMaterialFile = (id: string) => run("readwrite", (s) => s.delete(id)).then(() => undefined);
const getMaterialFile = (id: string) => run<string | undefined>("readonly", (s) => s.get(id) as IDBRequest<string | undefined>);

/** The page to put in the frame: built-in files are fetched, uploaded ones read from this browser. */
export async function loadMaterial(m: Pick<Material, "id" | "file">, draft?: string): Promise<string> {
  if (draft !== undefined) return frameHtml(draft);
  if (m.file.url) {
    const r = await fetch(m.file.url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return frameHtml(await r.text());
  }
  const html = await getMaterialFile(m.id);
  if (html === undefined) throw new Error("missing");
  return frameHtml(html);
}
