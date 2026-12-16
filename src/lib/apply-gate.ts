import { useSyncExternalStore } from "react";
import type { Missing } from "@/lib/story";

let open: Missing[] | null = null;
const subs = new Set<() => void>();
export const applyGate = {
  show: (m: Missing[]) => { open = m; subs.forEach((f) => f()); },
  close: () => { open = null; subs.forEach((f) => f()); },
};
export const useApplyGate = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => open, () => null);
