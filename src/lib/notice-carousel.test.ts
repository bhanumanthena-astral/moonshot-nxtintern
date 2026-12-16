import { describe, expect, it } from "vitest";
import { effectiveMode, nextIndex, prevIndex } from "./notice-carousel";
describe("notice carousel", () => {
  it("loops from last notice back to first", () => expect(nextIndex(4, 5)).toBe(0));
  it("goes back from first to last", () => expect(prevIndex(0, 5)).toBe(4));
  it("reopens when a newer notice arrives", () => expect(effectiveMode("closed", "a", "b")).toBe("open"));
  it("stays closed with no new notice", () => expect(effectiveMode("closed", "a", "a")).toBe("closed"));
});
