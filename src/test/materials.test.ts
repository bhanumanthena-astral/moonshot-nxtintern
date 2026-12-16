import { describe, expect, it } from "vitest";
import { OPPORTUNITIES } from "@/lib/data";
import { readFileSync } from "node:fs";
import { DEMO_MATERIALS, FIRST_LIBRARY_AT, fileProblem, frameHtml, listingsFor, materialsFor, newBuiltIns, readHtmlMeta, refreshBuiltIns, type Material } from "@/lib/materials";
import { SKILLS_SEED } from "@/lib/skills";

const opp = (id: string) => OPPORTUNITIES.find((o) => o.id === id)!;
// Live uploads the materials are pinned to.
const L = { hevo: "hevo-data-associate-software-development-eng-61b0", enterpretMl: "enterpret-machine-learning-intern-2707", visa: "visa-software-engineering-intern-4de0", karya: "karya-research-engineering-intern-ai-eva-38f4" };
const ids = (id: string) => materialsFor(opp(id), DEMO_MATERIALS, SKILLS_SEED).map((x) => x.m.id);

describe("which materials show on a listing", () => {
  it("shows pinned materials first, with the team's reason", () => {
    const hevo = materialsFor(opp(L.hevo), DEMO_MATERIALS, SKILLS_SEED);
    expect(hevo[0]).toMatchObject({ pinned: true, why: "Picked for this role by our team" });
    expect(hevo.filter((x) => x.pinned).map((x) => x.m.id).sort()).toEqual(["bigo-patterns", "lab-traffic"]);
    expect(ids(L.enterpretMl)[0]).toBe("pr-threshold");
    expect(ids(L.visa)).toContain("bigo-patterns");
    expect(ids(L.karya)).toEqual(expect.arrayContaining(["pr-threshold", "lab-llm-agent"]));
  });
  it("matches unpinned listings by skills or topic words, and hides drafts", () => {
    const m: Material = { ...DEMO_MATERIALS[1]!, id: "x", oppIds: [] };
    const ml = { id: "z", title: "Machine Learning Intern", description: "Train an ML model", interests: [] };
    expect(materialsFor(ml, [m], SKILLS_SEED)[0]?.why).toMatch(/^About /);
    const withSkills = { ...ml, details: { skillNeeds: [{ skill: "ML" }, { skill: "probability" }] } };
    expect(materialsFor(withSkills, [m], SKILLS_SEED)[0]?.why).toBe("Covers Machine learning and Statistics");
    expect(materialsFor(ml, [{ ...m, status: "draft" }], SKILLS_SEED)).toHaveLength(0);
    expect(materialsFor({ id: "q", title: "Marketing Intern", description: "Run campaigns" }, [m], SKILLS_SEED)).toHaveLength(0);
    expect(listingsFor(DEMO_MATERIALS[2]!, OPPORTUNITIES, SKILLS_SEED).length).toBeGreaterThanOrEqual(5);
  });
});

describe("Nxtintern Labs", () => {
  const labs = DEMO_MATERIALS.filter((m) => m.id.startsWith("lab-"));
  it("ships twelve labs, each pinned only to real listings", () => {
    expect(labs).toHaveLength(12);
    const known = new Set(OPPORTUNITIES.map((o) => o.id));
    for (const m of labs) { expect(m.oppIds.length).toBeGreaterThan(0); m.oppIds.forEach((id) => expect(known.has(id)).toBe(true)); }
  });
  it("records each built file's real size", () => {
    for (const m of DEMO_MATERIALS) expect(readFileSync(`public${m.file.url}`).length).toBe(m.file.size);
  });
  it("lands on the roles it was written for, and not on unrelated ones", () => {
    expect(ids("paytm-talent-acquisition-intern-0cdb")).toEqual(["lab-hiring-pipeline"]);
    expect(ids("unilever-finance-intern-group-reporting-acc-f61c")[0]).toBe("lab-gratuity-valuation");
    expect(ids("marvell-analog-design-intern-e29b")[0]).toBe("lab-logic-gates");
    expect(ids("winter-of-code-6-0-winter-of-code-6-0-1598")).toContain("lab-git");
    expect(ids(L.visa)).not.toContain("lab-gratuity-valuation");
    expect(ids("motorola-solutions-business-analyst-intern-7359")).not.toContain("lab-hiring-pipeline");
  });
  it("refreshes built-ins the Super Admin never edited, and leaves edited ones alone", () => {
    const old = DEMO_MATERIALS.map((m) => ({ ...m, kind: "cheatsheet" as const, file: { ...m.file, size: 1 }, opens: 7 }));
    old[1] = { ...old[1]!, updatedAt: "2026-12-14T10:00:00.000Z", title: "Edited by admin" };
    const out = refreshBuiltIns(old);
    expect(out[0]).toEqual({ ...DEMO_MATERIALS[0]!, opens: 7 });
    expect(out[1]!.title).toBe("Edited by admin");
    expect(refreshBuiltIns(DEMO_MATERIALS)).toBe(DEMO_MATERIALS);
  });
  it("serves every built-in as .txt, since the live host breaks .html and folder addresses", () => {
    for (const m of DEMO_MATERIALS) expect(m.file.url).toMatch(/^\/materials\/[\w-]+\.txt$/);
  });
  it("moves edited built-ins to the file's new address, and leaves replaced files alone", () => {
    const edited = { ...DEMO_MATERIALS[1]!, title: "Edited by admin", updatedAt: "2026-12-14T10:00:00.000Z" };
    const moved = refreshBuiltIns([{ ...edited, file: { ...edited.file, url: "/materials/precision-recall/index.html" } }]);
    expect(moved).toEqual([edited]);
    const replaced = [{ ...edited, file: { name: "mine.html", size: 10 } }];
    expect(refreshBuiltIns(replaced)).toBe(replaced);
  });
  it("every built-in uses the lab template", () => {
    for (const m of DEMO_MATERIALS) {
      const html = readFileSync(`public${m.file.url}`, "utf8");
      expect(html).toContain('<header class="hero">');
      expect(html).toContain("Nxtintern Lab");
      expect(html).toContain('id="explainText"');
      expect(html).not.toMatch(/<script[^>]+src=/);
    }
  });
  it("adds labs shipped later to a saved library once, without bringing back deleted ones", () => {
    const first = DEMO_MATERIALS.filter((m) => m.addedAt <= FIRST_LIBRARY_AT);
    expect(first.map((m) => m.id)).toEqual(["gig-payments", "pr-threshold", "bigo-patterns"]);
    expect(newBuiltIns(first, FIRST_LIBRARY_AT).map((m) => m.id)).toEqual(labs.map((m) => m.id));
    const latest = labs.reduce((a, m) => (m.addedAt > a ? m.addedAt : a), FIRST_LIBRARY_AT);
    expect(newBuiltIns(first, latest)).toHaveLength(0);
    expect(newBuiltIns([...first, labs[0]!], FIRST_LIBRARY_AT)).toHaveLength(11);
  });
});

describe("uploaded files", () => {
  const page = `<!doctype html><html><head><title>Joins &amp; indexes</title><meta name="description" content="SQL for interviews"></head><body><p>${"word ".repeat(900)}</p><button>Try</button></body></html>`;
  it("checks the format, size and content", () => {
    expect(fileProblem("a.pdf", 10, page)).toMatch(/\.html file/);
    expect(fileProblem("a.html", 6 * 1024 * 1024, page)).toMatch(/under 5\.0 MB/);
    expect(fileProblem("a.html", 10, "just text")).toMatch(/doesn't look like a web page/);
    expect(fileProblem("A.HTM", 10, page)).toBeNull();
  });
  it("reads the title, description and a reading time", () => {
    expect(readHtmlMeta(page)).toEqual({ title: "Joins & indexes", summary: "SQL for interviews", minutes: 10, interactive: true });
  });
  it("opens links to other sites in a new tab", () => {
    expect(frameHtml(page)).toMatch(/<head><script>document\.addEventListener\("click"/);
    expect(frameHtml("<p>x</p>").startsWith("<script>")).toBe(true);
  });
});
