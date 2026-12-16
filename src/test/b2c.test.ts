import { describe, expect, it } from "vitest";
import { resolveCollege } from "@/lib/college-tagging";
import { matches, EMPTY_FILTERS, stageLabel, type Opportunity } from "@/lib/data";

describe("B2C sign-ups", () => {
  it("unmatched email joins NextIntern University", () => {
    expect(resolveCollege("me@gmail.com", undefined, { roster: [], coupons: [], colleges: [] })).toEqual({ college: "NextIntern University", collegeId: "nextintern", via: "none" });
  });
  it("labels before/after college", () => {
    expect(stageLabel(0)).toBe("Before college");
    expect(stageLabel(5)).toBe("After college");
  });
  it("after-college filter keeps open-to-all and drops year-only listings", () => {
    const o = (years: number[]) => ({ years, branches: [], category: "Internship", mode: "Remote", international: false }) as unknown as Opportunity;
    const f = { ...EMPTY_FILTERS, year: 5 };
    expect(matches(o([]), f)).toBe(true);
    expect(matches(o([3, 4]), f)).toBe(false);
  });
});
