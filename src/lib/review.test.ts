import { describe, expect, it } from "vitest";
import { completeness, diffFields, filterQueue, reviewChecks } from "./review";
import type { Parsed, QueueItem } from "./seed";

const NOW = Date.parse("2026-11-17T12:00:00Z");
const base: Parsed = { title: "SDE Intern", company: "Acme", category: "Internship", mode: "Remote", location: "Online", international: false, years: [], branches: [], stipend: "₹20,000 / month", deadline: "2026-11-20T18:29:00Z", applyUrl: "https://acme.com/apply", eligibility: "All years",
  description: "Work on real product features with the Acme platform team for six months.", steps: ["Apply", "Interview"], interests: ["Software"] };

describe("review rules", () => {
  it("a complete item is ready with 13 of 13 details", () => {
    const c = completeness(base, NOW);
    expect(c.ready).toBe(true); expect(c.done).toBe(13); expect(c.total).toBe(13);
  });
  it("a job-board apply link blocks posting until it points at the employer", () => {
    expect(completeness({ ...base, applyUrl: "https://www.elitmus.com/jobs/33280" }, NOW).blockers.map((b) => b.key)).toEqual(["employerLink"]);
    expect(completeness({ ...base, applyUrl: "https://acme.wd5.myworkdayjobs.com/Careers/job/1" }, NOW).ready).toBe(true);
  });
  it("a past deadline blocks posting", () => {
    expect(completeness({ ...base, deadline: "2026-11-16T00:00:00Z" }, NOW).blockers.map((b) => b.key)).toEqual(["deadline"]);
  });
  it("an apply link without https blocks posting", () => {
    expect(completeness({ ...base, applyUrl: "acme.com" }, NOW).ready).toBe(false);
  });
  it("opening after the deadline blocks posting", () => {
    expect(reviewChecks({ ...base, opensAt: "2026-11-25T00:00:00Z" }, NOW).find((c) => c.key === "opens")!.ok).toBe(false);
  });
  it("missing pay is only a warning, and unpaid counts as filled", () => {
    const c = completeness({ ...base, stipend: "" }, NOW);
    expect(c.ready).toBe(true); expect(c.missing.map((m) => m.key)).toEqual(["stipend"]);
    expect(completeness({ ...base, stipend: "", payType: "unpaid" }, NOW).missing).toHaveLength(0);
  });
  it("needs at least two how-to-apply steps", () => {
    expect(completeness({ ...base, steps: ["Apply"] }, NOW).missing.map((m) => m.key)).toEqual(["steps"]);
  });
  it("diff lists only changed fields", () => {
    expect(diffFields({ stipend: "₹1", title: "A" }, { stipend: "₹2", title: "A" }).map((d) => d.key)).toEqual(["stipend"]);
  });
  it("queue filters by status and sorts by deadline", () => {
    const mk = (id: string, d: string, status: QueueItem["status"] = "pending"): QueueItem => ({ id, sourceUrl: "", sourceName: "S", scrapedAt: "", kind: "new", raw: "", confidence: 0.9, status, parsed: { ...base, deadline: d } });
    const out = filterQueue([mk("b", "2026-11-22T00:00:00Z"), mk("a", "2026-11-19T00:00:00Z"), mk("c", "2026-11-18T00:00:00Z", "approved")], { status: "pending", quick: "all", q: "", category: "all", source: "all", sort: "deadline" }, NOW);
    expect(out.map((i) => i.id)).toEqual(["a", "b"]);
  });
});
