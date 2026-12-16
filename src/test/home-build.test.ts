import { describe, expect, it } from "vitest";
import { homeBuild } from "@/lib/home-build";

describe("home build animation flag", () => {
  it("plays after sign-in and not again after it is cleared", () => {
    homeBuild.arm();
    expect(homeBuild.peek()).toBe(true);
    homeBuild.clear();
    expect(homeBuild.peek()).toBe(false);
  });
});
