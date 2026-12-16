/**
 * For closing-soon cards: does the student qualify, and how long would applying take?
 * Pure; built from the same eligibilityCheck(), skillsMatch() and applicationKit() as the listing page.
 */
import type { Opportunity } from "./data";
import { eligibilityCheck, skillsMatch, type StudentFacts } from "./eligibility";
import { applicationKit, limitWordsOf, type KitItem, type Profile } from "./kit";

export interface ApplyFit {
  /** "no": a checked rule is not met. "check": nothing fails but something needs the student. */
  qualify: "yes" | "no" | "check" | "unknown";
  /** Short line for a card, e.g. "You qualify" or "Doesn't meet: CGPA 8.0+". */
  label?: string | undefined;
  minutes?: number | undefined;
  ready?: number | undefined;
  total?: number | undefined;
}

/** Rough minutes to finish one answer: reviewing a ready draft is quick, writing from nothing is not. */
export function answerMinutes(i: KitItem) {
  const has = !!(i.draft || i.doc);
  switch (i.q.type) {
    case "file": return has ? 0.5 : 3;
    case "link": return has ? 0.5 : 2;
    case "choice": return 0.5;
    case "long": { const w = i.limitWords ?? limitWordsOf(i.q.limit) ?? 150; return has ? 2 + w / 150 : 5 + w / 25; }
    default: return has ? 0.5 : 1;
  }
}
export function kitMinutes(items: KitItem[]) {
  const total = items.reduce((m, i) => m + answerMinutes(i), 0);
  return Math.max(5, Math.ceil(total / 5) * 5);
}

export function applyFit(o: Opportunity, facts: StudentFacts, profile: Profile): ApplyFit {
  const d = o.details;
  const out: ApplyFit = { qualify: "unknown" };
  if (d?.eligibilityRules?.length) {
    const ec = eligibilityCheck(o, facts);
    const miss = ec.rows.find((r) => r.result === "not-met");
    if (miss) { out.qualify = "no"; out.label = `Doesn't meet: ${miss.text}`; }
    else if (ec.toAdd) { out.qualify = "check"; out.label = `Add ${ec.toAdd} detail${ec.toAdd > 1 ? "s" : ""} to check`; }
    else { out.qualify = "yes"; out.label = ec.selfCheck ? `You meet ${ec.met} rules` : "You qualify"; }
  }
  if (out.qualify !== "no" && d?.skillNeeds?.length) {
    const sm = skillsMatch(d.skillNeeds, facts);
    if (sm.missingRequired.length) { out.label = `Missing ${sm.missingRequired.map((r) => r.skill).slice(0, 2).join(", ")}`; if (out.qualify === "unknown") out.qualify = "check"; }
    else if (out.qualify === "unknown") { out.qualify = "yes"; out.label = "Your skills match"; }
  }
  if (d?.formQuestions?.length) {
    const kit = applicationKit(o, profile);
    out.minutes = kitMinutes(kit.items); out.ready = kit.ready; out.total = kit.total;
  }
  return out;
}
