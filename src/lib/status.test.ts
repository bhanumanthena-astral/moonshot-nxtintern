import { describe, expect, it } from "vitest";
import { statusLabel, statusStep, statusTone } from "./status";

describe("detail page status", () => {
  it("labels every stage, not just Applied", () => {
    expect(statusLabel("shortlisted")).toBe("Shortlisted");
    expect(statusLabel("interview")).toBe("Interview");
    expect(statusLabel("offer")).toBe("Offer");
    expect(statusLabel("rejected")).toBe("Not selected");
    expect(statusLabel(undefined)).toBe("Not applied");
    expect(statusLabel("not-yet")).toBe("Not applied");
  });
  it("offer is gold, not selected is muted", () => {
    expect(statusTone("offer")).toBe("gold");
    expect(statusTone("rejected")).toBe("muted");
  });
  it("progress step", () => {
    expect(statusStep("interview")).toBe(2);
    expect(statusStep("rejected")).toBe(-1);
  });
});
