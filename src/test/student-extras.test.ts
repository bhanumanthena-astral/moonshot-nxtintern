import { describe, expect, it } from "vitest";
import { DEMO_LISTINGS, EMPTY_FILTERS, matches } from "@/lib/data";
import { DEMO_STUDENT, showcaseStory } from "@/lib/demo-seed";
import { SAMPLE_TRACK as DEMO_TRACK } from "./fixtures";
import { studentFacts } from "@/lib/eligibility";
import { agentProfile } from "@/lib/story";
import { skillGaps, gapLine } from "@/lib/skill-gaps";
import { applyFit, kitMinutes } from "@/lib/apply-fit";
import { missedForStudent, nextOpening } from "@/lib/missed";
import { seniorsFor, SENIORS } from "@/lib/seniors";
import { reminderPreview, DEFAULT_REMINDERS } from "@/lib/reminders";
import type { AppStatus } from "@/lib/store";

const s = DEMO_STUDENT;
const story = showcaseStory(s);
const facts = studentFacts(s, story);
const profile = agentProfile(s, story);
// The hand-made listings: their deadlines are offsets from today, so these checks hold on any day.
// (Live uploads carry real dates and close one by one.)
const mine = DEMO_LISTINGS.filter((o) => matches(o, { ...EMPTY_FILTERS, year: s.year, branch: s.branch }));
const saved = DEMO_TRACK.map(([id]) => id);
const appStatus = Object.fromEntries(DEMO_TRACK.filter(([, st]) => st !== "saved").map(([id, st]) => [id, st as AppStatus]));

describe("skill gaps across listings open to the student", () => {
  const gaps = skillGaps(mine, facts, { saved, appStatus });
  it("ranks the skill that completes the most listings first", () => {
    expect(gaps[0]!.skill).toBe("Data structures and algorithms");
    expect(gaps[0]!.completes.map((o) => o.id).sort()).toEqual(["codevita", "ge-vernova", "paypal-swe"]);
    expect(gaps[0]!.saved).toBe(2);
    expect(gapLine(gaps[0]!)).toBe("Completes 3 listings open to you, 2 of them saved");
    expect(gaps[0]!.resource?.url).toMatch(/^https:\/\//);
  });
  it("counts listings where a skill is the only one missing", () => {
    const ml = gaps.find((g) => g.skill === "Machine learning")!;
    expect(ml.completes.map((o) => o.id).sort()).toEqual(["hack4hack-ml", "lseg-aiml"]);
    expect(gaps.find((g) => g.skill === "Excel")!.completes.map((o) => o.id)).toEqual(["capone-ba"]);
  });
  it("never lists a skill the student has, and drops it once added", () => {
    expect(gaps.some((g) => g.skill === "Python" || g.skill === "Docker")).toBe(false);
    const after = skillGaps(mine, { ...facts, skills: [...facts.skills, "Data structures and algorithms"] }, { saved, appStatus });
    expect(after.some((g) => g.skill === "Data structures and algorithms")).toBe(false);
  });
});

describe("closing-soon cards: qualify and time to apply", () => {
  it("C-DOT: meets its rules, with a time estimate from the kit", () => {
    const f = applyFit(DEMO_LISTINGS.find((o) => o.id === "cdot-intern")!, facts, profile);
    expect(f.qualify).toBe("yes");
    expect(f.label).toBe("You meet 4 rules");
    expect(f.total).toBe(12);
    expect(f.ready).toBe(7);
    expect(f.minutes! % 5).toBe(0);
  });
  it("a missing required skill shows as the thing to fix", () => {
    const f = applyFit(DEMO_LISTINGS.find((o) => o.id === "lseg-aiml")!, facts, profile);
    expect(f.label).toBe("Missing Machine learning");
  });
  it("a failed rule is shown, not hidden", () => {
    const f = applyFit(DEMO_LISTINGS.find((o) => o.id === "qualcomm-hw")!, facts, profile);
    expect(f.qualify).toBe("no");
    expect(f.label).toMatch(/^Doesn't meet/);
  });
  it("time estimate never drops below 5 minutes", () => expect(kitMinutes([])).toBe(5));
});

describe("missed, but coming back", () => {
  const now = Date.UTC(2026, 11, 11, 7, 0);
  it("next opening rolls into next year when the month has passed", () => {
    expect(nextOpening(11, now).toISOString().slice(0, 10)).toBe("2027-11-01");
    expect(nextOpening(12, now).toISOString().slice(0, 10)).toBe("2027-12-01");
    expect(nextOpening(1, now).toISOString().slice(0, 10)).toBe("2027-01-01");
  });
  it("lists recently closed listings the student could have applied to, recurring first", () => {
    const m = missedForStudent(DEMO_LISTINGS, s, { saved, appStatus });
    expect(m.map((x) => x.o.id)).toEqual(["negd-winter", "hacktoberfest-2026", "sih-2026", "amazon-mlss", "gs-eng-intern", "uber-hacktag", "bosch-fmc", "meesho-dice", "srujan-2026"]);
    expect(m[0]!.nextLabel).toMatch(/^November 20\d\d$/);
    expect(m.at(-1)!.nextLabel).toBeUndefined();
    expect(m.at(-1)!.similar).toBeDefined();
    // Women-in-electronics internship is not open to a CSE student, so it is not hers to lose.
    expect(m.some((x) => x.o.id === "ti-wish")).toBe(false);
  });
  it("skips listings the student applied to", () => {
    const m = missedForStudent(DEMO_LISTINGS, s, { appStatus: { ...appStatus, "negd-winter": "applied" } });
    expect(m.some((x) => x.o.id === "negd-winter")).toBe(false);
  });
});

describe("seniors and reminders", () => {
  it("shows only seniors from the student's own college, matched by company", () => {
    const visa = DEMO_LISTINGS.find((o) => o.id === "visa-swe")!;
    expect(seniorsFor(visa, "SRM University").map((x) => x.id)).toEqual(["s1", "s2"]);
    expect(seniorsFor(visa, "IIT Madras")).toEqual([]);
    expect(SENIORS.every((x) => DEMO_LISTINGS.some((o) => o.company === x.company))).toBe(true);
  });
  it("builds the WhatsApp messages from the student's own data", () => {
    const msgs = reminderPreview({ opps: mine, saved, appStatus, prefs: DEFAULT_REMINDERS });
    expect(msgs.map((m) => m.kind)).toEqual(["deadline", "weekly"]);
    // C-DOT closes today, so its reminder has already gone; the next one due is PayPal's.
    expect(msgs[0]!.text[0]).toContain("Software Engineer Intern at PayPal closes tomorrow");
    expect(reminderPreview({ opps: mine, saved, appStatus, prefs: { deadline: false, weekly: true, log: true } })).toHaveLength(1);
  });
  it("adds the Friday nudge only while internship hours are short", () => {
    const log = { org: "SRM University NLP lab", hours: 108, target: 120, daysLeft: 17 };
    const msgs = reminderPreview({ opps: mine, saved, appStatus, prefs: DEFAULT_REMINDERS, log });
    expect(msgs.map((m) => m.kind)).toEqual(["deadline", "weekly", "log"]);
    expect(msgs[2]!.text.join(" ")).toContain("108 of 120 hours, 17 days before the deadline");
    expect(reminderPreview({ opps: mine, saved, appStatus, prefs: DEFAULT_REMINDERS, log: { ...log, hours: 120 } }).map((m) => m.kind)).not.toContain("log");
    expect(reminderPreview({ opps: mine, saved, appStatus, prefs: { ...DEFAULT_REMINDERS, log: false }, log }).map((m) => m.kind)).not.toContain("log");
  });
});
