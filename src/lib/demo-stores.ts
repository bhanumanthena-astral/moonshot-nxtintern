import { createPersisted } from "./persisted";
import { DEMO_MATERIALS, FIRST_LIBRARY_AT, newBuiltIns, refreshBuiltIns, type Material } from "./materials";
import { DEFAULT_RULES, type CreditRule, type SeedDecision } from "./credits";
import { SKILLS_SEED, type SkillEntry } from "./skills";
import {
  ENGINES_SEED, ROSTER_SEED, COUPONS_SEED, RUN_LOGS, type Source, type Schedule, type AutoCloseRule, type RunLog, type QueueItem,
  ACCOUNTS_SEED, ACTIVITY_SEED, AUDIT_SEED, AUTOCLOSE_SEED, COLLEGES_SEED, QUEUE_SEED, SCHEDULES_SEED, SOURCES_SEED, TEMPLATES_SEED,
  type ActivityEntry, type AuditEntry, type Parsed,
} from "./seed";

export const queueStore = createPersisted("ni-queue-v4", QUEUE_SEED);
export const activityStore = createPersisted("ni-activity-v3", ACTIVITY_SEED);
export const collegesStore = createPersisted("ni-colleges-v5", COLLEGES_SEED);
export const accountsStore = createPersisted("ni-accounts-v2", ACCOUNTS_SEED);
const ENGINE_FOR: Record<string, string> = { s1: "e-pplx", s7: "e-pplx", s8: "e-feed" };
export const sourcesStore = createPersisted<Source[]>("ni-sources-v4", SOURCES_SEED.map((x) => ({ ...x, engineId: ENGINE_FOR[x.id] ?? "e-py", trust: "queue", dedupe: "title+org",
  config: ENGINE_FOR[x.id] === "e-pplx" ? { model: "pro-search", recency: "week", details: ["eligibility", "skills", "questions", "rounds"], prompt: `New ${x.category === "Mixed" ? "internships, hackathons and contests" : x.category.toLowerCase() + "s"} for Indian college students listed on ${x.url}. Return title, organiser, deadline, eligibility, stipend or prize, apply link.` } : { selectors: ".listing-card", linkPattern: "/(internship|hackathon|competition)s?/", maxPages: 5, renderJs: x.id === "s3" } })));
export const enginesStore = createPersisted("ni-engines-v2", ENGINES_SEED);
export const rosterStore = createPersisted("ni-roster-v2", ROSTER_SEED);
export const couponsStore = createPersisted("ni-coupons", COUPONS_SEED);
export const runLogsStore = createPersisted<RunLog[]>("ni-runlogs", RUN_LOGS.map((r) => ({ ...r, engine: "Python page scraper", trigger: "Schedule" })));
/** Opportunity ids closed by auto-close rules (id -> ISO time). */
export const closedStore = createPersisted<Record<string, string>>("ni-closed", {});
export const schedulesStore = createPersisted<Schedule[]>("ni-schedules-v2", SCHEDULES_SEED.map((j, i) => ({ ...j, sourceIds: [["s1", "s2", "s7"], ["s3", "s4", "s5", "s6"], ["s8"]][i] ?? [], engineId: undefined, kind: j.everyHrs >= 168 ? "weekly" : "hours", at: "06:00", weekday: "Monday", quiet: "00:00-05:00", retries: 2, retryWaitMin: 15, lastRun: new Date(Date.now() - j.everyHrs * 1800000).toISOString() })));
export const autoCloseStore = createPersisted<AutoCloseRule[]>("ni-autoclose-v2", [
  ...AUTOCLOSE_SEED.map((r, i) => ({ ...r, kind: (["deadline", "dead-link", "stale"] as const)[i]!, param: [0, 2, 30][i]! })),
  { id: "ac4", name: "Close when page says closed", description: "Close if the posting page shows 'applications closed' or similar.", enabled: true, closedLast7d: 6, kind: "closed-text", param: 1 },
]);
export const auditStore = createPersisted("ni-audit", AUDIT_SEED);
export const templatesStore = createPersisted("ni-templates", TEMPLATES_SEED);
/** Shared skill list and one free resource per skill (Super Admin > Free resources). */
export const skillsStore = createPersisted<SkillEntry[]>("ni-skills", SKILLS_SEED);
/** Internship credit rules per programme, set by the college's placement cell. */
export const creditRulesStore = createPersisted<CreditRule[]>("ni-credit-rules", DEFAULT_RULES);
/** The placement cell's decisions on seeded students (the live student's sit in the student store). */
export const creditDecisionsStore = createPersisted<Record<string, SeedDecision>>("ni-credit-decisions", {});
/** Prep materials library (Super Admin). Uploaded files live in IndexedDB, see material-files.ts. */
const SEEN_KEY = "ni-materials-seen";
const latestBuiltIn = DEMO_MATERIALS.reduce((a, m) => (m.addedAt > a ? m.addedAt : a), FIRST_LIBRARY_AT);
function addShippedMaterials(saved: Material[]): Material[] {
  // A browser that saved the library before this key existed has seen only the first library, unless it already holds later built-ins.
  const hasLater = saved.some((m) => DEMO_MATERIALS.some((d) => d.id === m.id && d.addedAt > FIRST_LIBRARY_AT));
  const seenAt = localStorage.getItem(SEEN_KEY) ?? (hasLater ? latestBuiltIn : FIRST_LIBRARY_AT);
  localStorage.setItem(SEEN_KEY, latestBuiltIn);
  const current = refreshBuiltIns(saved);
  const fresh = newBuiltIns(current, seenAt);
  return fresh.length ? [...current, ...fresh] : current;
}
export const materialsStore = createPersisted<Material[]>("ni-materials", DEMO_MATERIALS, addShippedMaterials);
export const manualStore = createPersisted<(Parsed & { id: string; createdAt: string })[]>("ni-manual", []);

export type NoticeKind = "Urgent" | "Internships" | "Events" | "General";
export interface Notice { audience?: string; by?: string; id: string; kind: NoticeKind; title: string; body: string; at: string; pinned?: boolean; opportunityId?: string }
// Seeded times are fixed ISO strings: computing them at module load makes the
// server-rendered HTML and the browser render disagree (hydration mismatch).
export const NOTICES_SEED: Notice[] = [
  { id: "d1", kind: "Urgent", title: "Codegeist 2026 closes on 22 Dec", body: "Atlassian's online build hackathon, with $120,000 in prizes. Submissions close on Tuesday, 22 December.", at: "2026-12-15T03:30:00.000Z", pinned: true, opportunityId: "atlassian-codegeist-2026-build-with-context-eaa8" },
  { id: "d2", kind: "Internships", title: "Visa, Amazon and Apple software interns are open", body: "Bengaluru software internships for CSE students. Most close on 15 January; apply early, as some review applications as they arrive.", at: "2026-12-14T13:30:00.000Z", opportunityId: "visa-software-engineering-intern-4de0" },
  { id: "d3", kind: "Events", title: "Codeforces Good Bye 2026 on 29 Dec", body: "Register on Codeforces before the round. The coding club runs a practice contest on Friday, 4 PM, Block A.", at: "2026-12-13T09:30:00.000Z", opportunityId: "codeforces-good-bye-2026-74e2" },
  { id: "d4", kind: "General", title: "Open Agentic Web Challenge: form your team", body: "Cognizant's online challenge on building for the open agentic web. Registration closes on 11 January.", at: "2026-12-12T10:30:00.000Z", opportunityId: "cognizant-open-agentic-web-challenge-f92d" },
  { id: "d5", kind: "Internships", title: "Resume review drive for 3rd years", body: "Upload your latest resume to My Story by Wednesday; the placement team reviews it before winter hiring.", at: "2026-11-26T16:30:00.000Z" },
];
// Saved boards keep the Super Admin's own notices; the four seeded ones move to the live listings (16 Dec 2026).
export const noticesStore = createPersisted("ni-notices-v3", NOTICES_SEED, (saved) => {
  const fresh = new Map(NOTICES_SEED.map((n) => [n.id, n]));
  const stale = saved.some((n) => fresh.has(n.id) && n.opportunityId !== fresh.get(n.id)!.opportunityId);
  return stale ? saved.map((n) => (fresh.has(n.id) ? fresh.get(n.id)! : n)) : saved;
});

export const CURRENT_VALIDATOR = "Priya Menon";
const uid = () => Math.random().toString(36).slice(2, 9);

export function audit(actor: string, role: string, action: string, target: string) {
  auditStore.set((s) => [{ id: uid(), actor, role, action, target, at: new Date().toISOString() } satisfies AuditEntry, ...s]);
}
export const adminAudit = (action: string, target: string) => audit("Super Admin", "Super Admin", action, target);

function logActivity(action: ActivityEntry["action"], itemTitle: string, reason?: string, extra: Partial<ActivityEntry> = {}) {
  activityStore.set((s) => [{ id: uid(), who: CURRENT_VALIDATOR, action, itemTitle, at: new Date().toISOString(), reason, ...extra }, ...s]);
  const label = action === "rejected" ? `Rejected (${reason})` : action === "approved" ? "Approved" : "Edited fields";
  audit(CURRENT_VALIDATOR, "Validator", label, itemTitle);
}

type Decision = "approved" | "rejected";
function decide(id: string, status: Decision, patch: Partial<QueueItem>, reason?: string, secs?: number) {
  const item = queueStore.get().find((i) => i.id === id);
  if (!item) return;
  queueStore.set((q) => q.map((i) => (i.id === id ? { ...i, ...patch, status, reviewer: CURRENT_VALIDATOR, reviewedAt: new Date().toISOString() } : i)));
  logActivity(status, patch.parsed?.title ?? item.parsed.title, reason, { itemId: id, prevStatus: item.status, secs });
}

export const validatorActions = {
  /** Save edits without deciding; a pending item moves to "Needs fixing" (draft). */
  save(id: string, parsed: Parsed) {
    queueStore.set((q) => q.map((i) => (i.id === id ? { ...i, parsed, status: i.status === "pending" ? "draft" : i.status } : i)));
    logActivity("edited", parsed.title, undefined, { itemId: id });
  },
  approve(id: string, parsed: Parsed, secs?: number) { decide(id, "approved", { parsed, reason: undefined, note: undefined }, undefined, secs); },
  reject(id: string, reason: string, note = "", secs?: number) { decide(id, "rejected", { reason, note: note || undefined }, reason, secs); },
  bulkApprove(ids: string[]) { ids.forEach((id) => { const i = queueStore.get().find((x) => x.id === id); if (i) decide(id, "approved", { parsed: i.parsed }); }); },
  bulkReject(ids: string[], reason: string) { ids.forEach((id) => decide(id, "rejected", { reason }, reason)); },
  /** Undo this validator's latest decision: item goes back to where it was. */
  undoLast() {
    const last = activityStore.get().find((a) => a.who === CURRENT_VALIDATOR && a.itemId && a.action !== "edited");
    if (!last) return null;
    queueStore.set((q) => q.map((i) => (i.id === last.itemId ? { ...i, status: last.prevStatus ?? "pending", reviewer: undefined, reviewedAt: undefined, reason: undefined, note: undefined } : i)));
    activityStore.set((s) => s.filter((a) => a.id !== last.id));
    audit(CURRENT_VALIDATOR, "Validator", "Undid decision", last.itemTitle);
    return last;
  },
};

/** Simulated scraper run: writes a run log and pushes new items into the validator queue.
 *  Every scraped item lands as "pending" — nothing reaches students until a validator approves it. */
export function simulateRun(source: Source, engineName: string, trigger = "Manual") {
  const seed = Math.floor(Math.random() * 1000);
  const failed = seed % 11 === 0;
  const found = failed ? 0 : 4 + (seed % 18); const fresh = failed ? 0 : Math.min(found, 1 + (seed % 3)); const dups = failed ? 0 : Math.floor(found / 4);
  const log: RunLog = { id: uid(), source: source.name, startedAt: new Date().toISOString(), durationSec: 15 + (seed % 90), status: failed ? "failed" : dups > 3 ? "partial" : "success", found, new: fresh, updated: found - fresh - dups, duplicates: dups, engine: engineName, trigger, error: failed ? "Timed out waiting for page (demo)" : undefined };
  runLogsStore.set((l) => [log, ...l].slice(0, 200));
  sourcesStore.set((l) => l.map((x) => (x.id === source.id ? { ...x, lastRun: log.startedAt, lastStatus: log.status, itemsLast: found } : x)));
  const cat = source.category === "Mixed" ? "Internship" : source.category;
  const items: QueueItem[] = Array.from({ length: fresh }, (_, k) => ({
    id: "q" + uid(), sourceName: source.name, sourceUrl: `${source.url.replace(/\/$/, "")}/listing-${seed}-${k}`, scrapedAt: log.startedAt, kind: "new", confidence: 0.6 + ((seed + k) % 35) / 100, status: "pending",
    raw: `${source.name} listing #${seed}-${k} found by ${engineName}.`,
    parsed: { title: `${cat} opening #${seed % 100}${k}`, company: source.name, category: cat, mode: "Remote", location: "Online", international: false, years: [], branches: [], stipend: "", deadline: new Date(Date.now() + (5 + k) * 864e5).toISOString(), applyUrl: source.url, eligibility: "Open to all students." },
  }));
  if (items.length) queueStore.set((q) => [...items, ...q]);
  adminAudit(`Ran scraper (${trigger.toLowerCase()})`, `${source.name} — ${found} found, ${fresh} new`);
  return log;
}

export function resetAllDemoData() {
  [enginesStore, rosterStore, couponsStore, runLogsStore, closedStore, queueStore, activityStore, collegesStore, accountsStore, sourcesStore, schedulesStore, autoCloseStore, auditStore, templatesStore, manualStore, noticesStore, skillsStore, creditRulesStore, creditDecisionsStore, materialsStore].forEach((s) => s.reset());
}
export { uid };
