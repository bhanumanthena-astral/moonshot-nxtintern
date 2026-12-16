import { describe, expect, it } from "vitest";
import { EMPTY_FILTERS, groupOpportunities, matches } from "@/lib/data";
import { SAMPLE as OPPORTUNITIES, sample as getOpportunity } from "./fixtures";

describe("student opportunity rules", () => {
  it("year filter hides items limited to other years but keeps open-to-all items", () => {
    const list = OPPORTUNITIES.filter((o) => matches(o, { ...EMPTY_FILTERS, year: 1 }));
    expect(list.some((o) => o.id === "wtw-actuarial")).toBe(false);
    expect(list.some((o) => o.id === "yugmora")).toBe(true);
  });
  it("groups a same-day deadline under closing today", () => {
    const g = groupOpportunities(OPPORTUNITIES);
    expect(g.today.map((o) => o.id)).toContain("cdot-intern");
    expect(g.always.map((o) => o.id)).toContain("kaggle");
  });
  it("search matches company names", () => {
    expect(OPPORTUNITIES.filter((o) => matches(o, { ...EMPTY_FILTERS, q: "fampay" })).map((o) => o.id)).toEqual(["fampay-backend"]);
  });
});

import { dashboardSections, deadlineLabel, SECTION_ORDER } from "@/lib/data";
describe("design book dashboard rules", () => {
  it("places each item in exactly one section (one-section rule)", () => {
    const s = dashboardSections(OPPORTUNITIES, ["Software development"]);
    const ids = SECTION_ORDER.flatMap((k) => s[k].map((p) => p.o.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("never shows expired items on the dashboard", () => {
    const s = dashboardSections(OPPORTUNITIES);
    expect(SECTION_ORDER.flatMap((k) => s[k].map((p) => p.o.id))).not.toContain("negd-winter");
  });
  it("a pick that closes today stays in Closing today", () => {
    const s = dashboardSections(OPPORTUNITIES, ["Software development"]);
    expect(s.today.map((p) => p.o.id)).toContain("cdot-intern");
    expect(s.picks.map((p) => p.o.id)).not.toContain("cdot-intern");
    expect(s.picks.length).toBeLessThanOrEqual(5);
  });
  it("writes deadlines in words", () => {
    expect(deadlineLabel(getOpportunity("cdot-intern")!).text).toMatch(/^Closes today, /);
    expect(deadlineLabel(getOpportunity("negd-winter")!).text).toMatch(/^Closed on /);
    expect(deadlineLabel(getOpportunity("kaggle")!).text).toBe("Always open");
  });
});

import { endOfSundayIST, quickMatch } from "@/lib/data";
describe("quick filters", () => {
  it("Close by Sunday ends Sunday 23:59 IST", () => {
    const wed = Date.UTC(2026, 10, 18, 6); // Wed 18 Nov 2026
    expect(new Date(endOfSundayIST(wed)).toISOString()).toBe("2026-11-22T18:29:59.000Z");
  });
  it("Within 10 days excludes day 11", () => {
    const now = Date.now();
    const o = { id: "x", title: "", company: "", category: "Internship", status: "Open now", mode: "Remote", location: "", international: false, years: [], branches: [], postedAt: new Date(now).toISOString(), description: "", eligibility: "", howToApply: "", applyUrl: "" } as const;
    expect(quickMatch({ ...o, years: [], branches: [], deadline: new Date(now + 9 * 86400000).toISOString() }, "ten", 0, now)).toBe(true);
    expect(quickMatch({ ...o, years: [], branches: [], deadline: new Date(now + 11 * 86400000).toISOString() }, "ten", 0, now)).toBe(false);
  });
});

import { matches as m2, sortOpportunities, payValue, EMPTY_FILTERS as EF, daysLeft } from "@/lib/data";
import { SAMPLE as OPS } from "./fixtures";
import { describe as d2, it as i2, expect as e2 } from "vitest";
d2("explore filters", () => {
  i2("closing this week keeps only items closing within 7 days", () => {
    const r = OPS.filter((o) => m2(o, { ...EF, closing: "week" }));
    e2(r.length).toBeGreaterThan(0);
    e2(r.every((o) => (daysLeft(o) ?? 99) <= 7)).toBe(true);
  });
  i2("highest pay sorts by stipend amount", () => {
    const r = sortOpportunities(OPS, "pay");
    e2(payValue(r[0]!)).toBeGreaterThanOrEqual(payValue(r[1]!));
    e2(payValue({ ...OPS[0]!, stipend: "₹1,10,000 / month" })).toBe(110000);
  });
});
