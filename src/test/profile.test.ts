import { describe, expect, it } from "vitest";
import { completion, profileSteps, streak } from "@/lib/profile";

const base = { email: "a@b.c", name: "Asha", college: "SRM", branch: "Computer Science", year: 2, semester: 3, mobile: "" };
const d = { email: true, whatsapp: false, frequency: "weekly" as const };

describe("profile completion", () => {
  it("basic details only is 25%", () => expect(completion(profileSteps(base, d))).toBe(25));
  it("all four steps is 100%", () => expect(completion(profileSteps({ ...base, interests: ["Robotics"], resumeName: "cv.pdf", mobile: "9" }, { ...d, whatsapp: true }))).toBe(100));
  it("streak counts consecutive days back from today", () => {
    const now = Date.UTC(2026, 10, 16, 6);
    expect(streak(["2026-11-16", "2026-11-15", "2026-11-13"], now)).toBe(2);
  });
});
