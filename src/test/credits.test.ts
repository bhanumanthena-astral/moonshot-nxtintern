import { describe, expect, it } from "vitest";
import {
  DEFAULT_RULES, allDone, byDepartment, canSubmit, creditChecks, creditHours, creditStatus, daysLeft, demoCreditFile, durationWeeks, entryDateFor, entryProblem,
  fitsCredit, internHours, internshipProblem, journey, liveRecord, mentorCovers, nextStep, pace, paceLine, passesAll, recordChecks, ruleFor, seedRecord, statusCounts,
  storyHas, todos, weekEnd, weekToLog, weeksOf, withDecision,
  type CreditFile, type CreditInternship,
} from "@/lib/credits";

const btech = ruleFor(DEFAULT_RULES, "Computer Science", 3)!;
const now = Date.UTC(2026, 11, 14, 7, 0);
const nlp = (f: CreditFile) => f.internships.find((i) => i.id === "nlp")!;
const patch = (f: CreditFile, id: string, p: Partial<CreditInternship>): CreditFile => ({ ...f, internships: f.internships.map((i) => (i.id === id ? { ...i, ...p } : i)) });

describe("college rules", () => {
  it("finds the rule for a student's programme and year only", () => {
    expect(btech).toMatchObject({ hours: 120, credits: 4, afterSemester: 4 });
    expect(ruleFor(DEFAULT_RULES, "Computer Science", 2)).toBeUndefined();
    expect(ruleFor(DEFAULT_RULES, "MBA", 2)?.combine).toBe(false);
  });
  it("counts days left to the end of the deadline day in India", () => {
    expect(daysLeft("2026-12-31", now)).toBe(17);
    expect(daysLeft("2026-12-14", now)).toBe(0);
  });
});

describe("Riya's demo file", () => {
  const f = demoCreditFile(now);
  it("starts 12 hours short with only the offer letter", () => {
    expect(creditHours(f, btech)).toBe(108);
    expect(creditStatus(f, btech)).toBe("logging");
    const c = Object.fromEntries(creditChecks(f, btech).map((x) => [x.k, x.done]));
    expect(c).toEqual({ internship: true, hours: false, "doc:offer": true, "doc:certificate": false, "doc:report": false, mentor: false });
  });
  it("the Hevo Data offer stays on the record without counting", () => {
    expect(f.internships.find((i) => i.id === "hevo")!.forCredit).toBe(false);
    expect(creditChecks(f, btech).some((c) => c.k === "noc")).toBe(false);
  });
  it("walks through to approval", () => {
    let g = patch(f, "nlp", { entries: [...nlp(f).entries, { id: "x", date: "2026-12-18", hours: 12, note: "Final talk" }], docs: { ...nlp(f).docs, certificate: { name: "c.pdf", at: "" }, report: { name: "r.pdf", at: "" } } });
    expect(creditStatus(g, btech)).toBe("logging");
    g = patch(g, "nlp", { mentorOk: { at: "", hours: 120 } });
    expect(creditStatus(g, btech)).toBe("ready");
    expect(canSubmit(g, btech)).toBe(true);
    g = { ...g, submittedAt: "2026-12-14T08:00:00Z" };
    expect(creditStatus(g, btech)).toBe("submitted");
    g = { ...g, review: { decision: "changes", at: "2026-12-14T09:00:00Z", by: "TPO", note: "Add the report" } };
    expect(creditStatus(g, btech)).toBe("changes");
    expect(canSubmit(g, btech)).toBe(true);
    g = { ...g, submittedAt: "2026-12-14T10:00:00Z" };
    expect(creditStatus(g, btech)).toBe("submitted");
    g = { ...g, review: { decision: "approved", at: "2026-12-14T11:00:00Z", by: "TPO", credits: 4 } };
    expect(creditStatus(g, btech)).toBe("approved");
  });
  it("mentor confirmation stops covering once more hours are logged", () => {
    const i = { ...nlp(f), mentorOk: { at: "", hours: 108 } };
    expect(mentorCovers(i)).toBe(true);
    expect(mentorCovers({ ...i, entries: [...i.entries, { id: "y", date: "2026-12-18", hours: 4, note: "x" }] })).toBe(false);
  });
});

describe("weeks, pace and the next step", () => {
  const f = demoCreditFile(now);
  it("Riya is in the last week of an internship that ends this Friday", () => {
    expect(weekEnd("2026-12-14")).toBe("2026-12-18");
    expect(weekEnd("2026-12-19")).toBe("2026-12-25");
    const w = weeksOf(nlp(f), now);
    expect(w).toHaveLength(10);
    expect(w.filter((x) => x.state === "logged")).toHaveLength(9);
    expect(w.at(-1)).toMatchObject({ end: "2026-12-18", state: "current" });
    expect(weekToLog(nlp(f), now)).toBe("2026-12-18");
    expect(entryDateFor({ start: "2026-12-01", end: "2026-12-16" }, "2026-12-18")).toBe("2026-12-16");
  });
  it("forecasts when the hours will be in, and warns when they won't", () => {
    const p = pace(f, btech, now)!;
    expect(p).toMatchObject({ left: 12, perWeek: 12, finish: "2026-12-18", onTrack: true });
    expect(paceLine(p, btech)).toBe("At your usual 12 hours a week, you'll reach 120 by 18 Dec, 13 days before the deadline.");
    const slow = patch(f, "nlp", { end: "2026-12-31", entries: nlp(f).entries.map((e, k) => ({ ...e, hours: k < 5 ? 12 : 2 })) });
    const q = pace(slow, btech, now)!;
    expect(q.onTrack).toBe(false);
    expect(paceLine(q, btech)).toMatch(/after the 31 Dec deadline\. Log about \d+ hours a week/);
    expect(paceLine(pace(patch(f, "nlp", { end: "2026-12-10" }), btech, now)!, btech)).toMatch(/^Your internship ended on 10 Dec/);
    expect(pace({ internships: [] }, btech, now)).toBeNull();
  });
  it("names one next step and keeps the rest in order", () => {
    expect(nextStep(f, btech, now)).toMatchObject({ kind: "hours", id: "nlp", left: 12 });
    expect(todos(f, btech, now).map((t) => (t.kind === "doc" ? t.doc : t.kind))).toEqual(["hours", "certificate", "report", "mentor", "noc"]);
    expect(todos(f, btech, now).at(-1)).toMatchObject({ kind: "noc", id: "hevo", credit: false });
    const logged = patch(f, "nlp", { entries: [...nlp(f).entries, { id: "x", date: "2026-12-18", hours: 12, note: "Talk" }], docs: { ...nlp(f).docs, certificate: { name: "c", at: "" }, report: { name: "r", at: "" } } });
    expect(nextStep(logged, btech, now)).toMatchObject({ kind: "mentor", hours: 120, waiting: false });
    const asked = patch(logged, "nlp", { mentorAsk: { at: "2026-12-14T08:00:00Z" } });
    expect(nextStep(asked, btech, now)).toMatchObject({ kind: "mentor", waiting: true });
    expect(nextStep(patch(asked, "nlp", { mentorOk: { at: "2026-12-14T08:01:00Z", hours: 120 } }), btech, now)).toEqual({ kind: "submit" });
    expect(nextStep({ internships: [] }, btech, now)).toEqual({ kind: "add" });
    expect(journey(f, btech, now).map((s) => s.done)).toEqual([true, true, false, false, false]);
  });
  it("tells which listings are long enough for the credit", () => {
    expect(["10–12 weeks", "Up to 6 months", "One semester, full-time", "6 or 12 months", "3 days"].map((d) => Math.round(durationWeeks(d) ?? -1))).toEqual([10, 26, 16, 26, 0]);
    expect(fitsCredit({ category: "Internship", duration: "8–10 weeks" }, btech)).toBe(true);
    expect(fitsCredit({ category: "Internship", duration: "2 weeks" }, btech)).toBe(false);
    expect(fitsCredit({ category: "Hackathon", duration: "6 weeks" }, btech)).toBe(false);
    expect(fitsCredit({ category: "Internship" }, btech)).toBe(false);
  });
  it("spots an internship that's already in My Story", () => {
    expect(storyHas([{ role: "Research intern", org: "SRM University NLP lab" }], nlp(f))).toBe(true);
    expect(storyHas([{ role: "Web team volunteer", org: "College tech fest" }], nlp(f))).toBe(false);
  });
});

describe("hours, NOC and input checks", () => {
  const base: CreditInternship = { id: "a", org: "TCS", role: "Intern", mode: "Company", start: "2026-05-01", end: "2026-06-30", mentor: "M", mentorEmail: "m@tcs.com", forCredit: true, entries: [{ id: "1", date: "2026-05-10", hours: 80, note: "x" }], docs: {} };
  const two: CreditFile = { internships: [base, { ...base, id: "b", mode: "On campus", entries: [{ id: "2", date: "2026-06-10", hours: 60, note: "y" }] }] };
  it("adds hours across internships only when the college allows it", () => {
    expect(creditHours(two, btech)).toBe(140);
    expect(creditHours(two, { combine: false })).toBe(80);
    expect(internHours(base)).toBe(80);
  });
  it("an outside internship for credit needs a NOC", () => {
    expect(creditChecks(two, btech).find((c) => c.k === "noc")!.done).toBe(false);
    const issued = { internships: [{ ...base, noc: { state: "issued" as const, at: "" } }, two.internships[1]!] };
    expect(creditChecks(issued, btech).find((c) => c.k === "noc")!.done).toBe(true);
    expect(allDone(issued, btech)).toBe(false);
  });
  it("checks entries and new internships", () => {
    expect(entryProblem(base, { date: "2026-07-05", hours: 5, note: "x" })).toMatch(/between/);
    expect(entryProblem(base, { date: "2026-05-20", hours: 0, note: "x" })).toMatch(/Hours/);
    expect(entryProblem(base, { date: "2026-05-20", hours: 8, note: "Built a form" })).toBeNull();
    expect(internshipProblem({ ...base, mentorEmail: "nope" })).toMatch(/email/);
    expect(internshipProblem({ ...base, end: "2026-04-01" })).toMatch(/before/);
    expect(internshipProblem(base)).toBeNull();
  });
});

describe("the placement cell's view", () => {
  const students = Array.from({ length: 2000 }, (_, i) => ({ id: `st${i}`, name: `S${i}`, rollNo: `R${i}`, dept: i % 2 ? "Computer Science" : "Civil", year: 3 }));
  const recs = students.map((s) => seedRecord(s, btech, now));
  it("is the same on every load", () => expect(seedRecord(students[5]!, btech, now)).toEqual(recs[5]));
  it("Computer Science is further along than Civil", () => {
    const d = Object.fromEntries(byDepartment(recs).map((x) => [x.dept, x]));
    expect(d["Computer Science"]!.approvedPct).toBeGreaterThan(d["Civil"]!.approvedPct);
    expect(d["Civil"]!.nonePct).toBeGreaterThan(d["Computer Science"]!.nonePct);
  });
  it("every status appears, and most submissions pass every check", () => {
    const c = statusCounts(recs);
    expect(Object.values(c).every((n) => n > 0)).toBe(true);
    const sub = recs.filter((r) => r.status === "submitted");
    expect(sub.filter((r) => passesAll(r, btech)).length / sub.length).toBeGreaterThan(0.75);
    expect(recs.filter((r) => r.status === "approved").every((r) => passesAll(r, btech))).toBe(true);
  });
  it("records carry the college's decision", () => {
    const r = recs.find((x) => x.status === "submitted")!;
    expect(withDecision(r, { decision: "approved", at: "t" }).status).toBe("approved");
    expect(withDecision(r, { decision: "changes", at: "t", note: "Add the report" })).toMatchObject({ status: "changes", note: "Add the report" });
  });
  it("shows the live student's file with the same checks", () => {
    const rec = liveRecord({ id: "me", name: "Riya Sharma", rollNo: "AP23", dept: "Computer Science", year: 3 }, demoCreditFile(now), btech);
    expect(rec).toMatchObject({ live: true, status: "logging", hours: 108, docs: ["offer"], mentorOk: false, org: "SRM University NLP lab" });
    expect(recordChecks(rec, btech).filter((c) => !c.done).map((c) => c.k)).toEqual(["hours", "doc:certificate", "doc:report", "mentor"]);
  });
});
