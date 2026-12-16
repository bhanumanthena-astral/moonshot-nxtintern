import { describe, expect, it } from "vitest";
import { EMPTY_STORY, basicsMissing, basicsReady, fillFromResume } from "@/lib/story";
import type { Student } from "@/lib/store";

const s: Student = { email: "a@b.in", name: "Asha", college: "X", branch: "Computer Science", year: 2, semester: 3, mobile: "9999999999", interests: ["AI"] };
const story = { ...EMPTY_STORY, personal: { ...EMPTY_STORY.personal, city: "Guntur" } };

describe("apply gate", () => {
  it("blocks Apply when no interest is picked", () => {
    expect(basicsReady(story, { ...s, interests: [] })).toBe(false);
    expect(basicsMissing(story, { ...s, interests: [] }).map((m) => m.section)).toEqual(["interests"]);
  });
  it("blocks Apply when mobile is missing", () => expect(basicsReady(story, { ...s, mobile: "" })).toBe(false));
  it("allows Apply when basics and interests are complete", () => expect(basicsReady(story, s)).toBe(true));
  it("resume upload records the uploaded file", () => expect(fillFromResume(s, "cv.pdf").documents[0]?.name).toBe("cv.pdf"));
});
