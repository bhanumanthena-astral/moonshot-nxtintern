import { describe, expect, it } from "vitest";
import { DETAILS_SCHEMA, PREP_SCHEMA, buildAgentRequest, crossCheck, detailIssues, normaliseExtraction, type RawDetails } from "@/lib/extraction";
import { isOfficialSource, publishedDetails } from "@/lib/details";
import { QUEUE_DETAILS } from "@/lib/queue-details";

/**
 * Feasibility check on real pages (read 10 Dec 2026). The RAW objects below are what pass 2 must
 * return for the official C-DOT notification and the Qualcomm India internships page: every fact
 * carries the page's own words. These quotes were read from the live pages.
 */
const CDOT_PDF = "https://cdot.in/cdotweb/assets/docs/curr_openings/adv/Notification_PaidInternship.pdf";
const CDOT_TEXT = [
  "PAID INTERNSHIP SCHEME AT C-DOT",
  "Indian students from top 30 Engineering Institutes as per the latest NIRF Ranking",
  "B.Tech / BE (EC/CS) studying Computer Science or Electronics & Communication or equivalent branch relevant to C-DOT",
  "Minimum CGPA 7.0 out of 10 / 70% or above in B. Tech/BE",
  "Should have completed second year exams and results for the same should have been declared.",
  "A candidate can apply for internship only once during his/her course.",
  "Name, Email, Institute, Degree, Semester, CGPA/Percentage",
  "NOC from institute, application form in defined template, a photograph, marksheets and CV",
  "List/panel of shortlisted candidates for interview will be informed through individual emails.",
  "a consolidated stipend of 50,000/- (Fifty Thousand Only) per month.",
].join("\n");

const CDOT_RAW: RawDetails = {
  eligibility: [
    { kind: "nationality", value: "Indian", text: "Indian students only", quote: "Indian students from top 30 Engineering Institutes", source_index: 0 },
    { kind: "degree", value: "B.Tech,BE", text: "B.Tech or BE", quote: "B.Tech / BE", source_index: 0 },
    { kind: "institute", value: "NIRF top 30", text: "Top-30 NIRF engineering institute", quote: "top 30 Engineering Institutes as per the latest NIRF Ranking", source_index: 0 },
    { kind: "cgpa", value: "7", text: "CGPA 7.0 or above", quote: "Minimum CGPA 7.0 out of 10 / 70% or above in B. Tech/BE", source_index: 0 },
    { kind: "year", value: "2", text: "Second-year results declared", quote: "Should have completed second year exams and results for the same should have been declared.", source_index: 0 },
  ],
  skills: [],
  form_questions: [
    { label: "Semester", type: "short", limit: "", required: true, quote: "Name, Email, Institute, Degree, Semester, CGPA/Percentage", source_index: 0 },
    { label: "NOC from institute", type: "file", limit: "", required: true, quote: "NOC from institute, application form in defined template, a photograph, marksheets and CV", source_index: 0 },
    { label: "CV", type: "file", limit: "", required: true, quote: "NOC from institute, application form in defined template, a photograph, marksheets and CV", source_index: 0 },
  ],
  rounds: [{ order: 1, name: "Interview", format: "Interview for shortlisted candidates", topics: [], quote: "List/panel of shortlisted candidates for interview will be informed through individual emails.", source_index: 0 }],
};

describe("scraping is doable: real official pages fit the output format", () => {
  it("turns the C-DOT notification into checkable details with official sources", () => {
    const d = normaliseExtraction(CDOT_RAW, { applyUrl: "https://www.cdot.in/", engine: "Perplexity search", foundAt: "2026-12-10T08:00:00Z", sources: [{ url: CDOT_PDF }] });
    expect(d.eligibilityRules).toHaveLength(5);
    expect(d.eligibilityRules!.every((r) => r.status === "unchecked" && r.source?.kind === "official")).toBe(true);
    expect(d.formQuestions!.map((q) => q.answerFrom)).toEqual(["semester", "noc", "resume"]);
    expect(d.prepRounds![0]!.basis).toBe("official");
    // Nothing blocks: every rule quotes the official site and numbers are in range.
    expect(detailIssues(d, "https://www.cdot.in/").filter((x) => x.level === "block")).toEqual([]);
    // The cross-check finds every quote on the saved page.
    const checked = crossCheck(d, [{ url: CDOT_PDF, text: CDOT_TEXT }], "https://www.cdot.in/");
    expect(checked.eligibilityRules!.every((r) => r.crossCheck === "agrees")).toBe(true);
  });

  it("keeps a round from another site as reported, never official", () => {
    const d = normaliseExtraction({ rounds: [{ order: 1, name: "Online technical test", format: "Digital electronics, VLSI basics, aptitude", topics: ["Digital electronics"], quote: "Online technical test (digital electronics, VLSI basics, aptitude)", source_index: 0 }] },
      { applyUrl: "https://www.qualcomm.com/company/careers/internships-and-early-in-career-opportunities/india", engine: "Perplexity search", foundAt: "2026-12-10T08:00:00Z", sources: [{ url: "https://job4freshers.co.in/qualcomm-engineering-intern-hw/" }], basis: "reported" });
    expect(d.prepRounds![0]!.basis).toBe("reported");
    expect(d.prepRounds![0]!.source?.kind).toBe("other");
  });

  it("drops links the model writes itself: sources come only from the API's search results", () => {
    const d = normaliseExtraction({ skills: [{ skill: "ReactJS", level: "required", quote: "React", source_index: 7 }] }, { applyUrl: "https://example.org", engine: "x", foundAt: "", sources: [{ url: "https://example.org/job" }] });
    expect(d.skillNeeds![0]!.skill).toBe("React");
    expect(d.skillNeeds![0]!.source).toBeUndefined();
  });
});

describe("output format follows Perplexity's structured-output rules", () => {
  const walk = (node: unknown, path = "$"): string[] => {
    if (!node || typeof node !== "object") return [];
    const n = node as Record<string, unknown>;
    const errs: string[] = [];
    if (n["type"] === "object") {
      if (n["additionalProperties"] !== false) errs.push(`${path}: additionalProperties must be false`);
      const props = Object.keys((n["properties"] as Record<string, unknown>) ?? {});
      if (!props.length) errs.push(`${path}: object has no properties`);
      if (JSON.stringify(n["required"]) !== JSON.stringify(props)) errs.push(`${path}: every property should be required`);
      props.forEach((k) => errs.push(...walk((n["properties"] as Record<string, unknown>)[k], `${path}.${k}`)));
    }
    if (n["type"] === "array") errs.push(...walk(n["items"], `${path}[]`));
    return errs;
  };
  it("has closed objects and required fields everywhere", () => {
    expect(walk(DETAILS_SCHEMA)).toEqual([]);
    expect(walk(PREP_SCHEMA)).toEqual([]);
  });
  it("builds Agent API requests: allowlist for the official page, denylist for prep research", () => {
    const l = { title: "Paid Internship", company: "C-DOT", applyUrl: "https://www.cdot.in/" };
    const a = buildAgentRequest("details", l, { model: "pro-search" });
    expect(a).toMatchObject({ preset: "pro-search" });
    expect(a.tools[0]!.filters).toEqual({ search_domain_filter: ["cdot.in"] });
    expect(a.response_format.json_schema.name).toBe("listing_details");
    const b = buildAgentRequest("prep", l, { model: "openai/gpt-5.5", recency: "year" });
    expect(b).toMatchObject({ model: "openai/gpt-5.5" });
    const f = b.tools[0]!.filters as { search_domain_filter: string[]; search_recency_filter?: string };
    expect(f.search_domain_filter.every((d) => d.startsWith("-"))).toBe(true);
    expect(f.search_recency_filter).toBe("year");
  });
});

describe("the demo queue's planted mistakes are caught", () => {
  const run = (id: string, applyUrl: string) => {
    const q = QUEUE_DETAILS[id]!;
    return { issues: detailIssues(q.details, applyUrl), checked: crossCheck(q.details, q.pages, applyUrl) };
  };
  it("blocks the Razorpay CGPA rule with no quote", () => {
    const { issues, checked } = run("q2", "https://internshala.com/internship/detail/frontend-razorpay");
    expect(issues.some((x) => x.key === "rule:r3" && x.level === "block")).toBe(true);
    expect(checked.eligibilityRules!.find((r) => r.id === "r3")!.crossCheck).toBe("not-found");
    expect(checked.eligibilityRules!.find((r) => r.id === "r1")!.crossCheck).toBe("agrees");
  });
  it("flags MATLAB, which the Mercedes-Benz page never mentions", () => {
    const { checked } = run("q11", "https://www.mercedes-benz.co.in/rd-internship");
    expect(checked.skillNeeds!.find((s) => s.skill === "MATLAB")!.crossCheck).toBe("not-found");
    expect(checked.skillNeeds!.find((s) => s.skill === "Python")!.crossCheck).toBe("agrees");
  });
  it("blocks the Sarvam round that claims to be official but comes from a third-party page", () => {
    const { issues, checked } = run("q5", "https://linkedin.com/jobs/view/ml-intern-sarvam");
    expect(issues.some((x) => x.key === "round:x1" && x.level === "block")).toBe(true);
    expect(checked.prepRounds!.find((r) => r.id === "x1")!.crossCheck).toBe("disagrees");
  });
});

describe("students only see checked details", () => {
  it("hides unchecked and removed items", () => {
    const d = publishedDetails({
      eligibilityRules: [{ id: "a", kind: "cgpa", value: "7", text: "CGPA 7", status: "confirmed" }, { id: "b", kind: "cgpa", value: "8", text: "CGPA 8", status: "unchecked" }],
      skillNeeds: [{ skill: "Python", level: "required", status: "removed" }],
    });
    expect(d!.eligibilityRules!.map((r) => r.id)).toEqual(["a"]);
    expect(d!.skillNeeds).toEqual([]);
    expect(publishedDetails({ skillNeeds: [{ skill: "Python", level: "required", status: "unchecked" }] })).toBeUndefined();
  });
  it("treats re-posting sites as never official", () => {
    expect(isOfficialSource("https://notify.careers/postings/x", "https://notify.careers/postings/x")).toBe(false);
    expect(isOfficialSource("https://cdot.in/a.pdf", "https://www.cdot.in/")).toBe(true);
  });
});
