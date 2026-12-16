import { describe, it, expect } from "vitest";
import { pipelineValue, responseRate } from "@/lib/applications";
import type { Opportunity } from "@/lib/data";
const o = (id: string, stipend?: string) => ({ id, stipend } as Opportunity);
const items = [o("a", "₹25k/month"), o("b", "₹1,00,000 prize"), o("c", "₹10k"), o("d", "₹5k")];
describe("pipeline", () => {
  it("counts only applied/shortlisted/interview value", () => {
    expect(pipelineValue(items, { a: "applied", b: "interview", c: "offer", d: "rejected" })).toBe(125000);
  });
  it("response rate is share of applied that heard back", () => {
    expect(responseRate(items, { a: "applied", b: "interview", c: "offer", d: "rejected" })).toBe(75);
    expect(responseRate(items, {})).toBe(0);
  });
});
