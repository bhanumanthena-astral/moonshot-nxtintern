import type { Opportunity } from "./data";
import type { AppStatus } from "./store";

/** Seconds before the sign-in status check can be dismissed. */
export const STATUS_CHECK_LOCK_SECS = 5;
export const canDismiss = (openedAt: number, now: number) => now - openedAt >= STATUS_CHECK_LOCK_SECS * 1000;

/** Cards worth asking about: saved in the last 14 days or already in progress, not closed out. Unanswered first. */
export function statusCheckItems(all: Opportunity[], saved: string[], savedAt: Record<string, string>, appStatus: Record<string, AppStatus>, now = Date.now()): Opportunity[] {
  const cutoff = now - 14 * 86400000;
  const open = (s?: AppStatus) => !s || s === "not-yet" || s === "applied" || s === "shortlisted" || s === "interview";
  return all.filter((o) => (saved.includes(o.id) && +new Date(savedAt[o.id] ?? 0) >= cutoff) || (!!appStatus[o.id] && appStatus[o.id] !== "not-yet"))
    .filter((o) => open(appStatus[o.id]))
    .sort((a, b) => Number(!!appStatus[a.id] && appStatus[a.id] !== "not-yet") - Number(!!appStatus[b.id] && appStatus[b.id] !== "not-yet"))
    .slice(0, 6);
}
