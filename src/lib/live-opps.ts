import { useMemo } from "react";
import { OPPORTUNITIES, type Opportunity } from "./data";
import { closedStore, manualStore, queueStore } from "./demo-stores";
import type { Parsed } from "./seed";
import { useStore, type Student } from "./store";
import { publishedDetails } from "./details";

/** Targeted manual postings show only to their college (and batch, if set); everything else shows to everyone. */
export const audienceLabel = (a?: { college: string; batches: string[] }) => !a ? "All students" : a.batches.length ? `${a.college} · ${a.batches.join(", ")}` : `${a.college} only`;

export function visibleTo(o: Opportunity, s: Student | null): boolean {
  const a = o.audience;
  if (!a) return true;
  if (!s || s.college !== a.college) return false;
  return a.batches.length === 0 || (!!s.batch && a.batches.includes(s.batch));
}

/** Turn an admin/validator entry into a student-facing opportunity. */
export const toOpportunity = (id: string, p: Parsed, postedAt: string): Opportunity => ({
  id, title: p.title, company: p.company, category: p.category, status: "Open now", mode: p.mode, location: p.location, international: p.international,
  years: p.years, branches: p.branches, stipend: p.stipend || undefined, deadline: p.deadline, postedAt,
  description: p.description?.trim() || p.eligibility || `${p.category} from ${p.company}.`, eligibility: p.eligibility || "Open to all students.",
  howToApply: p.steps?.filter((s) => s.trim()).length ? p.steps.filter((s) => s.trim()).map((s) => /[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`).join("\n") : `Apply on ${p.applyUrl}`,
  applyUrl: p.applyUrl, interests: p.interests ?? [],
  ...(p.opensAt ? { opensAt: p.opensAt } : {}), ...(p.duration ? { duration: p.duration } : {}), ...(p.teamSize ? { teamSize: p.teamSize } : {}),
  ...(p.audience ? { audience: p.audience } : {}),
  ...(p.documents?.length ? { documents: p.documents } : {}), ...(p.fee ? { fee: p.fee } : {}), ...(p.eventDate ? { eventDate: p.eventDate } : {}),
  ...(p.officialUrl ? { officialUrl: p.officialUrl } : {}),
  // Students only see details a validator confirmed or edited.
  ...(() => { const d = publishedDetails(p.details); return d ? { details: d } : {}; })(),
} as Opportunity);

/** Pure merge: seed list + manual entries + validator approvals, with auto-closed items moved to Closed. */
export function mergeOpportunities(base: Opportunity[], manual: (Parsed & { id: string; createdAt: string })[], approved: { id: string; parsed: Parsed; reviewedAt?: string | undefined; scrapedAt: string }[], closed: Record<string, string>): Opportunity[] {
  const extra = [...manual.map((m) => toOpportunity(`m-${m.id}`, m, m.createdAt)), ...approved.map((q) => toOpportunity(`v-${q.id}`, q.parsed, q.reviewedAt ?? q.scrapedAt))];
  return [...extra, ...base].map((o): Opportunity => (closed[o.id] ? { ...o, deadline: closed[o.id]! } : o));
}

export function useAllOpportunities(): Opportunity[] {
  const manual = manualStore.use(); const queue = queueStore.use(); const closed = closedStore.use(); const { student } = useStore();
  return useMemo(() => mergeOpportunities(OPPORTUNITIES, manual, queue.filter((q) => q.status === "approved"), closed).filter((o) => visibleTo(o, student)), [manual, queue, closed, student]);
}
/** Every live listing regardless of audience — for admin and institution views. */
export function useEveryOpportunity(): Opportunity[] {
  const manual = manualStore.use(); const queue = queueStore.use(); const closed = closedStore.use();
  return useMemo(() => mergeOpportunities(OPPORTUNITIES, manual, queue.filter((q) => q.status === "approved"), closed), [manual, queue, closed]);
}
export const allOpportunitiesNow = () => mergeOpportunities(OPPORTUNITIES, manualStore.get(), queueStore.get().filter((q) => q.status === "approved"), closedStore.get());
