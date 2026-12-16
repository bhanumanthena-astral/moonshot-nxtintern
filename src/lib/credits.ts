/**
 * Internship credits: one module for the student and the college's placement cell (TPO).
 * UGC guidelines make an internship after the 4th semester part of UG degrees; each college sets
 * its own hours, credits, deadline and documents (CreditRule, edited by the TPO).
 *
 * Student: add internships, log hours, upload documents, get the mentor to confirm hours,
 *          ask for a NOC for outside internships, submit once, see the decision.
 * TPO:     review queue with checks, approve or ask for changes, issue NOCs, department progress,
 *          where students interned, at-risk students, NAAC-style export.
 * Pure: no store or browser access, so tests cover every rule.
 */

const DAY = 86400000;

// ---------- College rules ----------
export type DocKind = "offer" | "certificate" | "report";
export const DOC_LABEL: Record<DocKind, string> = { offer: "Offer or selection letter", certificate: "Completion certificate", report: "Internship report" };
export interface CreditRule {
  id: string;
  label: string;
  /** Departments this rule covers, and the year the credit is due in. */
  programmes: string[];
  year: number;
  afterSemester: number;
  hours: number;
  credits: number;
  /** Last day to submit (YYYY-MM-DD). */
  deadline: string;
  docs: DocKind[];
  mentorConfirm: boolean;
  /** Hours from more than one internship may add up. */
  combine: boolean;
  /** Internships outside the college need a No Objection Certificate first. */
  noc: boolean;
}
export const DEFAULT_RULES: CreditRule[] = [
  { id: "btech", label: "B.Tech, all branches", programmes: ["Computer Science", "Electronics", "Mechanical", "Civil", "Electrical"], year: 3, afterSemester: 4, hours: 120, credits: 4, deadline: "2026-12-31", docs: ["offer", "certificate", "report"], mentorConfirm: true, combine: true, noc: true },
  { id: "bba", label: "BBA", programmes: ["BBA"], year: 3, afterSemester: 4, hours: 90, credits: 3, deadline: "2026-12-31", docs: ["certificate", "report"], mentorConfirm: true, combine: true, noc: true },
  { id: "mba", label: "MBA summer internship", programmes: ["MBA"], year: 2, afterSemester: 2, hours: 240, credits: 6, deadline: "2026-12-31", docs: ["offer", "certificate", "report"], mentorConfirm: true, combine: false, noc: true },
];
export const ruleForDept = (rules: CreditRule[], dept: string) => rules.find((r) => r.programmes.includes(dept));
/** The rule that applies to a student this year, or undefined if their credit isn't due yet (or is past). */
export const ruleFor = (rules: CreditRule[], dept: string, year: number) => rules.find((r) => r.programmes.includes(dept) && r.year === year);

// ---------- A student's credit file ----------
export type Mode = "On campus" | "Company" | "Remote";
export interface LogEntry { id: string; date: string; hours: number; note: string }
export interface CreditInternship {
  id: string;
  org: string;
  role: string;
  mode: Mode;
  start: string;
  end: string;
  mentor: string;
  mentorEmail: string;
  /** Counts towards the credit. Extra internships can stay on the record without counting. */
  forCredit: boolean;
  /** The Nxtintern listing it came from, when there is one. */
  fromOppId?: string | undefined;
  entries: LogEntry[];
  docs: Partial<Record<DocKind, { name: string; at: string }>>;
  mentorAsk?: { at: string } | undefined;
  mentorOk?: { at: string; hours: number } | undefined;
  noc?: { state: "requested" | "issued" | "declined"; at: string; ref?: string | undefined; note?: string | undefined } | undefined;
  learned?: string | undefined;
}
export interface CreditReview { decision: "approved" | "changes"; at: string; by: string; note?: string | undefined; credits?: number | undefined }
export interface CreditFile { internships: CreditInternship[]; submittedAt?: string | undefined; review?: CreditReview | undefined }
export const EMPTY_FILE: CreditFile = { internships: [] };

export type CreditStatus = "not-started" | "planned" | "logging" | "ready" | "submitted" | "changes" | "approved";
export const STATUS_LABEL: Record<CreditStatus, string> = {
  "not-started": "No internship yet", planned: "Internship planned", logging: "Logging hours", ready: "Ready to submit", submitted: "Waiting for review", changes: "Changes asked", approved: "Credits approved",
};
export const STATUS_ORDER: CreditStatus[] = ["approved", "submitted", "changes", "ready", "logging", "planned", "not-started"];

export const internHours = (i: CreditInternship) => i.entries.reduce((n, e) => n + e.hours, 0);
export const forCredit = (f: CreditFile) => f.internships.filter((i) => i.forCredit);
/** Hours that count: all credit internships added up, or the best single one if the college doesn't combine. */
export function creditHours(f: CreditFile, rule: Pick<CreditRule, "combine">) {
  const hs = forCredit(f).map(internHours);
  return rule.combine ? hs.reduce((a, b) => a + b, 0) : Math.max(0, ...hs);
}
const isExternal = (i: CreditInternship) => i.mode !== "On campus";
export const needsNoc = (i: CreditInternship, rule: Pick<CreditRule, "noc">) => rule.noc && isExternal(i);
/** Mentor confirmation still covers the hours logged since. */
export const mentorCovers = (i: CreditInternship) => !!i.mentorOk && i.mentorOk.hours >= internHours(i);

export interface Check { k: string; label: string; done: boolean; detail?: string | undefined }
/** Everything the college needs before the student can submit. */
export function creditChecks(f: CreditFile, rule: CreditRule): Check[] {
  const list = forCredit(f);
  const hours = creditHours(f, rule);
  const out: Check[] = [
    { k: "internship", label: "Add your internship", done: list.length > 0 },
    { k: "hours", label: `Log ${rule.hours} hours`, done: hours >= rule.hours, detail: `${hours} of ${rule.hours}` },
  ];
  for (const d of rule.docs) {
    const have = list.filter((i) => i.docs[d]).length;
    out.push({ k: `doc:${d}`, label: `Upload ${DOC_LABEL[d].toLowerCase()}`, done: list.length > 0 && have === list.length, detail: list.length > 1 ? `${have} of ${list.length}` : undefined });
  }
  if (rule.mentorConfirm) { const ok = list.filter(mentorCovers).length; out.push({ k: "mentor", label: "Mentor confirms your hours", done: list.length > 0 && ok === list.length, detail: list.length > 1 ? `${ok} of ${list.length}` : undefined }); }
  const nocs = list.filter((i) => needsNoc(i, rule));
  if (nocs.length) out.push({ k: "noc", label: "NOC from your college", done: nocs.every((i) => i.noc?.state === "issued") });
  return out;
}
export const allDone = (f: CreditFile, rule: CreditRule) => creditChecks(f, rule).every((c) => c.done);

export function creditStatus(f: CreditFile, rule: CreditRule): CreditStatus {
  if (f.review?.decision === "approved") return "approved";
  const resubmitted = f.submittedAt && f.review && f.submittedAt > f.review.at;
  if (f.review?.decision === "changes" && !resubmitted) return "changes";
  if (f.submittedAt) return "submitted";
  if (!forCredit(f).length) return "not-started";
  if (allDone(f, rule)) return "ready";
  return creditHours(f, rule) > 0 ? "logging" : "planned";
}
export const canSubmit = (f: CreditFile, rule: CreditRule) => { const s = creditStatus(f, rule); return (s === "ready" || s === "changes") && allDone(f, rule); };

/** Checks a new hours entry: a date inside the internship, 1 to 60 hours, and a line on the work. */
export function entryProblem(i: CreditInternship, e: { date: string; hours: number; note: string }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date)) return "Pick the date of that week.";
  if (e.date < i.start || e.date > i.end) return `Pick a date between ${fmtDay(i.start)} and ${fmtDay(i.end)}.`;
  if (!(e.hours > 0 && e.hours <= 60)) return "Hours should be between 1 and 60 for one entry.";
  if (!e.note.trim()) return "Add a line on what you did.";
  return null;
}
export function internshipProblem(i: Pick<CreditInternship, "org" | "role" | "start" | "end" | "mentor" | "mentorEmail">) {
  if (!i.org.trim() || !i.role.trim()) return "Add the organisation and your role.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.start) || !/^\d{4}-\d{2}-\d{2}$/.test(i.end)) return "Add the start and end dates.";
  if (i.end < i.start) return "The end date is before the start date.";
  if (!i.mentor.trim()) return "Add your mentor's name.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i.mentorEmail.trim())) return "Add your mentor's email so they can confirm your hours.";
  return null;
}

export const fmtDay = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00+05:30`).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });
/** Whole days left until the end of the deadline day in India (0 on the day itself, negative after). */
export const daysLeft = (deadline: string, now = Date.now()) => Math.floor((+new Date(`${deadline}T23:59:59+05:30`) - now) / DAY);

// ---------- Weeks, pace and the next step (student view) ----------
/** India date (YYYY-MM-DD) for a moment. */
export const isoDay = (ms: number) => new Date(ms + 5.5 * 3600000).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const dow = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`).getUTCDay();
/** Weeks end on Friday: the Friday on or after a date. */
export const weekEnd = (iso: string) => addDays(iso, (5 - dow(iso) + 7) % 7);
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);

export type WeekState = "logged" | "missed" | "current" | "future";
export interface Week { end: string; hours: number; state: WeekState }
/** Every week of an internship (Saturday to Friday), with the hours logged in it. */
export function weeksOf(i: Pick<CreditInternship, "start" | "end" | "entries">, now = Date.now()): Week[] {
  const thisWeek = weekEnd(isoDay(now));
  const out: Week[] = [];
  for (let w = weekEnd(i.start), last = weekEnd(i.end); w <= last && out.length < 60; w = addDays(w, 7)) {
    const hours = i.entries.filter((e) => weekEnd(e.date) === w).reduce((n, e) => n + e.hours, 0);
    out.push({ end: w, hours, state: hours > 0 ? "logged" : w < thisWeek ? "missed" : w === thisWeek ? "current" : "future" });
  }
  return out;
}
/** The week a quick log should go to: the first week not logged yet, up to this one. */
export const weekToLog = (i: Pick<CreditInternship, "start" | "end" | "entries">, now = Date.now()) => weeksOf(i, now).find((w) => w.state === "missed" || w.state === "current")?.end;
/** Date to store for a week's entry: the week's Friday, kept inside the internship's dates. */
export const entryDateFor = (i: Pick<CreditInternship, "start" | "end">, week: string) => (week > i.end ? i.end : week < i.start ? i.start : week);

export interface Pace {
  left: number;
  /** Average of the last four logged weeks; 0 when nothing is logged yet. */
  perWeek: number;
  /** Week the target is reached at that pace. */
  finish?: string | undefined;
  /** Weeks left to log in, up to the deadline or the internship's end, whichever is first. */
  weeksLeft: number;
  needPerWeek: number;
  limit: "deadline" | "end";
  limitDay: string;
  onTrack: boolean;
  /** The internships have ended with hours still short. */
  ended?: string | undefined;
}
/** How the student's logging pace compares with the deadline. Null once the hours are in. */
export function pace(f: CreditFile, rule: CreditRule, now = Date.now()): Pace | null {
  const list = forCredit(f);
  const left = rule.hours - creditHours(f, rule);
  if (!list.length || left <= 0) return null;
  const today = isoDay(now);
  const lastEnd = list.map((i) => i.end).sort().at(-1)!;
  const limit = lastEnd < rule.deadline ? "end" : "deadline";
  const limitDay = limit === "end" ? lastEnd : rule.deadline;
  if (lastEnd < today) return { left, perWeek: 0, weeksLeft: 0, needPerWeek: left, limit, limitDay, onTrack: false, ended: lastEnd };
  const byWeek = new Map<string, number>();
  for (const e of list.flatMap((i) => i.entries)) byWeek.set(weekEnd(e.date), (byWeek.get(weekEnd(e.date)) ?? 0) + e.hours);
  const weeks = [...byWeek.keys()].sort();
  const recent = weeks.slice(-4).map((w) => byWeek.get(w)!);
  const perWeek = recent.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length) : 0;
  const thisWeek = weekEnd(today);
  const next = weeks.length && addDays(weeks.at(-1)!, 7) > thisWeek ? addDays(weeks.at(-1)!, 7) : thisWeek;
  const lastWeek = weekEnd(limitDay);
  const weeksLeft = next > lastWeek ? 0 : daysBetween(next, lastWeek) / 7 + 1;
  const needPerWeek = weeksLeft ? Math.ceil(left / weeksLeft) : left;
  const finish = perWeek ? addDays(next, (Math.ceil(left / perWeek) - 1) * 7) : undefined;
  return { left, perWeek, finish, weeksLeft, needPerWeek, limit, limitDay, onTrack: !!finish && finish <= lastWeek, ended: undefined };
}
const shortDay = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00+05:30`).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
/** One plain sentence on the pace, for the next-step card. */
export function paceLine(p: Pace, rule: CreditRule) {
  const until = p.limit === "end" ? `your internship ends on ${shortDay(p.limitDay)}` : `the ${shortDay(p.limitDay)} deadline`;
  if (p.ended) return `Your internship ended on ${shortDay(p.ended)}. Add any weeks you haven't logged yet${rule.combine ? `, or add another internship to reach ${rule.hours} hours` : ""}.`;
  if (!p.weeksLeft) return `There's no full week left before ${until}. Log what you've done and talk to your placement cell.`;
  if (!p.perWeek) return `Log about ${p.needPerWeek} hours a week to reach ${rule.hours} before ${until}.`;
  if (p.onTrack) {
    const spare = daysBetween(p.finish!, rule.deadline);
    return `At your usual ${p.perWeek} hours a week, you'll reach ${rule.hours} by ${shortDay(p.finish!)}${spare > 0 ? `, ${spare} days before the deadline` : ""}.`;
  }
  return `At ${p.perWeek} hours a week you'd reach ${rule.hours} on ${shortDay(p.finish!)}, after ${until}. Log about ${p.needPerWeek} hours a week to make it.`;
}

/** What's left to do, in the order that makes sense. `credit: false` items don't block submitting. */
export type Todo =
  | { kind: "noc"; id: string; credit: boolean; waiting: boolean }
  | { kind: "doc"; id: string; doc: DocKind; credit: true; waiting: false }
  | { kind: "hours"; id: string; left: number; credit: true; waiting: false }
  | { kind: "mentor"; id: string; hours: number; credit: true; waiting: boolean; asked?: string | undefined };
export function todos(f: CreditFile, rule: CreditRule, now = Date.now()): Todo[] {
  const list = forCredit(f);
  const out: Todo[] = [];
  const today = isoDay(now);
  const nocOf = (i: CreditInternship, credit: boolean) => { if (needsNoc(i, rule) && i.noc?.state !== "issued") out.push({ kind: "noc", id: i.id, credit, waiting: i.noc?.state === "requested" }); };
  list.forEach((i) => nocOf(i, true));
  for (const i of list) if (rule.docs.includes("offer") && !i.docs.offer) out.push({ kind: "doc", id: i.id, doc: "offer", credit: true, waiting: false });
  const left = rule.hours - creditHours(f, rule);
  if (list.length && left > 0) {
    const active = list.find((i) => i.start <= today && i.end >= today) ?? [...list].sort((a, b) => b.end.localeCompare(a.end))[0]!;
    out.push({ kind: "hours", id: active.id, left, credit: true, waiting: false });
  }
  for (const i of list) for (const d of rule.docs) if (d !== "offer" && !i.docs[d]) out.push({ kind: "doc", id: i.id, doc: d, credit: true, waiting: false });
  if (rule.mentorConfirm) for (const i of list) {
    if (mentorCovers(i) || !internHours(i)) continue;
    const asked = i.mentorAsk && (!i.mentorOk || i.mentorOk.at < i.mentorAsk.at) ? i.mentorAsk.at : undefined;
    out.push({ kind: "mentor", id: i.id, hours: internHours(i), credit: true, waiting: !!asked, asked });
  }
  // Outside internships that don't count still need the college's NOC before they start.
  f.internships.filter((i) => !i.forCredit && i.start >= today).forEach((i) => nocOf(i, false));
  return out;
}

export type NextStep =
  | { kind: "add" } | { kind: "submit" } | { kind: "submitted"; at: string } | { kind: "changes"; note?: string | undefined; by: string } | { kind: "approved" }
  | Todo;
/** The one thing to do next. Waiting items only come up when nothing else can be done. */
export function nextStep(f: CreditFile, rule: CreditRule, now = Date.now()): NextStep {
  const s = creditStatus(f, rule);
  if (s === "approved") return { kind: "approved" };
  if (s === "submitted") return { kind: "submitted", at: f.submittedAt! };
  if (s === "changes") return { kind: "changes", note: f.review?.note, by: f.review?.by ?? "Your college" };
  if (s === "not-started") return { kind: "add" };
  const t = todos(f, rule, now).filter((x) => x.credit);
  return t.find((x) => !x.waiting) ?? t[0] ?? { kind: "submit" };
}

export type StageKey = "found" | "started" | "logging" | "submitted" | "credits";
export const STAGE_LABEL: Record<StageKey, string> = { found: "Found", started: "Started", logging: "Logging", submitted: "Submit", credits: "Credits" };
/** The five stages from finding an internship to getting the credits. */
export function journey(f: CreditFile, rule: CreditRule, now = Date.now()): { key: StageKey; done: boolean }[] {
  const list = forCredit(f);
  const s = creditStatus(f, rule);
  const today = isoDay(now);
  return [
    { key: "found", done: list.length > 0 },
    { key: "started", done: list.some((i) => i.start <= today) },
    { key: "logging", done: list.length > 0 && creditHours(f, rule) >= rule.hours },
    { key: "submitted", done: s === "submitted" || s === "approved" || (s === "changes") },
    { key: "credits", done: s === "approved" },
  ];
}

/** Weeks from a listing's duration text ("10–12 weeks", "6 months", "One semester"); null if unknown. */
export function durationWeeks(text?: string): number | null {
  if (!text) return null;
  const t = text.toLowerCase();
  if (/semester/.test(t)) return 16;
  const m = t.match(/(\d+(?:\.\d+)?)\s*(?:(?:[–-]|to|or)\s*\d+(?:\.\d+)?\s*)?(week|month|day|hour|year)/);
  if (!m) return null;
  const n = Number(m[1]);
  return ({ week: n, month: n * 4.3, day: n / 7, hour: n / 168, year: n * 52 } as Record<string, number>)[m[2]!] ?? null;
}
/** A listing is long enough for the credit if, at full time (40 hours a week), it covers the hours. */
export const fitsCredit = (o: { category: string; duration?: string | undefined }, rule: Pick<CreditRule, "hours">) => {
  const w = o.category === "Internship" ? durationWeeks(o.duration) : null;
  return w !== null && w * 40 >= rule.hours;
};

/** Is this internship already an experience entry in My Story? */
export function storyHas(experience: { role: string; org: string }[], i: Pick<CreditInternship, "org">) {
  const words = i.org.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  return experience.some((e) => { const t = `${e.role} ${e.org}`.toLowerCase(); return words.every((w) => t.includes(w)); });
}
export const storyMonth = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00+05:30`).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", month: "short", year: "numeric" });

// ---------- Riya's demo file ----------
/** Riya is in week 10 of a research internship that ends this Friday: 9 weeks logged, 108 of 120 hours. */
export function demoCreditFile(now = Date.now()): CreditFile {
  const notes = [
    "Read the lab's earlier papers and set up the training environment.",
    "Cleaned and de-duplicated the Telugu–English parallel corpus.",
    "Trained the baseline translation model and recorded its BLEU score.",
    "Tried two tokenisers and compared their effect on rare words.",
    "Fine-tuned the model on the cleaned corpus; tracked runs in a shared sheet.",
    "Error analysis on 200 sentences with the PhD mentor.",
    "Added back-translation data; BLEU up 2.4 points over baseline.",
    "Final fine-tuning run; +3.1 BLEU on the lab benchmark.",
    "Wrote the internship report draft and the model card.",
  ];
  const lastWeek = addDays(weekEnd(isoDay(now)), -7);
  const first = addDays(lastWeek, -(notes.length - 1) * 7);
  const at = (d: number) => new Date(now - d * DAY).toISOString();
  return {
    internships: [
      {
        id: "nlp", org: "SRM University NLP lab", role: "Research intern", mode: "On campus", start: addDays(first, -4), end: addDays(lastWeek, 7),
        mentor: "Dr. Lakshmi Narayanan", mentorEmail: "lakshmi.n@srmap.edu.in", forCredit: true,
        entries: notes.map((note, k) => ({ id: `w${k + 1}`, date: addDays(first, k * 7), hours: 12, note })),
        docs: { offer: { name: "NLP_Lab_Selection_Letter.pdf", at: at(75) } },
      },
      {
        id: "hevo", org: "Hevo Data", role: "Associate SDE Intern", mode: "Company", start: "2027-01-05", end: "2027-06-30",
        mentor: "Ankit (hiring manager)", mentorEmail: "ankit@hevodata.com", forCredit: false, fromOppId: "hevo-data-associate-software-development-eng-61b0",
        entries: [], docs: { offer: { name: "Hevo_Data_Offer_Letter.pdf", at: at(2) } },
      },
    ],
  };
}

// ---------- The college's view: one record per student in the cohort ----------
export interface CohortRecord {
  studentId: string; name: string; rollNo: string; dept: string; year: number; live?: boolean | undefined;
  status: CreditStatus; target: number; credits: number; hours: number;
  org?: string | undefined; role?: string | undefined; mode?: Mode | undefined; foundOnNxtintern: boolean;
  docs: DocKind[]; mentorOk: boolean; submittedAt?: string | undefined; reviewedAt?: string | undefined; note?: string | undefined;
  nocRequested?: { org: string; role: string; at: string; internshipId: string } | undefined;
}
export interface CohortStudent { id: string; name: string; rollNo: string; dept: string; year: number; live?: boolean | undefined }
/** TPO decisions on seeded students, kept in the demo store. */
export interface SeedDecision { decision?: "approved" | "changes" | undefined; at: string; note?: string | undefined; noc?: "issued" | "declined" | undefined }

type Place = { org: string; mode: Mode; role: string };
const ORGS: { tech: Place[]; biz: Place[] } = {
  tech: [
    { org: "SRM University research labs", mode: "On campus", role: "Research intern" }, { org: "Tata Consultancy Services", mode: "Company", role: "Software intern" },
    { org: "Infosys", mode: "Company", role: "Systems engineer intern" }, { org: "Zoho", mode: "Company", role: "Software intern" },
    { org: "Hyderabad startups", mode: "Remote", role: "Developer intern" }, { org: "Wipro", mode: "Company", role: "Project intern" },
    { org: "APSPDCL", mode: "Company", role: "Summer trainee" }, { org: "NTPC", mode: "Company", role: "Summer trainee" },
    { org: "BHEL", mode: "Company", role: "Industrial trainee" }, { org: "L&T Construction", mode: "Company", role: "Site intern" },
    { org: "ECIL", mode: "Company", role: "Apprentice trainee" }, { org: "Cognizant", mode: "Company", role: "Programmer intern" },
  ],
  biz: [
    { org: "SRM University incubation centre", mode: "On campus", role: "Business intern" }, { org: "HDFC Bank", mode: "Company", role: "Summer intern" },
    { org: "Deloitte", mode: "Company", role: "Analyst intern" }, { org: "Hyderabad startups", mode: "Remote", role: "Marketing intern" },
    { org: "Amul", mode: "Company", role: "Sales intern" }, { org: "ICICI Bank", mode: "Company", role: "Summer intern" },
  ],
};
const DEPT_ORGS: Record<string, number[]> = {
  "Computer Science": [0, 1, 2, 3, 4, 5, 11], Electronics: [0, 1, 2, 10, 6, 4], Electrical: [0, 6, 7, 8, 10, 1], Mechanical: [0, 8, 7, 9, 10], Civil: [0, 9, 6, 7],
};
/** How far along each department tends to be. Computer Science moves fastest, Civil slowest. */
const DEPT_PACE: Record<string, number> = { "Computer Science": 1, Electronics: 0.95, Electrical: 0.85, BBA: 0.9, MBA: 1.05, Mechanical: 0.8, Civil: 0.7 };
function hash(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; }

/** A believable credit record for a seeded student, the same on every load. */
export function seedRecord(st: CohortStudent, rule: CreditRule, now = Date.now()): CohortRecord {
  const r = (k: string) => hash(`${st.id}:${k}`);
  const pace = DEPT_PACE[st.dept] ?? 0.9;
  const x = r("status") / pace;
  const status: CreditStatus = x < 0.36 ? "approved" : x < 0.53 ? "submitted" : x < 0.56 ? "changes" : x < 0.61 ? "ready" : x < 0.79 ? "logging" : x < 0.86 ? "planned" : "not-started";
  const pool = st.dept === "BBA" || st.dept === "MBA" ? ORGS.biz : (DEPT_ORGS[st.dept] ?? [0, 1]).map((i) => ORGS.tech[i]!);
  const pick = status === "not-started" ? undefined : pool[Math.floor(r("org") * pool.length)]!;
  const done = status === "approved" || status === "submitted" || status === "ready" || status === "changes";
  const hours = !pick ? 0 : done ? rule.hours + Math.floor(r("extra") * 30) - (status === "changes" && r("short") < 0.5 ? 18 : 0) : status === "logging" ? Math.floor(rule.hours * (0.25 + r("h") * 0.6)) : 0;
  const allDocs = done && !(status === "changes" && r("doc") >= 0.5) && !(status === "submitted" && r("sdoc") < 0.1);
  const docs = allDocs ? [...rule.docs] : pick ? rule.docs.filter((d) => d === "offer" || r(`d${d}`) < 0.4) : [];
  const mentorOk = done && !(status === "submitted" && r("m") < 0.08);
  const daysAgo = (k: string, max: number) => new Date(now - Math.floor(1 + r(k) * max) * DAY).toISOString();
  const nocAsk = status === "planned" && pick && pick.mode !== "On campus" && r("noc") < 0.45;
  return {
    studentId: st.id, name: st.name, rollNo: st.rollNo, dept: st.dept, year: st.year, status, target: rule.hours, credits: rule.credits, hours,
    org: pick?.org, role: pick?.role, mode: pick?.mode, foundOnNxtintern: !!pick && pick.mode !== "On campus" && r("nxt") < 0.42,
    docs, mentorOk,
    submittedAt: status === "approved" || status === "submitted" || status === "changes" ? daysAgo("sub", 40) : undefined,
    reviewedAt: status === "approved" || status === "changes" ? daysAgo("rev", 12) : undefined,
    note: status === "changes" ? (hours < rule.hours ? `Hours add up to ${hours}; ${rule.hours} are needed. Add the missing weeks.` : "The internship report is missing. Upload it and submit again.") : undefined,
    nocRequested: nocAsk ? { org: pick!.org, role: pick!.role, at: daysAgo("nocat", 6), internshipId: "seed" } : undefined,
  };
}
/** What the college checks before approving: the same rules the student sees. */
export function recordChecks(c: CohortRecord, rule: CreditRule): Check[] {
  return [
    { k: "hours", label: `${c.hours} of ${rule.hours} hours`, done: c.hours >= rule.hours },
    ...rule.docs.map((d) => ({ k: `doc:${d}`, label: DOC_LABEL[d], done: c.docs.includes(d) })),
    ...(rule.mentorConfirm ? [{ k: "mentor", label: "Mentor confirmed the hours", done: c.mentorOk }] : []),
  ];
}
export const passesAll = (c: CohortRecord, rule: CreditRule) => recordChecks(c, rule).every((x) => x.done);

/** The live student's own file, seen from the college's side. */
export function liveRecord(st: CohortStudent, f: CreditFile, rule: CreditRule): CohortRecord {
  const list = forCredit(f);
  const main = list[0];
  const pendingNoc = f.internships.find((i) => i.noc?.state === "requested");
  return {
    studentId: st.id, name: st.name, rollNo: st.rollNo, dept: st.dept, year: st.year, live: true,
    status: creditStatus(f, rule), target: rule.hours, credits: rule.credits, hours: creditHours(f, rule),
    org: list.map((i) => i.org).join(" + ") || undefined, role: main?.role, mode: main?.mode, foundOnNxtintern: list.some((i) => !!i.fromOppId),
    docs: rule.docs.filter((d) => list.length > 0 && list.every((i) => i.docs[d])), mentorOk: list.length > 0 && list.every(mentorCovers),
    submittedAt: f.submittedAt, reviewedAt: f.review?.at, note: f.review?.decision === "changes" ? f.review.note : undefined,
    nocRequested: pendingNoc ? { org: pendingNoc.org, role: pendingNoc.role, at: pendingNoc.noc!.at, internshipId: pendingNoc.id } : undefined,
  };
}
/** Applies the TPO's saved decisions to a seeded record. */
export function withDecision(c: CohortRecord, d: SeedDecision | undefined): CohortRecord {
  if (!d) return c;
  const out = { ...c };
  if (d.noc) out.nocRequested = undefined;
  if (d.decision === "approved") { out.status = "approved"; out.reviewedAt = d.at; out.note = undefined; }
  if (d.decision === "changes") { out.status = "changes"; out.reviewedAt = d.at; out.note = d.note; }
  return out;
}

// ---------- Insights for the placement cell ----------
export function statusCounts(list: CohortRecord[]) {
  const c = Object.fromEntries(STATUS_ORDER.map((s) => [s, 0])) as Record<CreditStatus, number>;
  for (const r of list) c[r.status]++;
  return c;
}
export function byDepartment(list: CohortRecord[]) {
  const depts = [...new Set(list.map((r) => r.dept))];
  return depts.map((dept) => {
    const rs = list.filter((r) => r.dept === dept);
    const c = statusCounts(rs);
    return { dept, total: rs.length, ...c, approvedPct: rs.length ? Math.round((c.approved / rs.length) * 100) : 0, nonePct: rs.length ? Math.round((c["not-started"] / rs.length) * 100) : 0 };
  }).sort((a, b) => b.approvedPct - a.approvedPct);
}
export function topOrgs(list: CohortRecord[], n = 8) {
  const m = new Map<string, number>();
  for (const r of list) if (r.org) for (const o of r.org.split(" + ")) m.set(o, (m.get(o) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([org, count]) => ({ org, count }));
}
export function modeSplit(list: CohortRecord[]) {
  const withOrg = list.filter((r) => r.mode);
  const by = (m: Mode) => withOrg.filter((r) => r.mode === m).length;
  return { total: withOrg.length, onCampus: by("On campus"), company: by("Company"), remote: by("Remote"), viaNxtintern: withOrg.filter((r) => r.foundOnNxtintern).length };
}
