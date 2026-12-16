import { describe, expect, it } from "vitest";
import { activityOf, EMPTY_FILTER, exportRow, filterRows, metrics, rangeCounts, seedStudents, sortRows, type InstStudent } from "./institution";

const now = Date.parse("2026-11-17T12:00:00Z");
const base: InstStudent = { id: "x", name: "Test One", email: "t@srmap.edu.in", rollNo: "AP1", dept: "Civil", year: 2, joinedVia: "Email list", joinedAt: "2026-10-01T00:00:00Z", lastActive: "2026-11-15T00:00:00Z", streak: 0, profile: 60, saved: ["a", "b"],
  apps: [{ oppId: "a", status: "applied", at: "2026-11-10T00:00:00Z" }, { oppId: "b", status: "offer", at: "2026-11-12T00:00:00Z" }, { oppId: "c", status: "rejected", at: "2026-09-01T00:00:00Z" }, { oppId: "d", status: "interview", at: "2026-11-01T00:00:00Z" }], clicks: [{ oppId: "a", at: "2026-11-10T00:00:00Z" }] };

describe("institution metrics", () => {
  it("counts stages cumulatively", () => {
    const m = metrics(base, now);
    expect([m.applied, m.shortlisted, m.interviews, m.offers, m.rejected]).toEqual([4, 2, 2, 1, 1]);
    expect(m.responseRate).toBe(75);
  });
  it("activity: <=7 days active, <=21 at risk, else inactive", () => {
    expect([activityOf(7), activityOf(8), activityOf(21), activityOf(22)]).toEqual(["Active", "At risk", "At risk", "Inactive"]);
  });
  it("filters and sorts", () => {
    const rows = seedStudents(["o1", "o2", "o3", "o4", "o5"], 50, now).map((s) => ({ ...s, m: metrics(s, now) }));
    const offers = filterRows(rows, { ...EMPTY_FILTER, flag: "offer" });
    expect(offers.every((r) => r.m.offers > 0)).toBe(true);
    expect(filterRows(rows, { ...EMPTY_FILTER, q: rows[3]!.email }).map((r) => r.id)).toEqual([rows[3]!.id]);
    const s = sortRows(rows, "applied", "desc");
    expect(s[0]!.m.applied).toBeGreaterThanOrEqual(s.at(-1)!.m.applied);
  });
  it("range counts only include dates in range", () => {
    expect(rangeCounts([base], "2026-11-01", "2026-11-17")).toEqual({ signups: 0, active: 1, clicks: 1, applications: 3, offers: 1 });
  });
  it("export row carries metrics", () => {
    const r = exportRow({ ...base, m: metrics(base, now) });
    expect(r.Applied).toBe(4); expect(r.Offers).toBe(1); expect(r.Status).toBe("Active");
  });
});
