import { CATEGORY_SHARE, COLLEGE_SHARE, PLATFORM_DAILY, type DailyPoint } from "./seed";

export type RangePreset = "7d" | "30d" | "60d" | "90d" | "6m" | "12m" | "custom";
export const PRESETS: { v: RangePreset; l: string }[] = [
  { v: "7d", l: "Last 7 days" }, { v: "30d", l: "Last 30 days" }, { v: "60d", l: "Last 60 days" }, { v: "90d", l: "Last 90 days" },
  { v: "6m", l: "Last 6 months" }, { v: "12m", l: "Last 12 months" }, { v: "custom", l: "Custom range" },
];
const DAYS: Record<Exclude<RangePreset, "custom">, number> = { "7d": 7, "30d": 30, "60d": 60, "90d": 90, "6m": 182, "12m": 365 };
export interface Range { from: string; to: string; days: number; label: string }
const ymd = (t: number) => new Date(t).toISOString().slice(0, 10);
const DAY = 864e5;

/** Inclusive range ending on `today` (YYYY-MM-DD). */
export function rangeFor(preset: RangePreset, today: string, custom?: { from: string; to: string }): Range {
  if (preset === "custom" && custom) { const days = Math.round((+new Date(custom.to) - +new Date(custom.from)) / DAY) + 1; return { ...custom, days, label: `${days} days` }; }
  const n = DAYS[preset === "custom" ? "30d" : preset];
  return { from: ymd(+new Date(today) - (n - 1) * DAY), to: today, days: n, label: PRESETS.find((p) => p.v === preset)!.l.replace("Last ", "") };
}
export const previous = (r: Range): Range => ({ from: ymd(+new Date(r.from) - r.days * DAY), to: ymd(+new Date(r.from) - DAY), days: r.days, label: r.label });

export type Metric = Exclude<keyof DailyPoint, "date">;
/** Extra live events from the student portal, keyed by YYYY-MM-DD. */
export type LiveEvents = Record<string, Partial<Record<Metric, number>>>;

export function pointsIn(r: Range, collegeId = "all", live: LiveEvents = {}, data = PLATFORM_DAILY): DailyPoint[] {
  const share = collegeId === "all" ? 1 : (COLLEGE_SHARE[collegeId] ?? 0);
  return data.filter((d) => d.date >= r.from && d.date <= r.to).map((d) => {
    const l = live[d.date] ?? {};
    const k = (m: Metric) => Math.round(d[m] * share) + (l[m] ?? 0);
    return { date: d.date, signups: k("signups"), active: k("active"), clicks: k("clicks"), posted: collegeId === "all" ? d.posted + (l.posted ?? 0) : d.posted, closed: d.closed + (l.closed ?? 0), saves: k("saves") };
  });
}
export const total = (pts: DailyPoint[], m: Metric) => pts.reduce((s, p) => s + p[m], 0);
/** % change vs previous; null when previous is 0. */
export const delta = (cur: number, prev: number) => (prev ? Math.round(((cur - prev) / prev) * 100) : null);

/** Daily for ≤90 days, else weekly buckets. */
export function bucket(pts: DailyPoint[]): (DailyPoint & { label: string })[] {
  const fmt = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  if (pts.length <= 90) return pts.map((p) => ({ ...p, label: fmt(p.date) }));
  const out: (DailyPoint & { label: string })[] = [];
  for (let i = 0; i < pts.length; i += 7) {
    const w = pts.slice(i, i + 7); const sum = (m: Metric) => w.reduce((s, p) => s + p[m], 0);
    out.push({ date: w[0]!.date, label: fmt(w[0]!.date), signups: sum("signups"), active: Math.round(sum("active") / w.length), clicks: sum("clicks"), posted: sum("posted"), closed: sum("closed"), saves: sum("saves") });
  }
  return out;
}
export const categoryMix = (posted: number) => Object.entries(CATEGORY_SHARE).map(([name, s]) => ({ name, value: Math.round(posted * s) }));
