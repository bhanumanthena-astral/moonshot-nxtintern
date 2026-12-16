import { describe, expect, it } from "vitest";
import type { Opportunity } from "@/lib/data";
import { sample as getOpportunity } from "./fixtures";
import { eligibilityCheck, evaluateRule, skillsMatch, studentFacts } from "@/lib/eligibility";
import { applicationKit, kitItem, limitWordsOf, motivationDraft, wordCount } from "@/lib/kit";
import { canonicalSkill, suggestSkill } from "@/lib/skills";
import { EMPTY_STORY, agentProfile, type StudentStory } from "@/lib/story";
import { DEMO_STUDENT, showcaseStory } from "@/lib/demo-seed";
import type { Student } from "@/lib/store";

const riya = DEMO_STUDENT;
const riyaStory = showcaseStory(riya);
const facts = studentFacts(riya, riyaStory);

describe("student facts", () => {
  it("reads CGPA, degree type, graduation year and backlogs from My Story", () => {
    expect(facts).toMatchObject({ cgpa: 9.12, percent: null, degreeType: "B.Tech", gradYear: 2027, backlogs: 0, year: 3 });
  });
  it("reads a percentage and works out the degree from the course name", () => {
    const st: StudentStory = { ...EMPTY_STORY, education: [{ id: "e", level: "Degree", institution: "X", course: "BE Mechanical", score: "78%", startYear: "2024", endYear: "2028" }] };
    expect(studentFacts({ ...riya, year: 2 }, st)).toMatchObject({ cgpa: null, percent: 78, degreeType: "BE", backlogs: null });
  });
});

describe("Can I apply?", () => {
  it("checks the C-DOT rules for Riya: meets what can be checked, leaves the rest to her", () => {
    const c = eligibilityCheck(getOpportunity("cdot-intern")!, facts);
    const by = Object.fromEntries(c.rows.map((r) => [r.id, r.result]));
    expect(by).toMatchObject({ r2: "meets", r3: "meets", r5: "meets", r6: "meets", r1: "self", r4: "self", r7: "self" });
    expect(c.notMet).toBe(0);
    expect(c.summary).toBe("You meet 4 rules, 3 to check yourself");
  });
  it("says what to add when My Story is missing a detail", () => {
    const empty = studentFacts(riya, EMPTY_STORY);
    const c = eligibilityCheck(getOpportunity("cdot-intern")!, empty);
    expect(c.rows.find((r) => r.id === "r5")).toMatchObject({ result: "add", fix: "education" });
    expect(c.summary.startsWith("Add ")).toBe(true);
  });
  it("flags a branch the listing doesn't take", () => {
    const c = eligibilityCheck(getOpportunity("qualcomm-hw")!, facts);
    expect(c.rows.find((r) => r.id === "base-branch")!.result).toBe("not-met");
    expect(c.rows.find((r) => r.id === "r1")!.result).toBe("meets");
  });
  it("handles CGPA against a percentage rule and the reverse", () => {
    expect(evaluateRule({ id: "x", kind: "cgpa", value: "7", text: "", status: "confirmed" }, { ...facts, cgpa: null, percent: 65 }).result).toBe("not-met");
    expect(evaluateRule({ id: "x", kind: "percent", value: "70", text: "", status: "confirmed" }, { ...facts, cgpa: 8, percent: null }).result).toBe("meets");
    expect(evaluateRule({ id: "x", kind: "backlogs", value: "0", text: "", status: "confirmed" }, { ...facts, backlogs: 2 }).result).toBe("not-met");
    expect(evaluateRule({ id: "x", kind: "batch", value: "2027,2028", text: "", status: "confirmed" }, facts).result).toBe("meets");
  });
  it("keeps the old year and branch check for listings without rules", () => {
    const o = getOpportunity("paypal-swe")!;
    expect(eligibilityCheck(o, facts).rows.map((r) => r.id)).toEqual(["base-year", "base-branch"]);
  });
});

describe("skills", () => {
  it("matches through synonyms and offers a free resource for missing ones", () => {
    expect(canonicalSkill("ReactJS")).toBe("React");
    expect(canonicalSkill("c/c++")).toBe("C++");
    expect(suggestSkill("Reac")).toBe("React");
    const m = skillsMatch(getOpportunity("lseg-aiml")!.details!.skillNeeds, facts);
    expect(m.requiredHave).toBe(1); // Python yes; Machine learning not listed by name in Riya's skills
    expect(m.missingRequired[0]!.skill).toBe("Machine learning");
    expect(m.missingRequired[0]!.resource?.url).toMatch(/^https:\/\//);
  });
});

describe("application kit", () => {
  const profile = agentProfile(riya, riyaStory);
  it("fills C-DOT's form fields and documents from My Story", () => {
    const kit = applicationKit(getOpportunity("cdot-intern")!, profile);
    const by = Object.fromEntries(kit.items.map((i) => [i.q.id, i]));
    expect(by["f1"]!.draft).toBe("Riya Sharma");
    expect(by["f6"]!.draft).toBe("9.12 CGPA");
    expect(by["f12"]!.doc).toBe("Riya_Sharma_Resume_2026.pdf");
    expect(by["f8"]!.missing?.section).toBe("documents"); // no NOC uploaded yet
    expect(by["f7"]!.own).toBe(true); // availability: she writes it
    expect(kit.items.every((i) => !i.draft || !/undefined|\{|\}/.test(i.draft))).toBe(true);
  });
  it("drafts a 'Why us' answer inside the word limit, from her own details only", () => {
    const o = { ...getOpportunity("visa-swe")!, title: "Frontend Developer Intern", company: "Razorpay" } as Opportunity;
    const d = motivationDraft(profile, o, "why", 60);
    expect(wordCount(d.text)).toBeLessThanOrEqual(60);
    expect(d.text).toContain("SRM University");
    expect(d.text).toContain("Razorpay");
    expect(limitWordsOf("150 words")).toBe(150);
  });
  it("asks for missing details instead of leaving gaps", () => {
    const bare: Student = { ...riya, name: "Arjun" };
    const p = agentProfile(bare, EMPTY_STORY);
    const it = kitItem({ id: "q", label: "Why do you want to join?", type: "long", required: true, answerFrom: "why", status: "confirmed" }, p, getOpportunity("visa-swe")!);
    expect(it.draft).toBeUndefined();
    expect(it.missing?.section).toBe("summary");
  });
  it("lists the most relevant project first", () => {
    const it = kitItem({ id: "q", label: "Links to ML projects", type: "long", required: false, answerFrom: "projects", status: "confirmed" }, profile, getOpportunity("lseg-aiml")!);
    expect(it.draft?.split("\n")[0]).toContain("KisanMitra");
  });
});
