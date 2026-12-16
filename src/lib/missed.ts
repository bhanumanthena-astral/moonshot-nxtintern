/**
 * Missed, but coming back: listings that closed recently that the student could have applied to,
 * with when the programme usually opens again. Pure.
 */
import { isClosed, similarOpportunities, type Opportunity } from "./data";
import type { AppStatus } from "./store";

const DAY = 86400000;
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** The first day of the next time `month` (1-12) comes round after `now`, in IST terms. */
export function nextOpening(month: number, now = Date.now()) {
  const d = new Date(now + 19800000);
  const y = d.getUTCMonth() + 1 >= month ? d.getUTCFullYear() + 1 : d.getUTCFullYear();
  return new Date(Date.UTC(y, month - 1, 1));
}
export const openingLabel = (month: number, now = Date.now()) => `${MONTH_NAMES[month - 1]} ${nextOpening(month, now).getUTCFullYear()}`;

/** Whole calendar days in India between a deadline and now: a listing that closed last night at 11:59 PM closed "yesterday". */
export const istDaysSince = (iso: string, now = Date.now()) => {
  const day = (t: number) => Math.floor((t + 19800000) / DAY);
  return Math.max(0, day(now) - day(+new Date(iso)));
};

export interface MissedItem { o: Opportunity; closedDaysAgo: number; nextLabel?: string | undefined; similar?: Opportunity | undefined; saved: boolean }

/** Closed in the last `days` days, open to the student's year and branch, and never applied to. */
export function missedForStudent(list: Opportunity[], who: { year: number; branch: string }, opts: { saved?: string[]; appStatus?: Record<string, AppStatus>; now?: number; days?: number } = {}): MissedItem[] {
  const { saved = [], appStatus = {}, now = Date.now(), days = 180 } = opts;
  // Only suggest replacements the student can actually apply to.
  const forThem = list.filter((o) => (!o.years.length || o.years.includes(who.year)) && (!o.branches.length || o.branches.includes(who.branch)));
  return list
    .filter((o) => o.deadline && isClosed(o, now) && now - +new Date(o.deadline) <= days * DAY)
    .filter((o) => (!o.years.length || o.years.includes(who.year)) && (!o.branches.length || o.branches.includes(who.branch)))
    .filter((o) => { const st = appStatus[o.id]; return !st || st === "not-yet"; })
    .map((o) => ({
      o,
      closedDaysAgo: istDaysSince(o.deadline!, now),
      nextLabel: o.recurring ? openingLabel(o.recurring.month, now) : undefined,
      similar: o.recurring ? undefined : similarOpportunities(o, 1, forThem, now)[0],
      saved: saved.includes(o.id),
    }))
    .sort((a, b) => Number(!!b.nextLabel) - Number(!!a.nextLabel) || a.closedDaysAgo - b.closedDaysAgo);
}

export const closedAgo = (n: number) => (n === 0 ? "Closed today" : n === 1 ? "Closed yesterday" : n < 60 ? `Closed ${n} days ago` : `Closed ${Math.round(n / 30)} months ago`);

/**
 * Lost opportunities for the Home card: closed in the last `days` days, open to the student, never applied to,
 * and either saved or matching their interests (when they have any), newest first with saved ones on top. Pure.
 */
export function lostForStudent(list: Opportunity[], who: { year: number; branch: string; interests?: string[] | undefined }, opts: { saved?: string[]; appStatus?: Record<string, AppStatus>; now?: number; days?: number } = {}): MissedItem[] {
  const interests = who.interests ?? [];
  return missedForStudent(list, who, opts)
    .filter((x) => x.saved || !interests.length || (x.o.interests ?? []).some((i) => interests.includes(i)))
    .sort((a, b) => Number(b.saved) - Number(a.saved) || a.closedDaysAgo - b.closedDaysAgo);
}
