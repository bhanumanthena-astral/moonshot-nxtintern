/** Pure rules for the Home notice carousel. */
export const SLIDE_MS = 5000;
export type CarouselMode = "open" | "min" | "closed";
export const nextIndex = (i: number, n: number) => (n <= 0 ? 0 : (i + 1) % n);
export const prevIndex = (i: number, n: number) => (n <= 0 ? 0 : (i - 1 + n) % n);
/** Closed stays closed only until a newer notice arrives. */
export const effectiveMode = (mode: CarouselMode, closedAtNewest: string | null, newestId: string | null): CarouselMode =>
  mode === "closed" && closedAtNewest !== newestId ? "open" : mode;
