import { beforeEach, describe, expect, it, vi } from "vitest";
import { storyCompleteness } from "@/lib/story";

const KEY = "nxtintern-student";
// Riya's journey runs on live uploads: shortlisted at Visa, Codechef Starters saved.
const VISA = "visa-software-engineering-intern-4de0";
const CODECHEF = "codechef-starters-270-16f8";

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});

describe("default presentation student", () => {
  it("loads Riya with 20 tracked roles and an 85% story without reset or visiting Home", async () => {
    const { getState } = await import("@/lib/store");
    const state = getState();
    expect(state.student?.name).toBe("Riya Sharma");
    expect(state.student?.college).toBe("SRM University");
    expect(state.saved).toHaveLength(20);
    expect(Object.values(state.appStatus).filter((status) => status === "interview")).toHaveLength(2);
    if (!state.story || !state.student) throw new Error("Missing default student story");
    expect(storyCompleteness(state.story, state.student)).toBe(85);
    expect(JSON.parse(localStorage.getItem(KEY) ?? "{}").student.name).toBe("Riya Sharma");
  });

  it("migrates an older partially filled demo once", async () => {
    localStorage.setItem(KEY, JSON.stringify({ student: { name: "Student", college: "SRM University AP" }, saved: [], demoV2: true, story: {} }));
    const { getState } = await import("@/lib/store");
    expect(getState().student?.name).toBe("Riya Sharma");
    expect(getState().saved).toHaveLength(20);
    expect(getState().story?.education).toHaveLength(3);
  });

  it("preserves profile and application edits when the store reloads", async () => {
    const { getState, actions } = await import("@/lib/store");
    getState();
    actions.updateProfile({ mobile: "+91 90000 12345" });
    actions.setStatus([VISA], "offer");
    actions.toggleSave(CODECHEF);
    vi.resetModules();
    const reloaded = await import("@/lib/store");
    expect(reloaded.getState().student?.mobile).toBe("+91 90000 12345");
    expect(reloaded.getState().appStatus[VISA]).toBe("offer");
    expect(reloaded.getState().saved).not.toContain(CODECHEF);
  });

  it("moves the saved student to the renamed app without resetting their work", async () => {
    const { getState } = await import("@/lib/store");
    const state = getState();
    localStorage.clear();
    localStorage.setItem("nextintern-student", JSON.stringify({
      ...state,
      student: { ...state.student, name: "Asha", college: "NextIntern University" },
      saved: [VISA],
      prepNotes: { [VISA]: "My NextIntern notes" },
    }));
    vi.resetModules();
    const reloaded = await import("@/lib/store");
    expect(reloaded.getState()).toMatchObject({
      student: { name: "Asha", college: "Nxtintern University" },
      saved: [VISA],
      prepNotes: { [VISA]: "My NextIntern notes" },
    });
    expect(JSON.parse(localStorage.getItem(KEY) ?? "{}").student.college).toBe("Nxtintern University");
    expect(localStorage.getItem("nextintern-student")).toBeNull();
  });

  it("preserves an explicit logout across reloads", async () => {
    const { getState, actions } = await import("@/lib/store");
    getState();
    actions.logout();
    vi.resetModules();
    const reloaded = await import("@/lib/store");
    expect(reloaded.getState().student).toBeNull();
  });

  it("keeps Reset demo optional and restores the same full default", async () => {
    const { getState, actions } = await import("@/lib/store");
    getState();
    actions.setStatus([VISA], "offer");
    actions.resetDemo();
    expect(getState().appStatus[VISA]).toBe("shortlisted");
    expect(getState().saved).toHaveLength(20);
    expect(getState().student?.name).toBe("Riya Sharma");
  });
});
