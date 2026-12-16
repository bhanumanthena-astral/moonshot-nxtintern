/**
 * Internship credits for the Institution portal: one list of cohort records (seeded SRM students
 * plus this browser's student) and the placement cell's actions on them. Decisions on the live
 * student go into the student store, so the student sees them; seeded ones go to a demo store.
 */
import { useMemo } from "react";
import { toast } from "sonner";
import { audit, creditDecisionsStore, creditRulesStore } from "./demo-stores";
import { EMPTY_FILE, liveRecord, ruleFor, seedRecord, withDecision, type CohortRecord, type CreditRule } from "./credits";
import { useInstRows } from "./institution-data";
import { actions, getState, useStore } from "./store";

const TPO = "SRM University placement cell";
const DAY_START = Math.floor(Date.now() / 864e5) * 864e5;

export function useCohort(): { records: CohortRecord[]; rules: CreditRule[] } {
  const rows = useInstRows();
  const rules = creditRulesStore.use();
  const decisions = creditDecisionsStore.use();
  const { credits } = useStore();
  const records = useMemo(() => rows.flatMap((r) => {
    const rule = ruleFor(rules, r.dept, r.year);
    if (!rule) return [];
    const who = { id: r.id, name: r.name, rollNo: r.rollNo, dept: r.dept, year: r.year, live: r.live };
    return [r.live ? liveRecord(who, credits ?? EMPTY_FILE, rule) : withDecision(seedRecord(who, rule, DAY_START), decisions[r.id])];
  }), [rows, rules, decisions, credits]);
  return { records, rules };
}

const setSeed = (id: string, patch: Partial<import("./credits").SeedDecision>) =>
  creditDecisionsStore.set((m) => ({ ...m, [id]: { ...m[id], at: new Date().toISOString(), ...patch } }));

export function approve(rec: CohortRecord) {
  if (rec.live) actions.reviewCredits({ decision: "approved", at: new Date().toISOString(), by: TPO, credits: rec.credits });
  else setSeed(rec.studentId, { decision: "approved", note: undefined });
  audit("Institution admin", "Institution admin", "Approved internship credits", `${rec.name} · ${rec.credits} credits`);
}
export function approveMany(recs: CohortRecord[]) {
  const now = new Date().toISOString();
  const live = recs.find((r) => r.live);
  if (live) actions.reviewCredits({ decision: "approved", at: now, by: TPO, credits: live.credits });
  creditDecisionsStore.set((m) => { const n = { ...m }; for (const r of recs) if (!r.live) n[r.studentId] = { ...n[r.studentId], decision: "approved", at: now, note: undefined }; return n; });
  audit("Institution admin", "Institution admin", "Approved internship credits in bulk", `${recs.length} students`);
  toast.success(`Approved credits for ${recs.length} students`);
}
export function askChanges(rec: CohortRecord, note: string) {
  if (rec.live) actions.reviewCredits({ decision: "changes", at: new Date().toISOString(), by: TPO, note });
  else setSeed(rec.studentId, { decision: "changes", note });
  audit("Institution admin", "Institution admin", "Asked for changes to internship credits", `${rec.name}: ${note}`);
}
export function decideNoc(rec: CohortRecord, issue: boolean, note?: string) {
  if (!rec.nocRequested) return;
  if (rec.live) actions.decideNoc(rec.nocRequested.internshipId, issue, note);
  else setSeed(rec.studentId, { noc: issue ? "issued" : "declined" });
  audit("Institution admin", "Institution admin", issue ? "Issued NOC" : "Declined NOC", `${rec.name} · ${rec.nocRequested.org}`);
}
export const liveFile = () => getState().credits ?? EMPTY_FILE;
export { TPO };
