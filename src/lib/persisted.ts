import { useSyncExternalStore } from "react";
import { parseStored } from "./brand-migration";

/** Tiny localStorage-backed store for demo data; replace with backend calls later. */
/** `migrate` runs once on the saved value when the page loads, e.g. to add items shipped after it was saved. */
export function createPersisted<T>(key: string, seed: T, migrate?: (saved: T) => T) {
  let state = seed;
  let loaded = false;
  const subs = new Set<() => void>();
  const load = () => {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const saved = parseStored<T>(key, raw);
      state = migrate ? migrate(saved) : saved;
      if (state !== saved) localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Storage blocked or the saved value is unreadable: keep the seed.
    }
  };
  const get = () => { load(); return state; };
  const set = (fn: (s: T) => T) => {
    state = fn(get());
    localStorage.setItem(key, JSON.stringify(state));
    subs.forEach((f) => f());
  };
  const reset = () => set(() => seed);
  const use = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, get, () => seed);
  return { get, set, use, reset };
}
