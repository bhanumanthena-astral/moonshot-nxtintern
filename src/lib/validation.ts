import type { Parsed } from "./seed";

export interface Issue { level: "error" | "warning"; msg: string }
export function validate(p: Parsed): Issue[] {
  const out: Issue[] = [];
  if (!p.title.trim()) out.push({ level: "error", msg: "Title is empty" });
  if (!p.company.trim()) out.push({ level: "error", msg: "Organisation is empty" });
  if (!/^https?:\/\/\S+\.\S+/.test(p.applyUrl)) out.push({ level: "error", msg: "Apply link is not a valid URL" });
  if (new Date(p.deadline).getTime() < Date.now()) out.push({ level: "error", msg: "Deadline is in the past" });
  if (!p.stipend.trim()) out.push({ level: "warning", msg: "Stipend or prize is missing" });
  if (!p.eligibility.trim()) out.push({ level: "warning", msg: "Eligibility notes are empty" });
  return out;
}

const CITY: Record<string, string> = { bangalore: "Bengaluru", bombay: "Mumbai", madras: "Chennai", gurgaon: "Gurugram", calcutta: "Kolkata" };
export interface Suggestion { label: string; patch: Partial<Parsed> }
/** Normalise free-text values to the fixed taxonomy. */
export function normalize(p: Parsed): Suggestion[] {
  const out: Suggestion[] = [];
  const city = CITY[p.location.trim().toLowerCase()];
  if (city) out.push({ label: `Location “${p.location}” → “${city}”`, patch: { location: city } });
  const clean = p.title.replace(/\s+-\s+/g, " – ").replace(/\bDev\b/g, "Developer").replace(/Front-end/gi, "Frontend");
  if (clean !== p.title) out.push({ label: `Title → “${clean}”`, patch: { title: clean } });
  if (/online|remote/i.test(p.location) && p.mode !== "Remote") out.push({ label: "Location is online → mode “Remote”", patch: { mode: "Remote" } });
  const k = p.stipend.match(/^(\d+)\s*k/i);
  if (k) out.push({ label: `Stipend “${p.stipend}” → “₹${Number(k[1]) * 1000} / month”`, patch: { stipend: `₹${(Number(k[1]) * 1000).toLocaleString("en-IN")} / month` } });
  return out;
}
