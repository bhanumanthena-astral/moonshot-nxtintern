import type { Parsed, QueueItem, QueueStatus } from "./seed";
import type { ListingDetails } from "./details";
import { detailIssues } from "./extraction";
import { isMiddleman } from "./apply-links";

/** Validator review rules. Pure so the backend can reuse the same checks. */
export type CheckLevel = "required" | "recommended";
export interface Check { key: string; label: string; level: CheckLevel; ok: boolean; hint: string }

const filled = (s?: string) => !!s && s.trim().length > 0;
export const isUrl = (s: string) => /^https?:\/\/[^\s/]+\.[^\s]+$/.test(s.trim());

export function reviewChecks(p: Parsed, now = Date.now()): Check[] {
  const dl = new Date(p.deadline).getTime();
  const opens = p.opensAt ? new Date(p.opensAt).getTime() : null;
  return [
    { key: "title", label: "Title", level: "required", ok: filled(p.title), hint: "Add the role or event name." },
    { key: "company", label: "Organiser", level: "required", ok: filled(p.company), hint: "Who runs it?" },
    { key: "category", label: "Category", level: "required", ok: filled(p.category), hint: "Pick a category." },
    { key: "deadline", label: "Deadline in the future", level: "required", ok: Number.isFinite(dl) && dl > now, hint: "Deadline is missing or already passed." },
    { key: "opens", label: "Opens before it closes", level: "required", ok: opens === null || opens < dl, hint: "Opening date is after the deadline." },
    { key: "applyUrl", label: "Working apply link", level: "required", ok: isUrl(p.applyUrl), hint: "Apply link must start with https://" },
    { key: "employerLink", label: "Apply link is the employer's own page", level: "required", ok: !isMiddleman(p.applyUrl), hint: "This links to a job board. Use the employer's careers page or the organiser's event page." },
    { key: "description", label: "About / description", level: "recommended", ok: (p.description ?? "").trim().length >= 40, hint: "Write 1–2 sentences students can scan." },
    { key: "stipend", label: "Pay or prize", level: "recommended", ok: filled(p.stipend) || p.payType === "unpaid", hint: "Add the amount, or mark it unpaid." },
    { key: "eligibility", label: "Who can apply", level: "recommended", ok: filled(p.eligibility), hint: "Add eligibility notes." },
    { key: "steps", label: "How to apply steps", level: "recommended", ok: (p.steps ?? []).filter(filled).length >= 2, hint: "Add at least 2 steps." },
    { key: "location", label: "Mode and location", level: "recommended", ok: filled(p.location), hint: "Where does it happen?" },
    { key: "interests", label: "Interest tags", level: "recommended", ok: (p.interests ?? []).length > 0, hint: "Tag so it reaches the right students." },
    ...detailChecks(p, now),
  ];
}

const live = <T extends { status: string }>(xs?: T[]) => (xs ?? []).filter((x) => x.status !== "removed");
/** Listing details rules: added only when the item has details, so older items are judged as before. */
export function detailChecks(p: Parsed, now = Date.now()): Check[] {
  const d = p.details;
  if (!d) return [];
  const official = p.officialUrl || p.applyUrl;
  const blocks = detailIssues(d, official, new Date(now)).filter((x) => x.level === "block");
  const unchecked = [...live(d.eligibilityRules), ...live(d.formQuestions)].filter((x) => x.status === "unchecked").length;
  const rounds = live(d.prepRounds);
  const questions = live(d.formQuestions);
  return [
    { key: "details-checked", label: "Rules and form questions checked", level: "required", ok: unchecked === 0, hint: `${unchecked} still to confirm, edit or remove.` },
    { key: "details-sources", label: "Details match their sources", level: "required", ok: blocks.length === 0, hint: blocks[0]?.msg ?? "" },
    { key: "skills", label: "Skills", level: "recommended", ok: live(d.skillNeeds).length > 0, hint: "Add at least one skill, or none if the employer names none." },
    { key: "rounds", label: "Selection rounds", level: "recommended", ok: rounds.length > 0, hint: "Add the rounds, or one round saying the employer hasn't published them." },
    { key: "practice", label: "Practice questions for every round", level: "recommended", ok: rounds.length > 0 && rounds.every((r) => r.practice.filter(Boolean).length > 0), hint: "Write two or three practice questions per round." },
    { key: "kit-links", label: "Form questions linked to My Story", level: "recommended", ok: questions.every((q) => !!q.answerFrom), hint: "Pick which My Story detail answers each question." },
  ];
}

export function completeness(p: Parsed, now = Date.now()) {
  const checks = reviewChecks(p, now);
  const done = checks.filter((c) => c.ok).length;
  const blockers = checks.filter((c) => c.level === "required" && !c.ok);
  const missing = checks.filter((c) => c.level === "recommended" && !c.ok);
  return { done, total: checks.length, pct: Math.round((done / checks.length) * 100), blockers, missing, ready: blockers.length === 0 };
}

export type Flag = "duplicate" | "updated" | "no-pay" | "expired" | "low-confidence" | "urgent";
export function flagsOf(i: QueueItem, now = Date.now()): Flag[] {
  const h = (new Date(i.parsed.deadline).getTime() - now) / 3600000;
  const out: Flag[] = [];
  if (h < 0) out.push("expired"); else if (h < 48) out.push("urgent");
  if (i.duplicateOf) out.push("duplicate");
  if (i.kind === "updated") out.push("updated");
  if (!filled(i.parsed.stipend) && i.parsed.payType !== "unpaid") out.push("no-pay");
  if (i.confidence < 0.7) out.push("low-confidence");
  return out;
}

export type QuickKey = "all" | "urgent" | "duplicate" | "low" | "missing";
export const OPEN_STATUSES: QueueStatus[] = ["pending", "draft"];
export function quickMatch(i: QueueItem, k: QuickKey, now = Date.now()) {
  if (k === "all") return true;
  if (k === "urgent") { const h = (new Date(i.parsed.deadline).getTime() - now) / 3600000; return h >= 0 && h < 48; }
  if (k === "duplicate") return !!i.duplicateOf;
  if (k === "low") return i.confidence < 0.7;
  return completeness(i.parsed, now).missing.length + completeness(i.parsed, now).blockers.length > 0;
}

export type QueueSort = "deadline" | "confidence" | "newest";
export interface QueueFilter { status: QueueStatus; quick: QuickKey; q: string; category: string; source: string; sort: QueueSort }
export function filterQueue(list: QueueItem[], f: QueueFilter, now = Date.now()) {
  const q = f.q.trim().toLowerCase();
  const out = list.filter((i) => i.status === f.status && quickMatch(i, f.quick, now)
    && (f.category === "all" || i.parsed.category === f.category)
    && (f.source === "all" || i.sourceName === f.source)
    && (!q || `${i.parsed.title} ${i.parsed.company} ${i.sourceName}`.toLowerCase().includes(q)));
  const by: Record<QueueSort, (a: QueueItem, b: QueueItem) => number> = {
    deadline: (a, b) => +new Date(a.parsed.deadline) - +new Date(b.parsed.deadline),
    confidence: (a, b) => a.confidence - b.confidence,
    newest: (a, b) => +new Date(b.scrapedAt) - +new Date(a.scrapedAt),
  };
  return out.sort(by[f.sort]);
}

/** Open items in review order (most urgent deadline first). */
export const reviewOrder = (list: QueueItem[]) => list.filter((i) => OPEN_STATUSES.includes(i.status)).sort((a, b) => +new Date(a.parsed.deadline) - +new Date(b.parsed.deadline));

export const FIELD_LABELS: Partial<Record<keyof Parsed, string>> = {
  title: "Title", company: "Organiser", category: "Category", mode: "Mode", location: "Location", stipend: "Pay / prize", deadline: "Deadline", applyUrl: "Apply link", eligibility: "Eligibility", duration: "Duration", teamSize: "Team size", fee: "Fee",
};
const show = (k: keyof Parsed, v: unknown) => v == null || v === "" ? "—" : k === "deadline" ? new Date(String(v)).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : String(v);
/** Field-by-field differences between two versions (used for duplicates and updated listings). */
export function diffFields(a: Partial<Parsed>, b: Partial<Parsed>) {
  return [
    ...(Object.keys(FIELD_LABELS) as (keyof Parsed)[])
      .filter((k) => k in a && k in b && show(k, a[k]) !== show(k, b[k]))
      .map((k) => ({ key: k as string, label: FIELD_LABELS[k]!, from: show(k, a[k]), to: show(k, b[k]) })),
    ...(a.details && b.details ? detailDiffs(a.details, b.details) : []),
  ];
}

/** Changes between two versions of a listing's details, e.g. "CGPA 7.0 or above → CGPA 7.5 or above". */
export function detailDiffs(a: ListingDetails, b: ListingDetails) {
  const out: { key: string; label: string; from: string; to: string }[] = [];
  const byId = <T extends { id: string }>(xs?: T[]) => new Map((xs ?? []).map((x) => [x.id, x]));
  const cmp = <T extends { id: string }>(label: string, xa: T[] | undefined, xb: T[] | undefined, text: (x: T) => string) => {
    const ma = byId(xa), mb = byId(xb);
    for (const k of new Set([...ma.keys(), ...mb.keys()])) {
      const from = ma.get(k), to = mb.get(k);
      const f = from ? text(from) : "—", t = to ? text(to) : "—";
      if (f !== t) out.push({ key: `${label}:${k}`, label, from: f, to: t });
    }
  };
  cmp("Eligibility rule", a.eligibilityRules, b.eligibilityRules, (r) => r.text);
  cmp("Form question", a.formQuestions, b.formQuestions, (q) => `${q.label}${q.limit ? ` (${q.limit})` : ""}`);
  cmp("Round", a.prepRounds, b.prepRounds, (r) => `${r.name}: ${r.format}`);
  const sa = (a.skillNeeds ?? []).map((x) => x.skill).sort().join(", "), sb = (b.skillNeeds ?? []).map((x) => x.skill).sort().join(", ");
  if (sa !== sb) out.push({ key: "skills", label: "Skills", from: sa || "—", to: sb || "—" });
  return out;
}

/** Values the parser pulled out that literally appear in the raw text, for highlighting. */
export function highlightTerms(p: Parsed): string[] {
  return [p.company, p.location, p.stipend.replace(/^₹/, "").split(/\s/)[0] ?? "", p.title.split(" ")[0] ?? ""]
    .map((s) => s.trim()).filter((s) => s.length >= 3);
}
