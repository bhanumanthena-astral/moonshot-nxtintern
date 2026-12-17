import { describe, expect, it } from "vitest";
import { CLOSED_DEMO_IDS, siteName, DEMO_LISTINGS, LIVE_LISTINGS, LOST_IDS, OPPORTUNITIES, dashboardSections, deadlineLabel, worthINR, type Opportunity } from "@/lib/data";
import { toColumns } from "@/components/TimeframeBoard";
import { clampToPosted, deptPools, seedStudents } from "@/lib/institution";
import { lostForStudent } from "@/lib/missed";
import { isMiddleman } from "@/lib/apply-links";
import { DEMO_STUDENT, DEMO_TRACK } from "@/lib/demo-seed";

const base: Opportunity = { id: "x", title: "T", company: "C", category: "Internship", status: "Open now", mode: "Remote", location: "Online", international: false, years: [], branches: [], postedAt: "2026-12-01T00:00:00Z", description: "", eligibility: "", howToApply: "", applyUrl: "https://x.test" };

describe("live uploads", () => {
  it("are real, distinct listings with working links", () => {
    expect(LIVE_LISTINGS.length).toBeGreaterThan(400);
    const ids = OPPORTUNITIES.map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const o of LIVE_LISTINGS) {
      expect(o.applyUrl, o.id).toMatch(/^https:\/\//);
      expect(o.deadline, o.id).toBeTruthy();
      expect(o.title.trim().length, o.id).toBeGreaterThan(2);
      expect(o.interests?.length, o.id).toBeGreaterThan(0);
    }
  });
  it("are all students see, apart from closed samples kept for lost and missed", () => {
    const live = new Set(LIVE_LISTINGS.map((o) => o.id));
    const rest = OPPORTUNITIES.filter((o) => !live.has(o.id));
    expect(rest.map((o) => o.id).sort()).toEqual([...CLOSED_DEMO_IDS].sort());
    for (const o of rest) expect(deadlineLabel(o).text).toMatch(/^Closed on /);
  });
});

describe("apply links", () => {
  it("take students to the employer or organiser, never a job board", () => {
    const off = OPPORTUNITIES.filter((o) => isMiddleman(o.applyUrl) || isMiddleman(o.officialUrl)).map((o) => `${o.id} ${o.applyUrl}`);
    expect(off).toEqual([]);
    expect(isMiddleman("https://www.elitmus.com/jobs/33280")).toBe(true);
    expect(isMiddleman("https://fclpl.keka.com/careers/jobdetails/45655")).toBe(false);
  });
});

describe("apply button", () => {
  it("names the site briefly", () => {
    expect(siteName("https://visa.wd5.myworkdayjobs.com/Visa_Talent_Portal/job/x")).toBe("myworkdayjobs.com");
    expect(siteName("https://www.amazon.jobs/en-us/jobs/job/10622151")).toBe("amazon.jobs");
    expect(siteName("https://www.cdot.gov.in/")).toBe("cdot.gov.in");
    expect(siteName("https://careers.kotak.bank.in/x")).toBe("kotak.bank.in");
  });
});

describe("what a listing is worth", () => {
  it("never shows a prize too big to be real", () => {
    for (const o of OPPORTUNITIES) if (/prize/i.test(o.stipend ?? "")) expect(worthINR(o), `${o.title}: ${o.stipend}`).toBeLessThanOrEqual(100_000_000);
    expect(OPPORTUNITIES.find((o) => o.id === "techhybr-hackground-india-2-0-7cf5")?.stipend).toBe("₹50,000 prize");
  });
  it("counts prizes, converts currencies and spreads stipends over the internship", () => {
    expect(worthINR({ ...base, stipend: "₹4,00,000 prize" })).toBe(400000);
    expect(worthINR({ ...base, stipend: "$1,000 prize" })).toBe(85000);
    expect(worthINR({ ...base, stipend: "₹20,000 / month" })).toBe(40000);
    expect(worthINR({ ...base, stipend: "₹50,000 / month", duration: "3 months" })).toBe(150000);
    expect(worthINR({ ...base, stipend: "Paid" })).toBe(0);
  });
});

describe("Home board columns", () => {
  it("keeps a new listing with a far deadline out of Next week", () => {
    const now = Date.parse("2026-12-16T09:00:00Z");
    const far = { ...base, id: "far", postedAt: "2026-12-15T18:30:00Z", deadline: "2027-01-15T18:29:00Z" };
    const near = { ...base, id: "near", postedAt: "2026-12-15T18:30:00Z", deadline: "2026-12-27T18:29:00Z" };
    const first = { ...base, id: "first", deadline: "2026-12-18T18:29:00Z" }; // fills Recommended
    const cols = toColumns(dashboardSections([far, near, first], [], now), now);
    expect(cols.nextWeek.map((p) => p.o.id)).toEqual(["near"]);
    expect(cols.later.map((p) => p.o.id)).toEqual(["far"]);
  });
});

describe("institution history on live listings", () => {
  it("never comes before a listing went up", () => {
    const now = Date.parse("2026-12-17T00:00:00Z");
    const posted = { f1: "2026-12-10T00:00:00Z", f2: "2026-11-01T00:00:00Z" };
    const after = clampToPosted(seedStudents(["f1", "f2"], 400, now), posted);
    for (const s of after) for (const x of [...s.clicks, ...s.apps]) expect(+new Date(x.at)).toBeGreaterThanOrEqual(Date.parse(posted[x.oppId as "f1" | "f2"]));
    expect(after.some((s) => s.clicks.some((c) => c.oppId === "f1"))).toBe(true);
  });
  it("moves activity from before a posting to a listing that was already up", () => {
    const now = Date.parse("2026-12-17T00:00:00Z");
    const posted = { f1: "2026-12-10T00:00:00Z", f2: "2026-01-01T00:00:00Z" };
    const seeded = seedStudents(["f1", "f2"], 400, now);
    const after = clampToPosted(seeded, posted, () => ["f1", "f2"]);
    const count = (xs: typeof seeded) => xs.reduce((n, s) => n + s.clicks.length, 0);
    expect(count(after)).toBe(count(seeded));
    for (const s of after) for (const c of s.clicks) expect(+new Date(c.at)).toBeGreaterThanOrEqual(Date.parse(posted[c.oppId as "f1" | "f2"]));
  });
  it("gives each department its own kind of listing", () => {
    const list = [
      { id: "cs", postedAt: "2026-12-01T00:00:00Z", years: [], branches: ["Computer Science"] },
      { id: "mba", postedAt: "2026-12-01T00:00:00Z", years: [], branches: ["Business"] },
      { id: "ml", postedAt: "2026-12-01T00:00:00Z", years: [], branches: [], interests: ["AI and machine learning"] },
    ];
    const pool = deptPools(list);
    expect(pool("Computer Science", 3)).toEqual(["cs", "ml"]);
    expect(pool("MBA", 1)).toEqual(["mba"]);
  });
});

describe("lost opportunities", () => {
  it("shows Riya the closed listings she let slip, saved ones first", () => {
    const saved = DEMO_TRACK.map(([id]) => id);
    const appStatus = Object.fromEntries(DEMO_TRACK.filter(([, st]) => st !== "saved").map(([id, st]) => [id, st])) as Record<string, never>;
    const lost = lostForStudent(DEMO_LISTINGS, DEMO_STUDENT, { saved, appStatus, days: 90 });
    expect(lost.slice(0, 2).map((x) => x.o.id).sort()).toEqual(["gs-eng-intern", "uber-hacktag"]);
    expect(lost.every((x) => x.o.deadline && +new Date(x.o.deadline) < Date.now())).toBe(true);
    expect(lost.map((x) => x.o.id)).toEqual(expect.arrayContaining(LOST_IDS.filter((id) => id !== "ti-wish")));
  });
  it("skips listings off the student's interests unless they saved them", () => {
    const off = { ...base, id: "off", interests: ["Marketing"], deadline: new Date(Date.now() - 86400000).toISOString() };
    expect(lostForStudent([off], { year: 3, branch: "Computer Science", interests: ["Software development"] })).toHaveLength(0);
    expect(lostForStudent([off], { year: 3, branch: "Computer Science", interests: ["Software development"] }, { saved: ["off"] })).toHaveLength(1);
  });
});
