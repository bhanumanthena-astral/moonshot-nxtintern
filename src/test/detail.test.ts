import { describe, expect, it } from "vitest";
import { OPPORTUNITIES, eligibilityMatch, isClosed, similarOpportunities } from "@/lib/data";

describe("opportunity page helpers", () => {
  it("similar excludes itself and closed items", () => {
    for (const o of OPPORTUNITIES) {
      const s = similarOpportunities(o, 3);
      expect(s.length).toBeLessThanOrEqual(3);
      expect(s.some((x) => x.id === o.id || isClosed(x))).toBe(false);
    }
  });
  it("eligibility matches year and branch", () => {
    const o = { ...OPPORTUNITIES[0]!, years: [2, 3], branches: ["Electronics"] };
    expect(eligibilityMatch(o, { year: 2, branch: "Electronics" }).all).toBe(true);
    expect(eligibilityMatch(o, { year: 4, branch: "Electronics" }).year).toBe(false);
    expect(eligibilityMatch({ ...o, years: [], branches: [] }, { year: 4, branch: "Civil" }).all).toBe(true);
  });
});
