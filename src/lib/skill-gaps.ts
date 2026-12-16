/**
 * Skill gaps across the listings open to a student: which missing skill would complete the most
 * listings, each with its one free resource. Pure; reads the same skillsMatch() as "Can I apply?".
 */
import { isClosed, type Opportunity } from "./data";
import { skillsMatch, type StudentFacts } from "./eligibility";
import { resourceFor, SKILLS_SEED, type FreeResource, type SkillEntry } from "./skills";
import type { AppStatus } from "./store";

export interface SkillGap {
  skill: string;
  /** Listings where this is the only required skill missing: learning it completes their skill list. */
  completes: Opportunity[];
  /** Every open listing that asks for it, required or nice to have. */
  neededBy: Opportunity[];
  /** How many of those the student saved and has not applied to yet. */
  saved: number;
  resource?: FreeResource | undefined;
}

export function skillGaps(list: Opportunity[], facts: StudentFacts, opts: { saved?: string[]; appStatus?: Record<string, AppStatus>; library?: SkillEntry[]; now?: number } = {}): SkillGap[] {
  const { saved = [], appStatus = {}, library = SKILLS_SEED, now = Date.now() } = opts;
  const gaps = new Map<string, SkillGap>();
  for (const o of list) {
    if (isClosed(o, now) || !o.details?.skillNeeds?.length) continue;
    const st = appStatus[o.id];
    if (st === "rejected" || st === "offer") continue;
    const m = skillsMatch(o.details.skillNeeds, facts, library);
    for (const r of m.rows) {
      if (r.have) continue;
      const g = gaps.get(r.skill) ?? { skill: r.skill, completes: [], neededBy: [], saved: 0, resource: resourceFor(r.skill, library) };
      g.neededBy.push(o);
      if (r.level === "required" && m.missingRequired.length === 1) g.completes.push(o);
      if (saved.includes(o.id) && (!st || st === "not-yet")) g.saved++;
      gaps.set(r.skill, g);
    }
  }
  return [...gaps.values()].sort((a, b) => b.completes.length - a.completes.length || b.neededBy.length - a.neededBy.length || a.skill.localeCompare(b.skill));
}

/** One plain sentence for a gap, e.g. "Completes 3 listings open to you, 2 of them saved". */
export function gapLine(g: SkillGap) {
  const n = g.completes.length;
  const base = n ? `Completes ${n} listing${n > 1 ? "s" : ""} open to you` : `Asked for by ${g.neededBy.length} listing${g.neededBy.length > 1 ? "s" : ""} open to you`;
  return g.saved ? `${base}, ${g.saved} of them saved` : base;
}
