import { useSyncExternalStore } from "react";
import { LEGACY_STUDENT_KEY, parseStored } from "./brand-migration";
import type { StudentStory } from "@/lib/story";
import { DEMO_STUDENT, demoExtras, demoTracking, showcaseStory } from "@/lib/demo-seed";
import type { SeniorAsk } from "@/lib/seniors";
import { DEFAULT_REMINDERS, type ReminderPrefs } from "@/lib/reminders";
import { EMPTY_FILE, forCredit, internHours, storyHas, storyMonth, type CreditFile, type CreditInternship, type CreditReview, type DocKind, type LogEntry } from "@/lib/credits";

export interface Student {
  email: string;
  name: string;
  college: string;
  branch: string;
  year: number;
  semester: number;
  mobile: string;
  interests?: string[];
  resumeName?: string;
  /** Named group from the college's student email list, e.g. "CSE-A 2027". */
  batch?: string;
}
export interface DigestPrefs { email: boolean; whatsapp: boolean; frequency: "daily" | "weekly" }
export interface ApplyClick { opportunityId: string; email: string; college: string; branch: string; year: number; at: string }
export interface State {
  student: Student | null;
  saved: string[];
  followed: string[];
  clicks: ApplyClick[];
  digest: DigestPrefs;
  savedAt: Record<string, string>;
  appStatus: Record<string, AppStatus>;
  statusAt: Record<string, string>;
  lastVisit: number;
  noticeRead: string[];
  noticeOpen: boolean;
  demoPicks: boolean;
  visitDays: string[];
  nudgeSnooze?: Record<string, string>;
  prepDone?: Record<string, string[]>;
  /** Prep materials this student opened or finished, by material id. */
  matProgress?: Record<string, { opened?: string | undefined; done?: string | undefined }>;
  /** The student's own prep notes, by opportunity id. */
  prepNotes?: Record<string, string>;
  /** Application kit answers the student edited: listing id -> question id -> text. */
  kitDrafts?: Record<string, Record<string, string>>;
  story?: StudentStory;
  /** Internship credits: the student's internships, hours, documents, NOC and the college's decision. */
  credits?: CreditFile;
  /** Questions sent to seniors from the same college. */
  seniorAsks?: SeniorAsk[];
  /** WhatsApp reminder types, and listings the student turned reminders off for. */
  reminders?: ReminderPrefs;
  remindOff?: string[];
  demoV2?: boolean;
  demoDefaultVersion?: number;
}
export type AppStatus = "applied" | "not-yet" | "shortlisted" | "interview" | "offer" | "rejected";

const KEY = "nxtintern-student";
const DEMO_DEFAULT_VERSION = 8; // 8: Riya's journey runs on the live uploads of 16 Dec 2026
const initial: State = { student: null, saved: [], followed: [], clicks: [], digest: { email: true, whatsapp: false, frequency: "weekly" }, savedAt: {}, appStatus: {}, statusAt: {}, lastVisit: 0, noticeRead: [], noticeOpen: true, demoPicks: false, visitDays: [] };
let state: State = initial;
let loaded = false;
const subs = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const current = localStorage.getItem(KEY);
    const raw = current ?? localStorage.getItem(LEGACY_STUDENT_KEY);
    if (raw) {
      state = { ...initial, ...parseStored<State>(KEY, raw.replaceAll("SRM University AP", "SRM University")) };
      if (current === null) {
        localStorage.setItem(KEY, JSON.stringify(state));
        localStorage.removeItem(LEGACY_STUDENT_KEY);
      }
    }
  } catch {}
  if (state.demoDefaultVersion !== DEMO_DEFAULT_VERSION) {
    const student = { ...DEMO_STUDENT };
    state = { ...initial, student, ...demoTracking(student), ...demoExtras(), story: showcaseStory(student), demoDefaultVersion: DEMO_DEFAULT_VERSION };
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }
}
function set(next: Partial<State>) {
  state = { ...state, ...next };
  localStorage.setItem(KEY, JSON.stringify(state));
  subs.forEach((f) => f());
}

export function useStore() {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => subs.delete(cb); },
    () => { load(); return state; },
    () => initial,
  );
}
export function getState() { load(); return state; }
export function useHydrated() {
  return useSyncExternalStore(() => () => {}, () => true, () => false);
}

const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
export const actions = {
  login: (s: Student) => set({ student: s }),
  logout: () => set({ student: null }),
  updateProfile: (p: Partial<Student>) => state.student && set({ student: { ...state.student, ...p } }),
  toggleSave: (id: string) => set({ saved: toggle(state.saved, id), savedAt: { ...state.savedAt, [id]: new Date().toISOString() } }),
  setStatus: (ids: string[], status: AppStatus | null) => {
    const next = { ...state.appStatus };
    const at = { ...(state.statusAt ?? {}) };
    ids.forEach((id) => { if (status) { next[id] = status; at[id] = new Date().toISOString(); } else { delete next[id]; delete at[id]; } });
    set({ appStatus: next, statusAt: at });
  },
  /** Demo only: pretend the student saved two items 5 days ago so the check-in shows. */
  seedPicks: (ids: string[]) => {
    if (state.demoPicks) return;
    const at = new Date(Date.now() - 5 * 86400000).toISOString();
    set({ demoPicks: true, saved: [...new Set([...state.saved, ...ids])], savedAt: { ...state.savedAt, ...Object.fromEntries(ids.map((i) => [i, at])) } });
  },
  /** Presentation demo: fills My Apps once per browser with a journey across every stage. */
  seedDemo: () => {
    if (state.demoV2) return;
    set({ ...demoTracking(state.student), ...(state.story || !state.student ? {} : { story: showcaseStory(state.student) }) });
  },
  /** Puts the demo back to the starting point: Riya at SRM University with a full My Apps board. */
  resetDemo: () => {
    const student = { ...DEMO_STUDENT };
    set({ student, ...demoTracking(student), ...demoExtras(), story: showcaseStory(student), demoDefaultVersion: DEMO_DEFAULT_VERSION, noticeRead: [], nudgeSnooze: {}, prepDone: {}, kitDrafts: {} });
  },
  touchVisit: () => {
    const prev = state.lastVisit;
    const day = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
    set({ lastVisit: Date.now(), visitDays: [...new Set([...(state.visitDays ?? []), day])].slice(-30) });
    return prev;
  },
  readNotice: (id: string) => !state.noticeRead.includes(id) && set({ noticeRead: [...state.noticeRead, id] }),
  setNoticeOpen: (v: boolean) => set({ noticeOpen: v }),
  snoozeNudge: (id: string, days: number) => set({ nudgeSnooze: { ...(state.nudgeSnooze ?? {}), [id]: new Date(Date.now() + days * 86400000).toISOString() } }),
  openMaterial: (id: string) => { const cur = state.matProgress?.[id] ?? {}; set({ matProgress: { ...(state.matProgress ?? {}), [id]: { ...cur, opened: new Date().toISOString() } } }); },
  toggleMaterialDone: (id: string) => { const cur = state.matProgress?.[id] ?? {}; set({ matProgress: { ...(state.matProgress ?? {}), [id]: { ...cur, done: cur.done ? undefined : new Date().toISOString() } } }); },
  setPrepNote: (oppId: string, text: string) => { const all = { ...(state.prepNotes ?? {}) }; if (text.trim()) all[oppId] = text; else delete all[oppId]; set({ prepNotes: all }); },
  togglePrep: (id: string, key: string) => { const cur = state.prepDone?.[id] ?? []; set({ prepDone: { ...(state.prepDone ?? {}), [id]: toggle(cur, key) } }); },
  setStory: (st: StudentStory) => set({ story: st }),
  /** Saves (or with null, clears) the student's own version of one application kit answer. */
  setKitDraft: (oppId: string, qId: string, text: string | null) => {
    const all = { ...(state.kitDrafts ?? {}) };
    const mine = { ...(all[oppId] ?? {}) };
    if (text === null) delete mine[qId]; else mine[qId] = text;
    all[oppId] = mine;
    set({ kitDrafts: all });
  },
  // ----- Internship credits -----
  addInternship: (i: Omit<CreditInternship, "id" | "entries" | "docs"> & Partial<Pick<CreditInternship, "docs">>) => {
    const id = Math.random().toString(36).slice(2, 8);
    const f = state.credits ?? EMPTY_FILE;
    set({ credits: { ...f, internships: [...f.internships, { docs: {}, ...i, id, entries: [] }] } });
    return id;
  },
  updateInternship: (id: string, patch: Partial<CreditInternship>) => {
    const f = state.credits ?? EMPTY_FILE;
    set({ credits: { ...f, internships: f.internships.map((x) => (x.id === id ? { ...x, ...patch } : x)) } });
  },
  removeInternship: (id: string) => { const f = state.credits ?? EMPTY_FILE; set({ credits: { ...f, internships: f.internships.filter((x) => x.id !== id) } }); },
  addCreditEntry: (internId: string, e: Omit<LogEntry, "id">) => {
    const i = state.credits?.internships.find((x) => x.id === internId);
    if (i) actions.updateInternship(internId, { entries: [...i.entries, { ...e, id: Math.random().toString(36).slice(2, 8) }] });
  },
  removeCreditEntry: (internId: string, entryId: string) => {
    const i = state.credits?.internships.find((x) => x.id === internId);
    if (i) actions.updateInternship(internId, { entries: i.entries.filter((x) => x.id !== entryId) });
  },
  setCreditDoc: (internId: string, kind: DocKind, name: string | null) => {
    const i = state.credits?.internships.find((x) => x.id === internId);
    if (!i) return;
    const docs = { ...i.docs };
    if (name) docs[kind] = { name, at: new Date().toISOString() }; else delete docs[kind];
    actions.updateInternship(internId, { docs });
  },
  askMentor: (internId: string) => actions.updateInternship(internId, { mentorAsk: { at: new Date().toISOString() } }),
  /** Demo: the mentor opens the link and confirms the hours logged so far. */
  mentorConfirms: (internId: string) => {
    const i = state.credits?.internships.find((x) => x.id === internId);
    if (i) actions.updateInternship(internId, { mentorOk: { at: new Date().toISOString(), hours: internHours(i) } });
  },
  requestNoc: (internId: string) => actions.updateInternship(internId, { noc: { state: "requested", at: new Date().toISOString() } }),
  /** The college issues or declines the NOC (from the Institution portal). */
  decideNoc: (internId: string, issue: boolean, note?: string) => actions.updateInternship(internId, { noc: { state: issue ? "issued" : "declined", at: new Date().toISOString(), ref: issue ? `NOC/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}` : undefined, note } }),
  submitCredits: () => set({ credits: { ...(state.credits ?? EMPTY_FILE), submittedAt: new Date().toISOString() } }),
  /** The college's decision on the submission (from the Institution portal). */
  reviewCredits: (review: CreditReview) => {
    const f = state.credits ?? EMPTY_FILE;
    // Approved internships go into My Story's experience, if they aren't there already.
    const st = state.story;
    const add = review.decision === "approved" && st ? forCredit(f).filter((i) => !storyHas(st.experience, i)) : [];
    set({ credits: { ...f, review }, ...(st && add.length ? { story: { ...st, experience: [...st.experience, ...add.map((i) => ({ id: Math.random().toString(36).slice(2, 10), role: i.role, org: i.org, start: storyMonth(i.start), end: storyMonth(i.end), summary: i.learned ?? "" }))] } } : {}) });
  },
  askSenior: (seniorId: string, oppId: string, text: string) => set({ seniorAsks: [...(state.seniorAsks ?? []), { id: Math.random().toString(36).slice(2, 8), seniorId, oppId, text, at: new Date().toISOString() }] }),
  setReminders: (p: Partial<ReminderPrefs>) => set({ reminders: { ...(state.reminders ?? DEFAULT_REMINDERS), ...p } }),
  toggleRemind: (oppId: string) => set({ remindOff: toggle(state.remindOff ?? [], oppId) }),
  /** Adds a skill to My Story, e.g. from "I know this" on a skill gap. */
  addSkill: (skill: string) => { if (!state.story || state.story.skills.some((k) => k.toLowerCase() === skill.toLowerCase())) return; set({ story: { ...state.story, skills: [...state.story.skills, skill] } }); },
  toggleFollow: (company: string) => set({ followed: toggle(state.followed, company) }),
  setDigest: (d: Partial<DigestPrefs>) => set({ digest: { ...state.digest, ...d } }),
  logApply: (opportunityId: string) => {
    const s = state.student;
    if (!s) return;
    set({ clicks: [...state.clicks, { opportunityId, email: s.email, college: s.college, branch: s.branch, year: s.year, at: new Date().toISOString() }] });
  },
};
