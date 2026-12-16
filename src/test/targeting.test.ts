import { describe, expect, it } from "vitest";
import { visibleTo } from "@/lib/live-opps";
import { REJECT_REASONS, SOURCE_ISSUE_REASONS } from "@/lib/seed";
import { STATUS_CHECK_LOCK_SECS, canDismiss } from "@/lib/status-check";
import type { Opportunity } from "@/lib/data";
import type { Student } from "@/lib/store";

const o = (audience?: Opportunity["audience"]) => ({ id: "x", audience } as Opportunity);
const s: Student = { email: "a@srmap.edu.in", name: "A", college: "SRM University", branch: "Computer Science", year: 2, semester: 3, mobile: "", batch: "CSE-A 2027" };

describe("manual posting targeting", () => {
  it("untargeted postings show to everyone", () => expect(visibleTo(o(), { ...s, college: "VIT Vellore" })).toBe(true));
  it("college-only posting hides from other colleges", () => expect(visibleTo(o({ college: "SRM University", batches: [] }), { ...s, college: "VIT Vellore" })).toBe(false));
  it("college-only posting shows to that college", () => expect(visibleTo(o({ college: "SRM University", batches: [] }), s)).toBe(true));
  it("batch posting hides from other batches", () => expect(visibleTo(o({ college: "SRM University", batches: ["ECE 2027"] }), s)).toBe(false));
  it("batch posting shows to the chosen batch", () => expect(visibleTo(o({ college: "SRM University", batches: ["CSE-A 2027"] }), s)).toBe(true));
});

describe("validator reject", () => {
  it("offers wrong source, expired and closed reasons", () => {
    expect(REJECT_REASONS).toContain("Wrong or untrusted source");
    expect(REJECT_REASONS).toContain("Expired / deadline passed");
    expect(REJECT_REASONS).toContain("Closed / no longer accepting");
  });
  it("source issues are a subset of reject reasons", () => SOURCE_ISSUE_REASONS.forEach((r) => expect(REJECT_REASONS).toContain(r)));
});

describe("sign-in status check", () => {
  it("is locked for 5 seconds", () => {
    expect(STATUS_CHECK_LOCK_SECS).toBe(5);
    expect(canDismiss(0, 4999)).toBe(false);
    expect(canDismiss(0, 5000)).toBe(true);
  });
});
