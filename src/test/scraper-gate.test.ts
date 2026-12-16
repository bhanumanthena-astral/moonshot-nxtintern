import { describe, expect, it } from "vitest";
import { queueStore, simulateRun, sourcesStore } from "@/lib/demo-stores";
import { allOpportunitiesNow } from "@/lib/live-opps";

describe("scraper publishing gate", () => {
  it("never publishes scraped items to students before a validator approves", () => {
    const before = allOpportunitiesNow().length;
    const src = sourcesStore.get()[0]!;
    for (let i = 0; i < 20; i++) simulateRun(src, "Test engine");
    const fresh = queueStore.get().filter((q) => q.raw.includes("Test engine"));
    expect(fresh.length).toBeGreaterThan(0);
    expect(fresh.every((q) => q.status === "pending")).toBe(true);
    expect(allOpportunitiesNow().length).toBe(before);
  });
});
