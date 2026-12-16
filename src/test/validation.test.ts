import { describe, expect, it } from "vitest";
import { QUEUE_SEED } from "@/lib/seed";
import { normalize, validate } from "@/lib/validation";

const base = QUEUE_SEED[0]!.parsed;
describe("validator field checks", () => {
  it("blocks posting when the deadline is in the past", () => {
    expect(validate({ ...base, deadline: new Date(Date.now() - 1000).toISOString() }).some((i) => i.level === "error")).toBe(true);
  });
  it("blocks posting with an invalid apply link", () => {
    expect(validate({ ...base, applyUrl: "not a link" }).some((i) => i.level === "error")).toBe(true);
  });
  it("suggests Bengaluru for Bangalore", () => {
    expect(normalize({ ...base, location: "Bangalore" })[0]!.patch.location).toBe("Bengaluru");
  });
});
