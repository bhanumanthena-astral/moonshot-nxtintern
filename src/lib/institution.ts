// Pure Institution Admin logic: seeded students, per-student metrics, filters, sorting, export rows.
import type { AppStatus, State } from "./store";
import { DEPTS } from "./seed";

export const INST_COLLEGE_ID = "srmap";
export const INST_COLLEGE_NAME = "SRM University";
/** Programme years shared by seeds and all Institution filters. */
export function programmeYears(dept: string): number[] {
  const duration = dept === "MBA" ? 2 : dept === "BBA" ? 3 : 4;
  return Array.from({ length: duration }, (_, i) => i + 1);
}
export function validProgrammeYear(dept: string, year: string): string {
  return year === "all" || programmeYears(dept).includes(Number(year)) ? year : "all";
}
const DAY = 864e5;

export type JoinedVia = "Email list" | "Sign-up code" | "Email domain";
export interface InstApp { oppId: string; status: AppStatus; at: string }
export interface InstStudent {
  id: string; name: string; email: string; rollNo: string; dept: string; year: number;
  joinedVia: JoinedVia; joinedAt: string; lastActive: string; streak: number; profile: number;
  saved: string[]; apps: InstApp[]; clicks: { oppId: string; at: string }[]; live?: boolean;
}
export type Activity = "Active" | "At risk" | "Inactive";
export interface Metrics { saved: number; applied: number; shortlisted: number; interviews: number; offers: number; rejected: number; clicks: number; responseRate: number; activity: Activity; daysInactive: number }

const FIRST_M = ["Aarav", "Karthik", "Rohan", "Vikram", "Siddharth", "Nikhil", "Arjun", "Rahul", "Harsha", "Teja", "Sai", "Manoj", "Charan", "Pranav", "Abhiram", "Venkat", "Yashwanth", "Srikanth", "Aditya", "Rithvik", "Gautham", "Dinesh", "Kiran", "Mohit", "Sravan", "Varun", "Akhil", "Bharath", "Lokesh", "Naveen", "Pavan", "Tarun", "Surya", "Ravi", "Hemanth", "Jaswanth", "Kowshik", "Anirudh", "Dheeraj", "Rakesh"];
const FIRST_F = ["Diya", "Sneha", "Ananya", "Meera", "Lakshmi", "Pooja", "Kavya", "Ishita", "Divya", "Bhavana", "Keerthi", "Swathi", "Harini", "Sahithi", "Niharika", "Tejaswini", "Sowmya", "Ramya", "Mounika", "Akshaya", "Pranathi", "Sindhu", "Varshini", "Likhitha", "Deepika", "Aishwarya", "Nandini", "Shreya", "Anjali", "Rishika", "Manasa", "Gayathri", "Yamini", "Chandana", "Hasini"];
const LAST = ["Reddy", "Sharma", "Naidu", "Varma", "Gupta", "Rao", "Chowdary", "Pillai", "Jain", "Prasad", "Kumar", "Iyer", "Menon", "Patel", "Yadav", "Goud", "Raju", "Murthy", "Krishnan", "Nair", "Singh", "Agarwal", "Bhat", "Kondapalli", "Gorantla", "Vemula", "Kotha", "Paruchuri", "Bandi", "Tummala", "Sistla", "Mandava", "Katta", "Peddi", "Ravuri"];
const DEPT_CODE: Record<string, string> = { "Computer Science": "CSE", Electronics: "ECE", Mechanical: "ME", Civil: "CE", Electrical: "EEE", MBA: "MBA", BBA: "BBA" };
const DEPT_W = [0.37, 0.17, 0.08, 0.05, 0.09, 0.10, 0.14]; // Split the business intake without increasing total students.
const YEAR_W = [0.27, 0.26, 0.25, 0.22];
const FLOW: AppStatus[] = ["applied", "shortlisted", "interview", "offer"];

function rng(seed: number) { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }
const isoAgo = (now: number, days: number) => new Date(now - days * DAY).toISOString();
const weighted = (r: () => number, w: number[]) => { let x = r(), i = 0; for (; i < w.length - 1; i++) { x -= w[i]!; if (x < 0) break; } return i; };
/** Activity is not flat: an exam-week dip 3–4 weeks ago and a spike as winter internships opened. */
const activityWeight = (d: number) => (d >= 22 && d <= 31 ? 0.4 : d >= 3 && d <= 11 ? 1.7 : 1) * (1.5 - d / 240) * (d % 7 === 0 || d % 7 === 6 ? 0.7 : 1);
function activeDay(r: () => number, min: number, max: number) {
  for (let k = 0; k < 12; k++) { const d = min + Math.floor(r() * Math.max(1, max - min)); if (r() < activityWeight(d) / 1.8) return d; }
  return min + Math.floor(r() * Math.max(1, max - min));
}

type Archetype = "star" | "active" | "casual" | "atRisk" | "dormant" | "new";
const ARCH: Archetype[] = ["star", "active", "casual", "atRisk", "dormant", "new"];
const ARCH_W = [0.05, 0.21, 0.22, 0.19, 0.28, 0.05];

export function seedStudents(oppIds: string[], n = 6146, now = Date.now(), poolFor?: (dept: string, year: number) => string[]): InstStudent[] {
  const r = rng(42);
  const used = new Set<string>();
  return Array.from({ length: n }, (_, i) => {
    const female = r() < 0.44;
    const firsts = female ? FIRST_F : FIRST_M;
    const first = firsts[Math.floor(r() * firsts.length)]!, last = LAST[Math.floor(r() * LAST.length)]!;
    const dept = DEPTS[weighted(r, DEPT_W)] ?? "Computer Science";
    const years = programmeYears(dept);
    const weights = YEAR_W.slice(0, years.length);
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    const year = years[weighted(r, weights.map((weight) => weight / total))] ?? 1;
    const arch = ARCH[weighted(r, ARCH_W)]!;
    const engage = { star: 0.85 + r() * 0.15, active: 0.55 + r() * 0.3, casual: 0.3 + r() * 0.25, atRisk: 0.25 + r() * 0.3, dormant: r() * 0.18, new: 0.2 + r() * 0.3 }[arch];
    const lastDays = arch === "star" ? Math.floor(r() * 2) : arch === "active" ? activeDay(r, 0, 7) : arch === "casual" ? activeDay(r, 0, 12) : arch === "atRisk" ? 8 + Math.floor(r() * 14) : arch === "dormant" ? 22 + Math.floor(r() * 110) : Math.floor(r() * 5);
    const joinDays = arch === "new" ? lastDays + Math.floor(r() * 12) : lastDays + 10 + Math.floor(r() * (year === 1 ? 110 : 320));
    const pool = poolFor?.(dept, year) ?? oppIds;
    const ids = pool.length ? pool : oppIds;
    const pickIds = (k: number) => Array.from({ length: k }, () => ids[Math.floor(r() * ids.length)]!).filter((v, j, a) => a.indexOf(v) === j);
    const yearBoost = year >= 3 ? 1.35 : year === 1 ? 0.55 : 1;
    const saved = pickIds(Math.round(engage * 11 * (0.6 + r() * 0.6)));
    const nApps = arch === "dormant" || arch === "new" ? (r() < 0.12 ? 1 : 0) : Math.round(engage * engage * 9 * yearBoost * (0.5 + r() * 0.7));
    const apps: InstApp[] = pickIds(nApps).map((oppId) => {
      const x = r() * (arch === "star" ? 0.75 : 1);
      const status: AppStatus = x > 0.82 ? "rejected" : FLOW[x < 0.47 ? 0 : x < 0.66 ? 1 : x < 0.77 ? 2 : 3]!;
      return { oppId, status, at: isoAgo(now, activeDay(r, lastDays, Math.min(lastDays + 150, joinDays))) };
    });
    const clicks = [...apps.map((a) => ({ oppId: a.oppId, at: a.at })), ...pickIds(Math.round(engage * 6 * r())).map((oppId) => ({ oppId, at: isoAgo(now, activeDay(r, lastDays, Math.min(lastDays + 120, joinDays))) }))];
    const viaX = r();
    const batch = 2031 - year - 4;
    const roll = `AP${batch % 100}11${String(10000 + i).slice(-5)}`;
    let email = `${first}.${last}.${batch % 100}`.toLowerCase();
    if (used.has(email)) email += String(i % 997);
    used.add(email);
    const profile = arch === "new" ? 18 + Math.floor(r() * 25) : arch === "dormant" ? 22 + Math.floor(r() * 30) : Math.min(100, 35 + Math.round(engage * 62 + r() * 8));
    return {
      id: `st${i + 1}`, name: `${first} ${last}`, email: `${email}@srmap.edu.in`,
      rollNo: `${roll}${DEPT_CODE[dept]}`, dept, year,
      joinedVia: viaX < 0.52 ? "Email list" : viaX < 0.83 ? "Sign-up code" : "Email domain",
      joinedAt: isoAgo(now, joinDays), lastActive: isoAgo(now, lastDays), streak: lastDays < 2 ? Math.max(1, Math.floor(engage * 18 * r())) : 0,
      profile, saved, apps, clicks,
    };
  });
}

/** What the seeded history needs to know about a listing: who it is for and when it went up. */
export interface SeedListing { id: string; postedAt: string; years: number[]; branches: string[]; interests?: string[] | undefined }
const DEPT_FIT: Record<string, { branch: string; interests: string[] }> = {
  "Computer Science": { branch: "Computer Science", interests: ["Software development", "AI and machine learning", "Data science", "Web development", "Cybersecurity", "Competitive programming"] },
  Electronics: { branch: "Electronics", interests: ["Electronics and VLSI", "Embedded and IoT", "Robotics"] },
  Electrical: { branch: "Electrical", interests: ["Electronics and VLSI", "Embedded and IoT"] },
  Mechanical: { branch: "Mechanical", interests: ["Mechanical design", "Robotics"] },
  Civil: { branch: "Civil", interests: ["Civil and construction"] },
  MBA: { branch: "Business", interests: ["Business", "Finance", "Marketing", "Product and design"] },
  BBA: { branch: "Business", interests: ["Business", "Finance", "Marketing"] },
};
/** Listings a department's students would act on: open to their year, and for their branch or their kind of work. */
export function deptPools(list: SeedListing[]) {
  const cache = new Map<string, string[]>();
  return (dept: string, year: number) => {
    const key = `${dept}|${year}`;
    if (!cache.has(key)) {
      const fit = DEPT_FIT[dept];
      cache.set(key, list.filter((o) => (!o.years.length || o.years.includes(year)) && (o.branches.length ? !!fit && o.branches.includes(fit.branch) : !fit || (o.interests ?? []).some((i) => fit.interests.includes(i)))).map((o) => o.id));
    }
    return cache.get(key)!;
  };
}
/**
 * Seeded activity lands at a time of day students are awake (9 am to 11 pm IST, the day before the seeded day), and
 * never before a listing went up: an earlier event moves to another listing from the student's pool that was already
 * up then, or is dropped when none was. Uses its own random stream. Pure.
 */
export function clampToPosted(students: InstStudent[], postedAt: Record<string, string>, poolFor?: (dept: string, year: number) => string[]): InstStudent[] {
  const r = rng(7);
  const when = (id: string) => (postedAt[id] ? +new Date(postedAt[id]) : 0);
  const sorted = new Map<string, string[]>();
  const upBy = (s: InstStudent) => {
    const key = `${s.dept}|${s.year}`;
    if (!sorted.has(key)) sorted.set(key, [...(poolFor?.(s.dept, s.year) ?? [])].sort((a, b) => when(a) - when(b)));
    return sorted.get(key)!;
  };
  return students.map((s) => {
    const last = +new Date(s.lastActive);
    const pool = upBy(s);
    const moved = new Map<string, { oppId: string; at: string } | null>();
    const fix = (oppId: string, at: string) => {
      const key = `${oppId}|${at}`;
      if (!moved.has(key)) {
        const t = +new Date(at) - (6.5 + r() * 14) * 3600000;
        let id: string | undefined = oppId;
        if (t < when(oppId)) {
          let n = 0;
          while (n < pool.length && when(pool[n]!) <= t) n++;
          id = n ? pool[Math.floor(r() * n)] : undefined;
        }
        moved.set(key, id ? { oppId: id, at: new Date(t).toISOString() } : null);
      }
      return moved.get(key)!;
    };
    const seen = new Set<string>();
    const apps = s.apps.flatMap((a) => { const m = fix(a.oppId, a.at); if (!m || seen.has(m.oppId)) return []; seen.add(m.oppId); return [{ ...a, ...m }]; });
    const clicks = s.clicks.flatMap((c) => { const m = fix(c.oppId, c.at); return m ? [m] : []; });
    const saved = s.saved.filter((id) => when(id) < last);
    return { ...s, apps, clicks, saved };
  });
}

/** The browser's own Student Portal user, when tagged to this college. */
export function liveStudent(s: State, profile: number, now = Date.now()): InstStudent | null {
  if (!s.student || s.student.college !== INST_COLLEGE_NAME) return null;
  const apps = Object.entries(s.appStatus).filter(([, v]) => v !== "not-yet").map(([oppId, status]) => ({ oppId, status, at: s.statusAt?.[oppId] ?? new Date(now).toISOString() }));
  const last = s.visitDays.at(-1);
  return {
    id: "me", live: true, name: s.student.name, email: s.student.email, rollNo: s.story?.personal.rollNo || "—", dept: s.student.branch, year: s.student.year,
    joinedVia: s.student.email.endsWith("@srmap.edu.in") ? "Email domain" : "Sign-up code", joinedAt: s.visitDays[0] ? new Date(s.visitDays[0]).toISOString() : new Date(now).toISOString(),
    lastActive: last ? new Date(last).toISOString() : new Date(now).toISOString(), streak: 0, profile,
    saved: s.saved, apps, clicks: s.clicks.map((c) => ({ oppId: c.opportunityId, at: c.at })),
  };
}

export function metrics(st: InstStudent, now = Date.now()): Metrics {
  const c = (f: (s: AppStatus) => boolean) => st.apps.filter((a) => f(a.status)).length;
  const applied = st.apps.length;
  const shortlisted = c((s) => s === "shortlisted" || s === "interview" || s === "offer");
  const rejected = c((s) => s === "rejected");
  const daysInactive = Math.max(0, Math.floor((now - +new Date(st.lastActive)) / DAY));
  return {
    saved: st.saved.length, applied, shortlisted, interviews: c((s) => s === "interview" || s === "offer"), offers: c((s) => s === "offer"), rejected,
    clicks: st.clicks.length, responseRate: applied ? Math.round(((shortlisted + rejected) / applied) * 100) : 0,
    activity: activityOf(daysInactive), daysInactive,
  };
}
export const activityOf = (daysInactive: number): Activity => (daysInactive <= 7 ? "Active" : daysInactive <= 21 ? "At risk" : "Inactive");

export interface StudentFilter { q: string; dept: string; year: string; activity: string; via: string; flag: "all" | "offer" | "noApps" | "interview" }
export const EMPTY_FILTER: StudentFilter = { q: "", dept: "all", year: "all", activity: "all", via: "all", flag: "all" };
export type Row = InstStudent & { m: Metrics };
export function filterRows(rows: Row[], f: StudentFilter): Row[] {
  const q = f.q.trim().toLowerCase();
  return rows.filter((r) => (!q || `${r.name} ${r.email} ${r.rollNo}`.toLowerCase().includes(q))
    && (f.dept === "all" || r.dept === f.dept) && (f.year === "all" || r.year === Number(f.year))
    && (f.activity === "all" || r.m.activity === f.activity) && (f.via === "all" || r.joinedVia === f.via)
    && (f.flag === "all" || (f.flag === "offer" ? r.m.offers > 0 : f.flag === "interview" ? r.m.interviews > 0 : r.m.applied === 0)));
}
export type SortKey = "name" | "dept" | "year" | "saved" | "applied" | "shortlisted" | "interviews" | "offers" | "clicks" | "responseRate" | "profile" | "lastActive";
export function sortRows(rows: Row[], key: SortKey, dir: "asc" | "desc"): Row[] {
  const v = (r: Row): string | number => key === "name" || key === "dept" ? r[key] : key === "year" || key === "profile" ? r[key] : key === "lastActive" ? +new Date(r.lastActive) : r.m[key];
  const s = [...rows].sort((a, b) => { const x = v(a), y = v(b); return typeof x === "string" ? x.localeCompare(y as string) : x - (y as number); });
  return dir === "asc" ? s : s.reverse();
}

export function exportRow(r: Row) {
  return {
    Name: r.name, Email: r.email, "Roll no": r.rollNo, Department: r.dept, Year: r.year, "Joined via": r.joinedVia,
    "Joined on": r.joinedAt.slice(0, 10), "Last active": r.lastActive.slice(0, 10), Status: r.m.activity, "Profile %": r.profile,
    Saved: r.m.saved, Applied: r.m.applied, Shortlisted: r.m.shortlisted, Interviews: r.m.interviews, Offers: r.m.offers,
    "Not selected": r.m.rejected, "Apply clicks": r.m.clicks, "Response rate %": r.m.responseRate,
  };
}
export function summary(rows: Row[]) {
  const t = (k: keyof Metrics) => rows.reduce((s, r) => s + (r.m[k] as number), 0);
  return { students: rows.length, active: rows.filter((r) => r.m.activity === "Active").length, atRisk: rows.filter((r) => r.m.activity === "At risk").length,
    inactive: rows.filter((r) => r.m.activity === "Inactive").length, saved: t("saved"), applied: t("applied"), shortlisted: t("shortlisted"), interviews: t("interviews"), offers: t("offers"), clicks: t("clicks") };
}

/** Range counts for the overview (dates as YYYY-MM-DD, inclusive). */
export function rangeCounts(rows: InstStudent[], from: string, to: string) {
  const inR = (iso: string) => { const d = iso.slice(0, 10); return d >= from && d <= to; };
  return {
    signups: rows.filter((r) => inR(r.joinedAt)).length,
    active: rows.filter((r) => inR(r.lastActive) || r.clicks.some((c) => inR(c.at))).length,
    clicks: rows.reduce((s, r) => s + r.clicks.filter((c) => inR(c.at)).length, 0),
    applications: rows.reduce((s, r) => s + r.apps.filter((a) => inR(a.at)).length, 0),
    offers: rows.reduce((s, r) => s + r.apps.filter((a) => a.status === "offer" && inR(a.at)).length, 0),
  };
}
