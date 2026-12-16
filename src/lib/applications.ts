import { isClosed, type Opportunity } from "@/lib/data";
import type { AppStatus } from "@/lib/store";

export type Stage = "todo" | "waiting" | "forward" | "past";
export const stageOf = (s?: AppStatus): Stage =>
  !s || s === "not-yet" ? "todo" : s === "applied" ? "waiting" : s === "rejected" ? "past" : "forward";

/** Every opportunity the student saved or gave a status to, each once. */
export function trackedItems(all: Opportunity[], saved: string[], appStatus: Record<string, AppStatus>) {
  const ids = new Set([...saved, ...Object.keys(appStatus).filter((k) => appStatus[k] !== "not-yet" || saved.includes(k))]);
  return all.filter((o) => ids.has(o.id));
}

const dl = (o: Opportunity) => (o.deadline ? +new Date(o.deadline) : Infinity);
export function applicationGroups(items: Opportunity[], appStatus: Record<string, AppStatus>, now = Date.now()) {
  const g: Record<Stage, Opportunity[]> = { todo: [], waiting: [], forward: [], past: [] };
  items.forEach((o) => g[stageOf(appStatus[o.id])].push(o));
  g.todo.sort((a, b) => Number(isClosed(a, now)) - Number(isClosed(b, now)) || dl(a) - dl(b));
  const rank: Partial<Record<AppStatus, number>> = { offer: 0, interview: 1, shortlisted: 2 };
  g.forward.sort((a, b) => (rank[appStatus[a.id]!] ?? 9) - (rank[appStatus[b.id]!] ?? 9));
  return g;
}

/** Rupee amount from a stipend/prize string like "₹1,00,000 prize" or "₹25k/month". */
export function moneyValue(s?: string | null) {
  if (!s) return 0;
  const m = s.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(k|l|lakh|lakhs)?/i);
  if (!m) return 0;
  const n = parseFloat(m[1]!);
  const u = (m[2] ?? "").toLowerCase();
  return Math.round(u === "k" ? n * 1000 : u.startsWith("l") ? n * 100000 : n);
}

export function applicationStats(items: Opportunity[], appStatus: Record<string, AppStatus>) {
  const g = applicationGroups(items, appStatus);
  const reached = (min: number) => items.filter((o) => { const s = appStatus[o.id]; const order = ["applied", "shortlisted", "interview", "offer"]; return s && order.indexOf(s) >= min; }).length;
  const offers = items.filter((o) => appStatus[o.id] === "offer");
  return {
    saved: g.todo.length,
    applied: reached(0) + g.past.length,
    inProgress: items.filter((o) => ["shortlisted", "interview"].includes(appStatus[o.id] ?? "")).length,
    offers: offers.length,
    offerValue: offers.reduce((t, o) => t + moneyValue(o.stipend), 0),
    funnel: [
      { label: "Saved", n: items.length },
      { label: "Applied", n: reached(0) + g.past.length },
      { label: "Shortlisted", n: reached(1) },
      { label: "Interview", n: reached(2) },
      { label: "Offer", n: reached(3) },
    ],
  };
}

export type NudgeKind = "closing" | "interview" | "stale" | "shortlistWait" | "planWeek" | "offer" | "rejected" | "ratio" | "empty" | "done";
export interface Nudge { kind: NudgeKind; text: string; id?: string; ids?: string[]; days?: number }

const DAY = 86400000;
const daysSince = (iso: string | undefined, now: number) => (iso ? Math.floor((now - +new Date(iso)) / DAY) : 0);

/**
 * Ranked next steps (max 3). Rules in priority order; each opportunity appears once.
 * snooze: id -> ISO time until which "stale"/"shortlistWait" for that id stays hidden.
 */
export function nextSteps(items: Opportunity[], appStatus: Record<string, AppStatus>, statusAt: Record<string, string>, now = Date.now(), snooze: Record<string, string> = {}): Nudge[] {
  const g = applicationGroups(items, appStatus, now);
  const used = new Set<string>();
  const out: Nudge[] = [];
  const add = (n: Nudge) => { out.push(n); n.id && used.add(n.id); n.ids?.forEach((x) => used.add(x)); };
  const free = (o: Opportunity) => !used.has(o.id);
  const snoozed = (id: string) => !!snooze[id] && +new Date(snooze[id]!) > now;
  const openTodo = g.todo.filter((o) => !isClosed(o, now));

  const closing = openTodo.filter((o) => dl(o) - now < 48 * 3600000);
  if (closing.length) add({ kind: "closing", ids: closing.map((o) => o.id), id: closing[0]!.id, text: `${closing.length} saved ${closing.length === 1 ? "item closes" : "items close"} in 48 hours. Apply now.` });
  const iv = g.forward.find((o) => appStatus[o.id] === "interview" && free(o) && !snoozed(o.id));
  if (iv) add({ kind: "interview", id: iv.id, text: "Get ready for your interview." });
  const stale = g.waiting.find((o) => free(o) && !snoozed(o.id) && statusAt[o.id] && daysSince(statusAt[o.id], now) >= 7);
  if (stale) add({ kind: "stale", id: stale.id, days: daysSince(statusAt[stale.id], now), text: `You applied to ${stale.title} ${daysSince(statusAt[stale.id], now)} days ago. Any news?` });
  const sl = g.forward.find((o) => free(o) && !snoozed(o.id) && appStatus[o.id] === "shortlisted" && daysSince(statusAt[o.id], now) >= 5);
  if (sl) add({ kind: "shortlistWait", id: sl.id, days: daysSince(statusAt[sl.id], now), text: "Did they schedule an interview?" });
  const week = openTodo.filter((o) => free(o) && dl(o) - now < 7 * DAY);
  if (week.length) add({ kind: "planWeek", id: week[0]!.id, ids: week.map((o) => o.id), text: `${week.length} saved ${week.length === 1 ? "item closes" : "items close"} this week. Plan it in.` });
  const offer = g.forward.find((o) => free(o) && appStatus[o.id] === "offer");
  if (offer) add({ kind: "offer", id: offer.id, text: "Offer received. Well done." });
  const rej = g.past.find((o) => free(o) && daysSince(statusAt[o.id], now) <= 14);
  if (rej) add({ kind: "rejected", id: rej.id, text: "Not this time. Similar ones are open now." });
  const applied = g.waiting.length + g.forward.length + g.past.length;
  if (openTodo.length >= 4 && applied * 2 < openTodo.length) add({ kind: "ratio", text: "You save a lot but apply to few. Pick one to finish today." });
  if (!items.length) add({ kind: "empty", text: "Find your first opportunity." });
  return out.length ? out.slice(0, 3) : [{ kind: "done", text: "You are all caught up." }];
}

export type ExactStage = "saved" | "applied" | "shortlisted" | "interview" | "offer";
export interface StageDetail { key: ExactStage; n: number; detail: string; urgent?: boolean; conv?: number | null }

/** Counts per exact stage with one detail line each and conversion from the previous stage (cumulative reach). */
export function stageDetails(items: Opportunity[], appStatus: Record<string, AppStatus>, statusAt: Record<string, string>, now = Date.now()): StageDetail[] {
  const g = applicationGroups(items, appStatus, now);
  const at = (s: AppStatus) => items.filter((o) => appStatus[o.id] === s);
  const open = g.todo.filter((o) => !isClosed(o, now));
  const week = open.filter((o) => dl(o) - now < 7 * DAY).length;
  const urgent = open.some((o) => dl(o) - now < 48 * 3600000);
  const applied = at("applied");
  const avg = applied.length ? Math.round(applied.reduce((t, o) => t + daysSince(statusAt[o.id], now), 0) / applied.length) : 0;
  const sl = at("shortlisted"); const iv = at("interview"); const of = at("offer");
  const newSl = sl.filter((o) => daysSince(statusAt[o.id], now) <= 7).length;
  const value = of.reduce((t, o) => t + moneyValue(o.stipend), 0);
  const reach = applicationStats(items, appStatus).funnel.map((f) => f.n);
  const conv = (i: number) => (reach[i - 1] ? Math.round((reach[i]! / reach[i - 1]!) * 100) : null);
  return [
    { key: "saved", n: g.todo.length, urgent, conv: null, detail: g.todo.length ? (week ? `${week} close this week` : "Nothing closing this week") : "Save one to start" },
    { key: "applied", n: applied.length, conv: conv(1), detail: applied.length ? `Waiting ${avg} ${avg === 1 ? "day" : "days"} on average` : "None waiting" },
    { key: "shortlisted", n: sl.length, conv: conv(2), detail: sl.length ? (newSl ? `${newSl} new this week` : "Keep an eye out") : "None yet" },
    { key: "interview", n: iv.length, conv: conv(3), detail: iv.length ? `Next: ${iv[0]!.company}` : "None yet" },
    { key: "offer", n: of.length, conv: conv(4), detail: of.length ? (value ? `₹${value.toLocaleString("en-IN")} won` : "Well earned") : "Your first one is coming" },
  ];
}

/** Items in one exact stage (saved = not applied yet). */
export const inStage = (items: Opportunity[], appStatus: Record<string, AppStatus>, k: ExactStage) =>
  items.filter((o) => (k === "saved" ? stageOf(appStatus[o.id]) === "todo" : appStatus[o.id] === k));

/** Rupee value still in play: applied, shortlisted or interview (not offers, not rejected). */
export function pipelineValue(items: Opportunity[], appStatus: Record<string, AppStatus>) {
  return items.filter((o) => ["applied", "shortlisted", "interview"].includes(appStatus[o.id] ?? "")).reduce((t, o) => t + moneyValue(o.stipend), 0);
}

/** Share of applications that heard back (shortlist, interview, offer or not selected), 0-100. */
export function responseRate(items: Opportunity[], appStatus: Record<string, AppStatus>) {
  const applied = items.filter((o) => ["applied", "shortlisted", "interview", "offer", "rejected"].includes(appStatus[o.id] ?? ""));
  if (!applied.length) return 0;
  return Math.round((applied.filter((o) => appStatus[o.id] !== "applied").length / applied.length) * 100);
}
