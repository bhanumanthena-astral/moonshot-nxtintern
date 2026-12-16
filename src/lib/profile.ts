import type { DigestPrefs, Student } from "@/lib/store";

export type StepKey = "basics" | "interests" | "resume" | "alerts";
export interface Step { k: StepKey; label: string; done: boolean }

/** Four profile steps, each worth 25%. Alerts count when a mobile number is added and WhatsApp is on. */
export function profileSteps(s: Student, d: DigestPrefs): Step[] {
  return [
    { k: "basics", label: "Basic details", done: !!(s.name && s.college && s.branch && s.year) },
    { k: "interests", label: "Interests", done: (s.interests ?? []).length > 0 },
    { k: "resume", label: "Resume", done: !!s.resumeName },
    { k: "alerts", label: "WhatsApp alerts", done: !!s.mobile && d.whatsapp },
  ];
}
export const completion = (steps: Step[]) => Math.round((steps.filter((x) => x.done).length / steps.length) * 100);

/** Consecutive days visited, counting back from today (IST day strings YYYY-MM-DD). */
export function streak(days: string[], now = Date.now()) {
  const set = new Set(days);
  let n = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(now + 19800000 - i * 86400000).toISOString().slice(0, 10);
    if (set.has(d)) n++; else break;
  }
  return n;
}
