import { describe, expect, it } from "vitest";
import { delta, previous, rangeFor, bucket, pointsIn } from "./analytics";
import { checkCoupon, resolveCollege, parseEmails } from "./college-tagging";
import { mergeOpportunities } from "./live-opps";
import type { College, Coupon } from "./seed";

const T = "2026-11-17";
describe("analytics ranges", () => {
  it("30 days ends today, starts 29 days earlier", () => { const r = rangeFor("30d", T); expect([r.from, r.to, r.days]).toEqual(["2026-10-19", T, 30]); });
  it("60 days", () => expect(rangeFor("60d", T).from).toBe("2026-09-19"));
  it("6 months is 182 days", () => expect(rangeFor("6m", T).days).toBe(182));
  it("previous period is same length, right before", () => { const p = previous(rangeFor("30d", T)); expect([p.from, p.to]).toEqual(["2026-09-19", "2026-10-18"]); });
  it("delta", () => { expect(delta(120, 100)).toBe(20); expect(delta(5, 0)).toBeNull(); });
  it("weekly buckets past 90 days", () => { const pts = pointsIn({ from: "0000", to: "9999", days: 365, label: "" }); expect(bucket(pts).length).toBe(Math.ceil(pts.length / 7)); });
});

const colleges: College[] = [{ id: "a", name: "A Univ", city: "", state: "", plan: "Free", students: 0, active: true, domain: "a.edu" }, { id: "b", name: "B Univ", city: "", state: "", plan: "Free", students: 0, active: true, domain: "b.edu" }];
const cp = (o: Partial<Coupon>): Coupon => ({ id: "c", collegeId: "b", code: "B-1234", label: "", maxUses: null, expiresAt: null, paused: false, note: "", createdAt: "", redemptions: [], ...o });
describe("coupon rules", () => {
  it("case-insensitive", () => expect(checkCoupon("b-1234", [cp({})], colleges).ok).toBe(true));
  it("used up at limit", () => expect(checkCoupon("B-1234", [cp({ maxUses: 1, redemptions: [{ email: "x", at: "" }] })], colleges).ok).toBe(false));
  it("expired", () => expect(checkCoupon("B-1234", [cp({ expiresAt: "2020-01-01" })], colleges).ok).toBe(false));
  it("paused", () => expect(checkCoupon("B-1234", [cp({ paused: true })], colleges).ok).toBe(false));
});
describe("tagging order", () => {
  const d = { roster: [{ id: "r", collegeId: "a", email: "x@gmail.com", addedAt: "" }], coupons: [cp({})], colleges };
  it("listed email beats code", () => expect(resolveCollege("X@gmail.com", "B-1234", d).collegeId).toBe("a"));
  it("code beats domain", () => expect(resolveCollege("y@a.edu", "B-1234", d).collegeId).toBe("b"));
  it("domain match", () => expect(resolveCollege("y@a.edu", "", d).collegeId).toBe("a"));
  it("else independent", () => expect(resolveCollege("y@gmail.com", "", d).via).toBe("none"));
  it("parses emails, drops bad and repeats", () => expect(parseEmails("a@x.in, a@x.in bad b@y.com")).toEqual({ valid: ["a@x.in", "b@y.com"], invalid: ["bad"], duplicatesInInput: 1 }));
});
describe("student feed", () => {
  it("manual entries appear and auto-closed ones close", () => {
    const p = { title: "T", company: "C", category: "Event" as const, mode: "Remote" as const, location: "", international: false, years: [], branches: [], stipend: "", deadline: "2099-01-01", applyUrl: "https://x", eligibility: "" };
    const out = mergeOpportunities([], [{ ...p, id: "1", createdAt: "2026-01-01" }], [], { "m-1": "2020-01-01" });
    expect(out[0]!.id).toBe("m-1"); expect(out[0]!.deadline).toBe("2020-01-01");
  });
});

import { wouldClose } from "./auto-close";
describe("auto-close rules", () => {
  const o = (id: string, deadline?: string, postedAt = "2026-01-01") => ({ id, deadline, postedAt } as never);
  const now = +new Date("2026-11-17T12:00:00Z");
  const rule = (kind: "deadline" | "stale", param: number) => ({ id: "r", name: "", description: "", enabled: true, closedLast7d: 0, kind, param });
  it("deadline rule waits for the grace hours", () => {
    const list = [o("a", "2026-11-17T10:00:00Z")];
    expect(wouldClose(rule("deadline", 0), list, {}, now)).toHaveLength(1);
    expect(wouldClose(rule("deadline", 6), list, {}, now)).toHaveLength(0);
  });
  it("stale closes no-deadline items older than N days, skips already closed", () => {
    const list = [o("a", undefined, "2026-09-01"), o("b", undefined, "2026-11-10")];
    expect(wouldClose(rule("stale", 30), list, {}, now).map((x) => x.id)).toEqual(["a"]);
    expect(wouldClose(rule("stale", 30), list, { a: "x" }, now)).toHaveLength(0);
  });
});
