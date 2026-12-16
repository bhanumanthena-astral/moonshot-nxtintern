import { describe, expect, it, vi } from "vitest";
import { resolveCollege } from "@/lib/college-tagging";
import { matches, EMPTY_FILTERS, stageLabel, type Opportunity } from "@/lib/data";

describe("B2C sign-ups", () => {
  it("unmatched email joins Nxtintern University", () => {
    expect(resolveCollege("me@gmail.com", undefined, { roster: [], coupons: [], colleges: [] })).toEqual({ college: "Nxtintern University", collegeId: "nxtintern", via: "none" });
  });
  it("keeps previously saved college links and targeted messages together", async () => {
    vi.resetModules();
    localStorage.setItem("ni-colleges-v5", JSON.stringify([{ id: "nextintern", name: "NextIntern University", domain: "nextintern.in", active: true }]));
    localStorage.setItem("ni-roster-v2", JSON.stringify([{ email: "me@gmail.com", collegeId: "nextintern" }]));
    localStorage.setItem("ni-coupons", JSON.stringify([{ code: "MY-CODE", collegeId: "nextintern" }]));
    localStorage.setItem("ni-notices-v3", JSON.stringify([{ id: "mine", audience: "NextIntern University" }]));
    localStorage.setItem("ni-manual", JSON.stringify([{ audience: { college: "NextIntern University", batches: [] } }]));
    localStorage.setItem("ni-templates", JSON.stringify([{ id: "t3", body: "🎯 NextIntern: custom message" }]));
    localStorage.setItem("ni-accounts-v2", JSON.stringify([{ id: "v0", role: "Validator", email: "priya.menon@nextintern.com" }]));
    try {
      const { previewCollege } = await import("@/lib/college-join");
      const { noticesStore, manualStore, templatesStore, accountsStore } = await import("@/lib/demo-stores");
      const college = "Nxtintern University";
      expect(previewCollege("me@gmail.com")).toEqual({ college, collegeId: "nxtintern", via: "roster" });
      expect(previewCollege("other@gmail.com", "MY-CODE")).toMatchObject({ college, via: "code" });
      expect(previewCollege("other@nxtintern.in")).toMatchObject({ college, via: "domain" });
      expect(noticesStore.get()[0]?.audience).toBe(college);
      expect(manualStore.get()[0]?.audience?.college).toBe(college);
      expect(templatesStore.get()[0]?.body).toBe("🎯 Nxtintern: custom message");
      expect(accountsStore.get()[0]?.email).toBe("priya.menon@nxtintern.com");
    } finally {
      localStorage.clear();
      vi.resetModules();
    }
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
