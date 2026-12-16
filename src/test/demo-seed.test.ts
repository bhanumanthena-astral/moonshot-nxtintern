import { describe, expect, it } from "vitest";
import { DEMO_STUDENT, DEMO_TRACK, demoTracking, showcaseStory } from "@/lib/demo-seed";
import { getOpportunity, LIVE_LISTINGS, LOST_IDS, OPPORTUNITIES } from "@/lib/data";
import { storyCompleteness, basicsMissing } from "@/lib/story";
import { seedStudents } from "@/lib/institution";

describe("presentation demo data", () => {
  it("every demo application points to a real listing", () => {
    DEMO_TRACK.forEach(([id]) => expect(getOpportunity(id), id).toBeTruthy());
  });
  it("Riya's journey runs on live uploads with their real apply links, apart from the closed ones she lost", () => {
    const live = new Set(LIVE_LISTINGS.map((o) => o.id));
    const off = DEMO_TRACK.filter(([id]) => !live.has(id)).map(([id]) => id);
    expect(off.every((id) => LOST_IDS.includes(id))).toBe(true);
    for (const [id] of DEMO_TRACK) if (live.has(id)) expect(getOpportunity(id)!.applyUrl, id).toMatch(/^https:\/\//);
    const { saved, appStatus } = demoTracking(DEMO_STUDENT);
    for (const id of [...(saved ?? []), ...Object.keys(appStatus ?? {})]) expect(getOpportunity(id), id).toBeTruthy();
  });
  it("My Apps covers every stage", () => {
    const st = Object.values(demoTracking(DEMO_STUDENT).appStatus ?? {});
    for (const s of ["applied", "shortlisted", "interview", "offer", "rejected"]) expect(st).toContain(s);
  });
  it("demo student can apply without the profile gate and is not 100% complete", () => {
    const story = showcaseStory(DEMO_STUDENT);
    expect(basicsMissing(story, DEMO_STUDENT)).toEqual([]);
    expect(storyCompleteness(story, DEMO_STUDENT)).toBe(85);
  });
  it("no listing uses a placeholder apply link", () => {
    expect(OPPORTUNITIES.filter((o) => /example\.com/.test(o.applyUrl))).toEqual([]);
  });
  it("SRM seed has 6,146 students so the total with the demo student is 6,147", () => {
    expect(seedStudents(["a", "b", "c"]).length).toBe(6146);
  });
});
