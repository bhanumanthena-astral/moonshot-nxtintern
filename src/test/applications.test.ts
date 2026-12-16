import { describe, expect, it } from "vitest";
import { applicationGroups, applicationStats, moneyValue, nextSteps, stageDetails } from "@/lib/applications";
import type { Opportunity } from "@/lib/data";

const now = Date.parse("2026-11-17T00:00:00Z");
const o = (id: string, hours: number | null, stipend?: string) => ({ id, title: id, deadline: hours == null ? null : new Date(now + hours * 3600000).toISOString(), stipend }) as unknown as Opportunity;

describe("applications", () => {
  it("groups by stage", () => {
    const g = applicationGroups([o("a", 10), o("b", 100), o("c", 5), o("d", 5)], { b: "applied", c: "offer", d: "rejected" }, now);
    expect(g.todo.map((x) => x.id)).toEqual(["a"]);
    expect(g.waiting.map((x) => x.id)).toEqual(["b"]);
    expect(g.forward.map((x) => x.id)).toEqual(["c"]);
    expect(g.past.map((x) => x.id)).toEqual(["d"]);
  });
  it("counts the funnel and offer value", () => {
    const s = applicationStats([o("a", 10), o("b", 10), o("c", 10, "₹1,00,000 prize")], { b: "interview", c: "offer" });
    expect(s.funnel.map((f) => f.n)).toEqual([3, 2, 2, 2, 1]);
    expect(s.offerValue).toBe(100000);
  });
  it("parses money", () => { expect(moneyValue("₹25k/month")).toBe(25000); expect(moneyValue("₹2 lakh")).toBe(200000); });
  it("nudges items closing within 48 hours", () => {
    const n = nextSteps([o("a", 20), o("b", 72)], {}, {}, now);
    expect(n[0]).toMatchObject({ kind: "closing", ids: ["a"] });
  });
  it("asks for news after 7 days applied", () => {
    const n = nextSteps([o("a", 500)], { a: "applied" }, { a: new Date(now - 9 * 86400000).toISOString() }, now);
    expect(n[0]).toMatchObject({ kind: "stale", id: "a" });
  });
  it("says caught up when nothing is pending", () => {
    expect(nextSteps([o("a", 500)], { a: "applied" }, { a: new Date(now).toISOString() }, now)[0]!.kind).toBe("done");
  });
});

describe("next-step rules", () => {
  const iso = (d: number) => new Date(now - d * 86400000).toISOString();
  it("closing beats interview prep", () => {
    const n = nextSteps([o("a", 20), o("b", 500)], { b: "interview" }, { b: iso(1) }, now);
    expect(n.map((x) => x.kind)).toEqual(["closing", "interview"]);
  });
  it("stale needs 7 days, snooze hides it", () => {
    expect(nextSteps([o("a", 500)], { a: "applied" }, { a: iso(6) }, now)[0]!.kind).toBe("done");
    expect(nextSteps([o("a", 500)], { a: "applied" }, { a: iso(7) }, now, { a: new Date(now + 86400000).toISOString() })[0]!.kind).toBe("done");
  });
  it("shortlisted 5+ days asks about interview", () => {
    expect(nextSteps([o("a", 500)], { a: "shortlisted" }, { a: iso(5) }, now)[0]!.kind).toBe("shortlistWait");
    expect(nextSteps([o("a", 500)], { a: "shortlisted" }, { a: iso(4) }, now)[0]!.kind).toBe("done");
  });
  it("closing in 3-7 days is planWeek, not closing", () => {
    expect(nextSteps([o("a", 100)], {}, {}, now)[0]!.kind).toBe("planWeek");
  });
  it("shows at most three, empty when nothing tracked", () => {
    expect(nextSteps([], {}, {}, now)[0]!.kind).toBe("empty");
    const n = nextSteps([o("a", 20), o("b", 500), o("c", 500), o("d", 100)], { b: "interview", c: "offer" }, {}, now);
    expect(n).toHaveLength(3);
  });
  it("stage counts are exact", () => {
    const s = stageDetails([o("a", 10), o("b", 500), o("c", 500)], { b: "shortlisted", c: "interview" }, {}, now);
    expect(s.map((x) => x.n)).toEqual([1, 0, 1, 1, 0]);
    expect(s[0]!.urgent).toBe(true);
  });
});
