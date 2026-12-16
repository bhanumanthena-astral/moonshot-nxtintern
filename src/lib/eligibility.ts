/**
 * "Can I apply?": checks a listing's confirmed rules and skills against the student's My Story.
 * Pure; the opportunity page only renders what this returns.
 */
import type { Opportunity } from "./data";
import { stageLabel, yearsLabel } from "./data";
import type { EligibilityRule, SkillNeed } from "./details";
import { canonicalSkill, resourceFor, SKILLS_SEED, type FreeResource, type SkillEntry } from "./skills";
import { degreeTypeOf, type SectionKey, type StudentStory } from "./story";
import type { Student } from "./store";

export interface StudentFacts {
  year: number; branch: string; degreeType: string; cgpa: number | null; percent: number | null;
  gradYear: number | null; backlogs: number | null; age: number | null; skills: string[];
}

const toNum = (v: string) => { const n = Number.parseFloat(v.replace(/[^\d.]/g, "")); return Number.isFinite(n) ? n : null; };

/** The facts the rules need, read from the student and My Story. */
export function studentFacts(s: Student, story: StudentStory, now = new Date()): StudentFacts {
  const deg = story.education.find((e) => e.level === "Degree");
  const score = deg?.score ?? "";
  const n = toNum(score);
  const isPct = /%|percent/i.test(score) || (n !== null && n > 10);
  const dob = story.personal.dob ? new Date(story.personal.dob) : null;
  const age = dob && !Number.isNaN(+dob) ? Math.floor((+now - +dob) / (365.25 * 86400000)) : null;
  const backlogs = deg?.backlogs?.trim() ? toNum(deg.backlogs) : null;
  return {
    year: s.year, branch: s.branch, degreeType: deg ? degreeTypeOf(deg) : "",
    cgpa: n !== null && !isPct ? n : null, percent: n !== null && isPct ? n : null,
    gradYear: deg?.endYear ? toNum(deg.endYear) : null, backlogs, age,
    skills: story.skills.map((k) => canonicalSkill(k) ?? k),
  };
}

export type RuleResult = "meets" | "not-met" | "add" | "self";
export interface RuleRow { id: string; text: string; result: RuleResult; mine?: string | undefined; fix?: SectionKey | undefined; fixText?: string | undefined; rule?: EligibilityRule | undefined }

const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const list = (v: string) => v.split(",").map((x) => x.trim()).filter(Boolean);
function degreeMatches(allowed: string[], mine: string) {
  const m = key(mine);
  return allowed.some((a) => {
    const k = key(a);
    if (k === "bachelors") return m.startsWith("b");
    if (k === "masters") return m.startsWith("m");
    return k === m || (k === "be" && m === "be") || (k === "btech" && m === "btech");
  });
}
const BRANCH_ALIAS: Record<string, string[]> = {
  Electronics: ["electronics", "electronicscommunication", "ece", "ec"],
  "Computer Science": ["computerscience", "cse", "cs"],
  Electrical: ["electrical", "eee", "ee"],
  "Information Technology": ["informationtechnology", "it"],
};
const sameBranch = (a: string, b: string) => {
  const ka = key(a), kb = key(b);
  if (ka === kb) return true;
  return Object.entries(BRANCH_ALIAS).some(([name, al]) => (key(name) === ka || al.includes(ka)) && (key(name) === kb || al.includes(kb)));
};

/** One rule against the student's facts. */
export function evaluateRule(r: EligibilityRule, f: StudentFacts): RuleRow {
  const row = (result: RuleResult, extra: Partial<RuleRow> = {}): RuleRow => ({ id: r.id, text: r.text, result, rule: r, ...extra });
  switch (r.kind) {
    case "batch": {
      if (f.gradYear === null) return row("add", { fix: "education", fixText: "Add your graduation year" });
      const ok = list(r.value).map(Number).includes(f.gradYear);
      return row(ok ? "meets" : "not-met", { mine: `yours ${f.gradYear}` });
    }
    case "degree": {
      if (!f.degreeType) return row("add", { fix: "education", fixText: "Add your degree" });
      return row(degreeMatches(list(r.value), f.degreeType) ? "meets" : "not-met", { mine: `yours ${f.degreeType}` });
    }
    case "branch": {
      const ok = list(r.value).some((b) => sameBranch(b, f.branch));
      return row(ok ? "meets" : "not-met", { mine: `yours ${f.branch}` });
    }
    case "cgpa": {
      const min = toNum(r.value) ?? 0;
      if (f.cgpa !== null) return row(f.cgpa >= min ? "meets" : "not-met", { mine: `yours ${f.cgpa}` });
      if (f.percent !== null) return row(f.percent >= min * 10 ? "meets" : "not-met", { mine: `yours ${f.percent}%` });
      return row("add", { fix: "education", fixText: "Add your CGPA" });
    }
    case "percent": {
      const min = toNum(r.value) ?? 0;
      if (f.percent !== null) return row(f.percent >= min ? "meets" : "not-met", { mine: `yours ${f.percent}%` });
      if (f.cgpa !== null) return row(f.cgpa * 10 >= min ? "meets" : "not-met", { mine: `yours ${f.cgpa} CGPA` });
      return row("add", { fix: "education", fixText: "Add your percentage" });
    }
    case "year": {
      const done = toNum(r.value) ?? 0;
      if (f.year === 0) return row("not-met", { mine: "yours: before college" });
      return row(f.year > done ? "meets" : "not-met", { mine: `yours ${stageLabel(f.year)}` });
    }
    case "backlogs": {
      const max = toNum(r.value) ?? 0;
      if (f.backlogs === null) return row("add", { fix: "education", fixText: "Add your active backlogs" });
      return row(f.backlogs <= max ? "meets" : "not-met", { mine: `yours ${f.backlogs}` });
    }
    case "age": {
      const max = toNum(r.value);
      if (f.age === null || max === null) return row("add", { fix: "personal", fixText: "Add your date of birth" });
      return row(f.age <= max ? "meets" : "not-met", { mine: `yours ${f.age}` });
    }
    default:
      return row("self");
  }
}

export interface EligibilityCheck { rows: RuleRow[]; met: number; notMet: number; toAdd: number; selfCheck: number; summary: string; tone: "good" | "bad" | "info" }

/** All rules for a listing: its checked rules, plus the listing's year and branch when no rule covers them. */
export function eligibilityCheck(o: Opportunity, f: StudentFacts): EligibilityCheck {
  const rules = o.details?.eligibilityRules ?? [];
  const rows: RuleRow[] = [];
  const covers = (...k: EligibilityRule["kind"][]) => rules.some((r) => k.includes(r.kind));
  if (o.years.length && !covers("batch", "year")) rows.push({ id: "base-year", text: `Year: ${yearsLabel(o)}`, result: o.years.includes(f.year) ? "meets" : "not-met", mine: `yours ${stageLabel(f.year)}` });
  if (o.branches.length && !covers("branch")) rows.push({ id: "base-branch", text: `Branch: ${o.branches.join(", ")}`, result: o.branches.some((b) => sameBranch(b, f.branch)) ? "meets" : "not-met", mine: `yours ${f.branch}` });
  rows.push(...rules.map((r) => evaluateRule(r, f)));
  const met = rows.filter((r) => r.result === "meets").length, notMet = rows.filter((r) => r.result === "not-met").length;
  const toAdd = rows.filter((r) => r.result === "add").length, selfCheck = rows.filter((r) => r.result === "self").length;
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  const tail = selfCheck ? `, ${n(selfCheck, "to check yourself", "to check yourself")}` : "";
  const summary = !rows.length ? "Open to everyone"
    : notMet ? `${n(notMet, "rule", "rules")} not met${tail}`
    : toAdd ? `Add ${n(toAdd, "detail", "details")} so we can check${tail}`
    : selfCheck ? `You meet ${n(met, "rule", "rules")}${tail}`
    : `You meet all ${n(met, "rule", "rules")}`;
  return { rows, met, notMet, toAdd, selfCheck, summary, tone: notMet ? "bad" : toAdd || selfCheck ? "info" : "good" };
}

export interface SkillRow { skill: string; level: SkillNeed["level"]; have: boolean; resource?: FreeResource | undefined }
export interface SkillsMatch { rows: SkillRow[]; requiredHave: number; requiredTotal: number; missingRequired: SkillRow[] }
export function skillsMatch(needs: SkillNeed[] | undefined, f: StudentFacts, library: SkillEntry[] = SKILLS_SEED): SkillsMatch {
  const mine = new Set(f.skills.map((k) => (canonicalSkill(k, library) ?? k).toLowerCase()));
  const rows = (needs ?? []).map((n) => {
    const name = canonicalSkill(n.skill, library) ?? n.skill;
    const have = mine.has(name.toLowerCase());
    return { skill: name, level: n.level, have, resource: have ? undefined : resourceFor(name, library) };
  }).sort((a, b) => (a.level === b.level ? 0 : a.level === "required" ? -1 : 1));
  const req = rows.filter((r) => r.level === "required");
  return { rows, requiredHave: req.filter((r) => r.have).length, requiredTotal: req.length, missingRequired: req.filter((r) => !r.have) };
}
