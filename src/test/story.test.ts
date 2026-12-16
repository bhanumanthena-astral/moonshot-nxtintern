import { describe, expect, it } from "vitest";
import { EMPTY_STORY, agentProfile, missingItems, storyCompleteness } from "@/lib/story";
import type { Student } from "@/lib/store";

const s: Student = { email: "a@b.in", name: "Asha", college: "SRM", branch: "Computer Science", year: 2, semester: 3, mobile: "" };
const full = {
  ...EMPTY_STORY,
  personal: { dob: "2005-01-01", gender: "", city: "Guntur", rollNo: "AP123" },
  summary: "Second year CS student who builds web apps and joins hackathons often.",
  skills: ["Python", "React", "SQL"],
  education: [{ id: "1", level: "Degree" as const, institution: "SRM", course: "B.Tech", score: "8.4", startYear: "2025", endYear: "2029" }, { id: "2", level: "Class 12" as const, institution: "X", course: "MPC", score: "95%", startYear: "", endYear: "" }],
  projects: [{ id: "p", title: "App", link: "", summary: "" }],
  links: { linkedin: "", github: "https://github.com/a", website: "" },
  documents: (["resume", "transcript", "collegeId"] as const).map((kind) => ({ id: kind, kind, name: `${kind}.pdf`, uploadedAt: "2026-11-01T00:00:00Z" })),
};

describe("my story", () => {
  it("empty story with no mobile or interests is 0%", () => expect(storyCompleteness(EMPTY_STORY, s)).toBe(0));
  it("everything filled is 100%", () => expect(storyCompleteness(full, { ...s, mobile: "9", interests: ["AI"] })).toBe(100));
  it("missing mobile is listed under personal", () => expect(missingItems(full, { ...s, interests: ["AI"] })).toEqual([{ section: "personal", text: "Add your mobile number" }]));
  it("agent profile exposes CGPA, class 12 score and documents", () => {
    const a = agentProfile(s, full);
    expect(a.cgpa).toBe("8.4");
    expect(a.class12Score).toBe("95%");
    expect(a.documents.map((d) => d.kind)).toEqual(["resume", "transcript", "collegeId"]);
  });
});

import { storySections as _ss, storyCompleteness as _sc, storyChecks as _ck, demoStory as _ds } from "@/lib/story";
describe("Home card matches My Story", () => {
  it("section totals add up to the same checks behind My Story's %", () => {
    const s = { email: "a@b.c", name: "A B", college: "X", branch: "CSE", year: 3, semester: 5, mobile: "" } as never;
    const story = _ds(s); const g = _ss(story, s); const c = _ck(story, s);
    expect(g.reduce((n, x) => n + x.total, 0)).toBe(c.length);
    expect(Math.round(g.reduce((n, x) => n + x.done, 0) / c.length * 100)).toBe(_sc(story, s));
  });
});
