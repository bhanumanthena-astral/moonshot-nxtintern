import { BRANCHES, CATEGORIES, type Category, type Mode } from "./data";
import { INDEPENDENT, INDEPENDENT_ID } from "./college-tagging";
import type { ListingDetails } from "./details";
import { QUEUE_DETAILS, type QueuePage } from "./queue-details";

const DAY = 86400000;
const pick = <T,>(a: readonly T[], i: number): T => a[i % a.length]!;
export const SEED_NOW = Math.floor(Date.now() / 3600000) * 3600000;
const now = Math.floor(Date.now() / 3600000) * 3600000; // hour-rounded so server and browser render the same times
const iso = (days: number, h = 0) => new Date(now + days * DAY + h * 3600000).toISOString();

// ---------------- Validator ----------------
export interface Parsed {
  title: string; company: string; category: Category; mode: Mode; location: string; international: boolean;
  years: number[]; branches: string[]; stipend: string; deadline: string; applyUrl: string; eligibility: string;
  /** Extra details shown on the student opportunity page. All optional so older entries stay valid. */
  description?: string; steps?: string[]; opensAt?: string; eventDate?: string; duration?: string;
  payType?: PayType; teamSize?: string; documents?: string[]; fee?: string; interests?: string[];
  /** Manual postings only: limit to one college and, optionally, some of its batches. */
  audience?: Audience;
  /** The employer's own page when applyUrl is a re-posting site. */
  officialUrl?: string | undefined;
  /** Eligibility rules, skills, form questions and rounds; each needs a validator's check before students see it. */
  details?: ListingDetails | undefined;
}
export interface Audience { college: string; batches: string[] }
export type PayType = "month" | "one-time" | "unpaid" | "";
export type QueueStatus = "pending" | "draft" | "approved" | "rejected";
export interface QueueItem {
  id: string; sourceUrl: string; sourceName: string; scrapedAt: string; kind: "new" | "updated";
  raw: string; parsed: Parsed; confidence: number; duplicateOf?: string | undefined; status: QueueStatus;
  reviewer?: string | undefined; reviewedAt?: string | undefined; reason?: string | undefined;
  note?: string | undefined; previous?: Partial<Parsed> | undefined;
  /** Page text the scraper saved, used by the cross-check and shown to validators. */
  pages?: QueuePage[] | undefined;
}
const q = (id: string, sourceName: string, sourceUrl: string, days: number, conf: number, p: Partial<Parsed> & Pick<Parsed, "title" | "company" | "category">, raw: string, extra: Partial<QueueItem> = {}): QueueItem => ({
  id, sourceName, sourceUrl, scrapedAt: iso(-((id.charCodeAt(1) * 7) % 10) / 25), kind: "new", raw, confidence: conf, status: "pending",
  parsed: { mode: "Remote", location: "Online", international: false, years: [], branches: [], stipend: "", deadline: iso(days), applyUrl: sourceUrl, eligibility: "", ...p },
  ...extra,
});
const ENRICH: Record<string, Partial<Parsed>> = {
  q1: { description: "Flipkart's flagship engineering challenge. Solve real e-commerce problems in online rounds; top teams build at the finale in Bengaluru and can earn pre-placement interviews.", steps: ["Form a team of up to 3 on Unstop.", "Register before the deadline.", "Clear the online quiz and coding round.", "Shortlisted teams attend the Bengaluru finale."], duration: "6 weeks", payType: "one-time", teamSize: "1–3", documents: ["College ID"], fee: "Free", interests: ["Software", "Web development"], eventDate: iso(30) },
  q2: { description: "Build customer-facing payment screens with the Razorpay dashboard team, using React and TypeScript.", steps: ["Apply on Internshala with your resume.", "Take the take-home frontend task.", "Two interviews with the team."], duration: "6 months", payType: "month", teamSize: "Individual", documents: ["Resume", "GitHub profile"], fee: "Free", interests: ["Web development"] },
  q3: { description: "Asia's largest Ethereum hackathon. 36 hours of building with mentors from top web3 teams.", steps: ["Apply on Devfolio with your past projects.", "Wait for acceptance email.", "Attend in person at KTPO."], duration: "3 days", payType: "one-time", teamSize: "1–4", documents: ["Devfolio profile"], fee: "Free", interests: ["Blockchain"], eventDate: iso(25) },
  q4: { description: "National hackathon run by the Ministry of Education. Colleges pick teams through an internal round first.", teamSize: "6 (at least 1 woman)", payType: "one-time", fee: "Free", interests: ["Social impact"] },
  q5: { description: "Research internship on Indian-language AI models with Sarvam's research team.", steps: ["Apply with resume and links to papers or projects.", "Research discussion call.", "Technical interview."], duration: "3–6 months", payType: "month", documents: ["Resume", "Publications or project links"], interests: ["AI / ML"] },
  q6: { description: "Weekly rated contest on CodeChef for Div 2, 3 and 4.", steps: ["Log in to CodeChef.", "Register for Starters 160.", "Join at 8:00 PM IST."], duration: "2 hours", payType: "unpaid", teamSize: "Individual", fee: "Free", interests: ["Competitive programming"], eventDate: iso(4, 14) },
  q7: { description: "Summer research internships at Adobe Research India." },
  q8: { description: "HUL's business case competition for MBA and undergraduate business students.", steps: ["Register as a team on Unstop.", "Submit round 1 case deck.", "Campus and national finals."], payType: "one-time", teamSize: "3", fee: "Free", interests: ["Business"] },
  q9: { description: "A day of talks, workshops and networking with Google Developer Groups Chennai.", steps: ["RSVP on Eventbrite.", "Carry your ticket QR on the day."], duration: "1 day", payType: "unpaid", fee: "Free for students", interests: ["Software"], eventDate: iso(9) },
  q11: { description: "Engineering internship with Mercedes-Benz R&D India across mechanical and electrical teams.", duration: "6 months", payType: "month", documents: ["Resume", "Transcript"] },
  q12: { description: "A week of beginner-friendly AI workshops and challenges from MLH.", steps: ["Register on mlh.io.", "Join the Discord.", "Submit challenges during the week."], duration: "1 week", payType: "unpaid", teamSize: "Individual", fee: "Free", interests: ["AI / ML"] },
};
const PREVIOUS: Record<string, Partial<Parsed>> = { q5: { stipend: "₹50,000 / month", deadline: iso(9) } };
export const QUEUE_SEED: QueueItem[] = ([
  q("q1", "Unstop", "https://unstop.com/hackathons/flipkart-grid-7", 1, 0.92, { title: "Flipkart GRiD 7.0", company: "Flipkart", category: "Hackathon", mode: "Hybrid", location: "Bengaluru", stipend: "₹5,00,000 prize", eligibility: "All engineering students, teams of 3" },
    "Flipkart GRiD 7.0 — Software Development Track\nRegistrations close: in 1 day, 11:59 PM IST\nPrize pool: INR 5,00,000 + PPI offers\nWho can participate: Engineering students from any year/branch. Teams of up to 3.\nMode: Online rounds, finale at Flipkart HQ Bengaluru."),
  q("q2", "Internshala", "https://internshala.com/internship/detail/frontend-razorpay", 2, 0.78, { title: "Frontend Developer Intern", company: "Razorpay", category: "Internship", mode: "On-site", location: "Bengaluru", years: [3, 4], branches: ["Computer Science", "Information Technology"], stipend: "₹40,000 / month", eligibility: "3rd/4th year CS/IT" },
    "Frontend Developer Intern at Razorpay\nLocation: Bangalore (In office)\nStipend: 40K/month\nDuration: 6 months\nApply by: 2 days from now\nSkills: React, TypeScript\nOnly pre-final and final year students of CSE/IT."),
  q("q3", "Devfolio", "https://devfolio.co/hackathons/ethindia-2026", 3, 0.88, { title: "ETHIndia 2026", company: "Devfolio", category: "Hackathon", mode: "On-site", location: "Bengaluru", stipend: "$100,000 prize pool", eligibility: "Open to all" },
    "ETHIndia 2026 — Asia's largest Ethereum hackathon\nVenue: KTPO, Bengaluru\nApplications close in 3 days\nPrizes: $100k+ in bounties\nOpen to developers, designers and students."),
  q("q4", "Unstop", "https://unstop.com/hackathons/smart-india-hackathon-2026", 2, 0.64, { title: "SIH 2026 - Smart India Hackathon", company: "MoE Innovation Cell", category: "Hackathon", mode: "Hybrid", location: "Pan India", stipend: "₹1,00,000 prize" },
    "Smart India Hackathon 2026 (Software & Hardware)\nInternal hackathon deadline: 2 days\nPrize: ₹1 lakh per problem statement\nTeams of 6 including 1 female member.", { duplicateOf: "sih-2026" }),
  q("q5", "LinkedIn Jobs", "https://linkedin.com/jobs/view/ml-intern-sarvam", 5, 0.71, { title: "ML Research Intern", company: "Sarvam AI", category: "Internship", mode: "Remote", location: "Remote", years: [3, 4], stipend: "₹60,000 / month" },
    "Machine Learning Research Intern — Sarvam AI\nRemote (India)\nStipend: ₹60k\nDeadline: 5 days\nLooking for students with publications or strong ML projects.", { kind: "updated" }),
  q("q6", "Codechef", "https://codechef.com/START160", 4, 0.95, { title: "CodeChef Starters 160", company: "CodeChef", category: "Coding contest", international: true },
    "CodeChef Starters 160 — Rated for Div 2, 3, 4\nStarts in 4 days at 8:00 PM IST, duration 2 hours."),
  q("q7", "Company site", "https://careers.adobe.com/research-intern-2027", 9, 0.58, { title: "Research Intern", company: "Adobe", category: "Internship", mode: "On-site", location: "Noida", stipend: "" },
    "Adobe Research India — Summer 2027 internships\nLocations: Bangalore, Noida\nApply before deadline (date TBA on page header: 9 days)\nStipend competitive."),
  q("q8", "Unstop", "https://unstop.com/competitions/hul-l-i-m-s", 7, 0.82, { title: "HUL L.I.M.E. Season 16", company: "Hindustan Unilever", category: "Competition", stipend: "₹6,00,000 prize", years: [], branches: ["Business"] },
    "HUL L.I.M.E Season 16 — Business case competition\nRegistrations close in 7 days\nPrize pool ₹6 lakh + PPIs\nOpen to MBA and undergraduate business students."),
  q("q9", "Eventbrite", "https://eventbrite.com/e/gdg-devfest-chennai", 6, 0.9, { title: "GDG DevFest Chennai", company: "Google Developer Groups", category: "Event", mode: "On-site", location: "Chennai" },
    "DevFest Chennai 2026 — talks, workshops & networking\nRSVP closes in 6 days. Free for students."),
  q("q10", "Internshala", "https://internshala.com/internship/detail/frontend-developer-razorpay-2", 2, 0.61, { title: "Front-end Dev Intern", company: "Razorpay", category: "Internship", mode: "On-site", location: "Bangalore", stipend: "₹40,000 / month" },
    "Front-end Developer Internship - Razorpay. Bangalore. 40,000/month. Last date in 2 days.", { duplicateOf: "q2" }),
  q("q11", "Company site", "https://www.mercedes-benz.co.in/rd-internship", 12, 0.73, { title: "R&D Engineering Intern", company: "Mercedes-Benz R&D India", category: "Internship", mode: "On-site", location: "Bengaluru", years: [3, 4], branches: ["Mechanical", "Electrical", "Electronics"], stipend: "₹35,000 / month" },
    "MBRDI internship programme — Mechanical / EEE / ECE students. Bengaluru. Applications close in 12 days."),
  q("q12", "MLH", "https://mlh.io/seasons/2027/events", 10, 0.86, { title: "MLH Global Hack Week: AI", company: "Major League Hacking", category: "Hackathon", international: true, location: "Online" },
    "Global Hack Week: AI — a week of beginner-friendly workshops and challenges. Register in next 10 days."),
] as QueueItem[]).map((i) => { const d = QUEUE_DETAILS[i.id]; return { ...i, parsed: { ...i.parsed, ...ENRICH[i.id], ...(d ? { details: d.details } : {}) }, previous: PREVIOUS[i.id], pages: d?.pages }; });

export const REJECT_REASONS = ["Wrong or untrusted source", "Expired / deadline passed", "Closed / no longer accepting", "Duplicate of another listing", "Not a student opportunity", "Broken or missing apply link", "Other"];
/** Reject reasons that point at a scraper/source problem; these also show on Super Admin > Sources. */
export const SOURCE_ISSUE_REASONS = ["Wrong or untrusted source", "Broken or missing apply link"];

export interface ActivityEntry { id: string; who: string; action: "approved" | "rejected" | "edited"; itemId?: string | undefined; prevStatus?: QueueStatus | undefined; secs?: number | undefined; itemTitle: string; at: string; reason?: string | undefined }
export const VALIDATORS = ["Priya Menon", "Arjun Rao", "Kavya Iyer", "Rahul Shah"];
export const ACTIVITY_SEED: ActivityEntry[] = Array.from({ length: 24 }, (_, i) => ({
  id: `a${i}`, who: pick(VALIDATORS, i), action: i % 5 === 0 ? "rejected" : i % 3 === 0 ? "edited" : "approved",
  itemTitle: pick(["Amazon SDE Intern", "HackerEarth Sprint", "Infosys HackWithInfy", "Walmart Codehers", "NASA Space Apps", "Goldman Sachs Engineering Intern"], i),
  at: iso(-i * 0.18), reason: i % 5 === 0 ? pick(REJECT_REASONS, i) : undefined, secs: 60 + ((i * 37) % 180),
}));
export const THROUGHPUT = Array.from({ length: 14 }, (_, i) => {
  const d = new Date(now - (13 - i) * DAY);
  return { day: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), approved: 28 + ((i * 7) % 17), rejected: 4 + ((i * 3) % 6), medianMins: 18 + ((i * 5) % 14) };
});

// ---------------- Institution (SRM pilot) ----------------
export const INSTITUTION = { name: "SRM University", city: "Amaravati, Andhra Pradesh", students: 6147 };
export const DEPTS = ["Computer Science", "Electronics", "Mechanical", "Civil", "Electrical", "MBA", "BBA"];
export const DEPT_STATS = DEPTS.map((d, i) => {
  const registered = pick([1650, 920, 610, 380, 540, 310, 410], i);
  const active = Math.round(registered * pick([0.72, 0.61, 0.48, 0.39, 0.52, 0.64, 0.54], i));
  const clicks = Math.round(active * pick([2.4, 1.7, 1.1, 0.8, 1.2, 1.8, 1.3], i));
  return { dept: d, registered, active, clicks, per100: Math.round((clicks / registered) * 100) };
});
export const YEAR_STATS = [1, 2, 3, 4].map((y) => ({ year: `Year ${y}`, registered: pick([1420, 1310, 1180, 910], y - 1), active: pick([710, 820, 860, 640], y - 1), applying: pick([240, 410, 590, 470], y - 1) }));
export const WEEKLY_ENGAGEMENT = Array.from({ length: 8 }, (_, i) => ({ week: `W${i + 1}`, active: 1800 + i * 160 + ((i * 97) % 220), clicks: 2100 + i * 260 + ((i * 131) % 300) }));
export const MIX = {
  category: CATEGORIES.map((c, i) => ({ name: c, value: pick([142, 58, 46, 33, 27], i) })),
  region: [{ name: "Domestic", value: 241 }, { name: "International", value: 65 }],
  mode: [{ name: "Remote", value: 132 }, { name: "On-site", value: 118 }, { name: "Hybrid", value: 56 }],
};
const STUDENT_NAMES = ["Aarav Reddy", "Diya Sharma", "Karthik Naidu", "Sneha Varma", "Rohan Gupta", "Ananya Rao", "Vikram Chowdary", "Meera Pillai", "Siddharth Jain", "Lakshmi Prasad", "Nikhil Kumar", "Pooja Iyer"];
const OPP_TITLES = [["Visa", "Software Engineering Intern"], ["C-DOT", "Research Internship"], ["TCS", "CodeVita Season 14"], ["FamPay", "Backend Engineering Intern"], ["LSEG", "AI/ML Intern"], ["Qualcomm", "Hardware Intern"], ["LearningPanda", "AI Agents Hackathon"], ["Electronic Arts", "Software Engineering Intern"]];
export interface ClickLog { id: string; student: string; dept: string; year: number; company: string; title: string; at: string }
export const CLICK_LOG: ClickLog[] = Array.from({ length: 60 }, (_, i) => ({
  id: `c${i}`, student: pick(STUDENT_NAMES, i * 5), dept: pick(DEPTS, i * 7), year: (i % 4) + 1,
  company: pick(OPP_TITLES, i)[0]!, title: pick(OPP_TITLES, i)[1]!, at: iso(-i * 0.11),
}));
export const TOP_VALUE = [
  { title: "Flipkart GRiD 7.0", company: "Flipkart", value: "₹5,00,000 prize", daysLeft: 1, clicks: 12 },
  { title: "HUL L.I.M.E. Season 16", company: "Hindustan Unilever", value: "₹6,00,000 prize", daysLeft: 7, clicks: 4 },
  { title: "C-DOT Research Internship", company: "C-DOT", value: "₹50,000 / month", daysLeft: 0, clicks: 214 },
  { title: "Food for Thought Challenge 2.0", company: "Swiggy", value: "₹12,00,000 prize", daysLeft: 14, clicks: 37 },
];

// ---------------- Super Admin ----------------
export interface College { id: string; name: string; city: string; state: string; plan: "Pilot" | "Paid" | "Free"; students: number; active: boolean; domain: string; batches?: string[] }
export const COLLEGES_SEED: College[] = [
  { id: INDEPENDENT_ID, name: INDEPENDENT, city: "Online", state: "India", plan: "Free", students: 2140, active: true, domain: "nxtintern.in" },
  { id: "srmap", name: "SRM University", city: "Amaravati", state: "Andhra Pradesh", plan: "Pilot", students: 6147, active: true, domain: "srmap.edu.in", batches: ["CSE-A 2027", "CSE-B 2027", "ECE 2027", "MBA 2026"] },
  { id: "vit", name: "VIT Vellore", city: "Vellore", state: "Tamil Nadu", plan: "Free", students: 1210, active: true, domain: "vitstudent.ac.in" },
  { id: "psg", name: "PSG College of Technology", city: "Coimbatore", state: "Tamil Nadu", plan: "Free", students: 640, active: true, domain: "psgtech.ac.in" },
  { id: "anna", name: "Anna University", city: "Chennai", state: "Tamil Nadu", plan: "Free", students: 380, active: true, domain: "annauniv.edu" },
  { id: "kl", name: "KL University", city: "Vijayawada", state: "Andhra Pradesh", plan: "Free", students: 0, active: false, domain: "kluniversity.in" },
];
export interface Account { id: string; name: string; email: string; role: "Validator" | "Institution admin"; college?: string | undefined; active: boolean; lastActive: string }
export const ACCOUNTS_SEED: Account[] = [
  ...VALIDATORS.map((n, i) => ({ id: `v${i}`, name: n, email: n.toLowerCase().replace(" ", ".") + "@nxtintern.com", role: "Validator" as const, active: i !== 3, lastActive: iso(-i * 0.3) })),
  { id: "i1", name: "Dr. Satish Kumar", email: "dean.placements@srmap.edu.in", role: "Institution admin", college: "SRM University", active: true, lastActive: iso(-0.2) },
  { id: "i2", name: "Prof. Anitha R", email: "hod.cse@srmap.edu.in", role: "Institution admin", college: "SRM University", active: true, lastActive: iso(-1.1) },
  { id: "i3", name: "Ramesh Babu", email: "tpo@psgtech.ac.in", role: "Institution admin", college: "PSG College of Technology", active: true, lastActive: iso(-3) },
];
export interface Source { id: string; name: string; url: string; category: Category | "Mixed"; frequencyHrs: number; active: boolean; lastRun: string; lastStatus: "success" | "failed" | "partial"; itemsLast: number; engineId?: string | undefined; config?: SourceConfig | undefined; trust?: "queue" | undefined; dedupe?: "url" | "title+org" | undefined }
export type DetailKind = "eligibility" | "skills" | "questions" | "rounds";
export interface SourceConfig {
  prompt?: string | undefined; model?: string | undefined; recency?: "day" | "week" | "month" | undefined; selectors?: string | undefined; linkPattern?: string | undefined; maxPages?: number | undefined; renderJs?: boolean | undefined; feedUrl?: string | undefined; tags?: string | undefined;
  /** Which listing details passes 2 and 3 fetch for this source. */
  details?: DetailKind[] | undefined;
  /** Comma-separated official domains for pass 2 (default: the apply link's site). */
  officialDomains?: string | undefined;
  /** Comma-separated sites pass 3 must never read. */
  untrusted?: string | undefined;
}
export const SOURCES_SEED: Source[] = [
  { id: "s1", name: "Unstop", url: "https://unstop.com", category: "Mixed", frequencyHrs: 3, active: true, lastRun: iso(-0.08), lastStatus: "success", itemsLast: 46 },
  { id: "s2", name: "Internshala", url: "https://internshala.com", category: "Internship", frequencyHrs: 3, active: true, lastRun: iso(-0.1), lastStatus: "success", itemsLast: 81 },
  { id: "s3", name: "Devfolio", url: "https://devfolio.co/hackathons", category: "Hackathon", frequencyHrs: 4, active: true, lastRun: iso(-0.12), lastStatus: "partial", itemsLast: 9 },
  { id: "s4", name: "Codeforces", url: "https://codeforces.com/contests", category: "Coding contest", frequencyHrs: 4, active: true, lastRun: iso(-0.05), lastStatus: "success", itemsLast: 6 },
  { id: "s5", name: "CodeChef", url: "https://codechef.com/contests", category: "Coding contest", frequencyHrs: 4, active: true, lastRun: iso(-0.15), lastStatus: "success", itemsLast: 4 },
  { id: "s6", name: "MLH", url: "https://mlh.io/seasons/2027/events", category: "Hackathon", frequencyHrs: 4, active: true, lastRun: iso(-0.16), lastStatus: "failed", itemsLast: 0 },
  { id: "s7", name: "LinkedIn Jobs (interns, India)", url: "https://linkedin.com/jobs", category: "Internship", frequencyHrs: 3, active: true, lastRun: iso(-0.09), lastStatus: "partial", itemsLast: 33 },
  { id: "s8", name: "Eventbrite Tech (India)", url: "https://eventbrite.com", category: "Event", frequencyHrs: 4, active: false, lastRun: iso(-6), lastStatus: "success", itemsLast: 12 },
];
export interface RunLog { id: string; source: string; startedAt: string; durationSec: number; status: "success" | "failed" | "partial"; found: number; new: number; updated: number; error?: string | undefined; engine?: string | undefined; duplicates?: number | undefined; trigger?: string | undefined }
export const RUN_LOGS: RunLog[] = Array.from({ length: 30 }, (_, i) => {
  const s = pick(SOURCES_SEED, i % 7);
  const status: RunLog["status"] = i % 9 === 5 ? "failed" : i % 6 === 2 ? "partial" : "success";
  return { id: `r${i}`, source: s.name, startedAt: iso(-i * 0.07), durationSec: 20 + ((i * 37) % 160), status, found: status === "failed" ? 0 : 5 + ((i * 13) % 70), new: status === "failed" ? 0 : (i * 7) % 12, updated: status === "failed" ? 0 : (i * 3) % 6, error: status === "failed" ? "Timeout after 120s (selector .card not found)" : status === "partial" ? "3 items missing deadline field" : undefined };
});
export interface Schedule { id: string; name: string; cron: string; everyHrs: number; nextRun: string; enabled: boolean; sources: number; sourceIds?: string[] | undefined; engineId?: string | undefined; kind?: "hours" | "daily" | "weekly" | undefined; at?: string | undefined; weekday?: string | undefined; quiet?: string | undefined; retries?: number | undefined; retryWaitMin?: number | undefined; lastRun?: string | undefined }
export const SCHEDULES_SEED: Schedule[] = [
  { id: "j1", name: "High-frequency sources", cron: "0 */3 * * *", everyHrs: 3, nextRun: iso(0, 1.4), enabled: true, sources: 3 },
  { id: "j2", name: "Hackathons & contests", cron: "0 */4 * * *", everyHrs: 4, nextRun: iso(0, 2.2), enabled: true, sources: 4 },
  { id: "j3", name: "Events (weekly)", cron: "0 6 * * 1", everyHrs: 168, nextRun: iso(3), enabled: false, sources: 1 },
];
export interface AutoCloseRule { id: string; name: string; description: string; enabled: boolean; closedLast7d: number; kind?: "deadline" | "dead-link" | "closed-text" | "stale" | undefined; param?: number | undefined; lastRun?: string | undefined }
export const AUTOCLOSE_SEED: AutoCloseRule[] = [
  { id: "ac1", name: "Close at deadline", description: "Move to Closed when the deadline (with time zone) passes. Runs hourly.", enabled: true, closedLast7d: 84 },
  { id: "ac2", name: "Close on dead link", description: "Close if the apply link returns 404 for 2 consecutive daily checks.", enabled: true, closedLast7d: 11 },
  { id: "ac3", name: "Close stale 'always open'", description: "Flag always-open items not re-seen by the scraper in 30 days.", enabled: false, closedLast7d: 0 },
];
/** 365 days of platform history (oldest first). `date` is YYYY-MM-DD; per-college split via COLLEGE_SHARE. */
export interface DailyPoint { date: string; signups: number; active: number; clicks: number; posted: number; closed: number; saves: number }
export const PLATFORM_DAILY: DailyPoint[] = Array.from({ length: 365 }, (_, i) => {
  const t = now - (364 - i) * DAY; const dow = new Date(t).getUTCDay(); const wk = dow === 0 || dow === 6 ? 0.7 : 1;
  const growth = 0.45 + (i / 364) * 0.75; const season = 1 + 0.18 * Math.sin(i / 29);
  const f = (base: number, jitter: number, mod: number) => Math.round((base + ((i * jitter) % mod)) * growth * season * wk);
  return { date: new Date(t).toISOString().slice(0, 10), signups: f(42, 17, 38), active: f(1500, 131, 420), clicks: f(620, 113, 300), posted: f(24, 11, 18), closed: f(19, 7, 15), saves: f(900, 97, 260) };
});
export const COLLEGE_SHARE: Record<string, number> = { srmap: 0.6, vit: 0.17, psg: 0.1, anna: 0.06, kl: 0, _independent: 0.07 };
export const CATEGORY_SHARE: Record<string, number> = { Internship: 0.46, Hackathon: 0.2, "Coding contest": 0.14, Competition: 0.12, Event: 0.08 };

// ---------------- Scraper engines (config only; keys live server-side later) ----------------
export type EngineKind = "ai-search" | "python" | "feed";
export interface Engine { id: string; name: string; kind: EngineKind; provider: string; models: string[]; defaultModel: string; keyStatus: "not-added" | "added"; dailyLimit: number; timeoutSec: number; enabled: boolean; notes: string }
export const ENGINES_SEED: Engine[] = [
  { id: "e-pplx", name: "Perplexity search", kind: "ai-search", provider: "Perplexity", models: ["pro-search", "openai/gpt-5.5"], defaultModel: "pro-search", keyStatus: "not-added", dailyLimit: 500, timeoutSec: 60, enabled: true, notes: "Agent API (Sonar Chat Completions support ended 27 Sep 2026). Finds listings, then reads each official page for eligibility, skills, form questions and rounds, returning JSON with sources. A model without a provider prefix is sent as a preset." },
  { id: "e-gemini", name: "Gemini search", kind: "ai-search", provider: "Google Gemini", models: ["gemini-2.5-flash", "gemini-2.5-pro"], defaultModel: "gemini-2.5-flash", keyStatus: "not-added", dailyLimit: 500, timeoutSec: 60, enabled: false, notes: "Alternative AI search engine." },
  { id: "e-py", name: "Python page scraper", kind: "python", provider: "Python (requests + BeautifulSoup / Playwright)", models: [], defaultModel: "", keyStatus: "added", dailyLimit: 5000, timeoutSec: 120, enabled: true, notes: "Reads known listing pages with selectors." },
  { id: "e-feed", name: "RSS / API feed", kind: "feed", provider: "HTTP feed reader", models: [], defaultModel: "", keyStatus: "added", dailyLimit: 5000, timeoutSec: 30, enabled: true, notes: "For sites that publish RSS or a JSON API." },
];

// ---------------- College rosters & coupon codes ----------------
export interface RosterEntry { id: string; collegeId: string; email: string; addedAt: string; joinedAt?: string | undefined; batch?: string | undefined }
const ROSTER_NAMES = ["aarav", "diya", "rohan", "ananya", "karthik", "meera", "vikram", "sneha", "arjun", "priya", "rahul", "kavya"];
export const ROSTER_SEED: RosterEntry[] = ROSTER_NAMES.map((n, i) => ({ id: `rs${i}`, collegeId: i < 9 ? "srmap" : "psg", email: `${n}.${21 + (i % 4)}${i}@${i < 9 ? "srmap.edu.in" : "psgtech.ac.in"}`, addedAt: iso(-20 + i), joinedAt: i % 3 === 0 ? iso(-10 + i) : undefined, batch: i < 9 ? pick(["CSE-A 2027", "CSE-B 2027", "ECE 2027"], i) : undefined }));
export interface Coupon { id: string; collegeId: string; code: string; label: string; maxUses: number | null; expiresAt: string | null; paused: boolean; note: string; createdAt: string; redemptions: { email: string; at: string }[] }
export const COUPONS_SEED: Coupon[] = [
  { id: "cp1", collegeId: "srmap", code: "SRMAP-2027", label: "Batch 2027", maxUses: 1500, expiresAt: iso(60), paused: false, note: "Shared at orientation", createdAt: iso(-30), redemptions: [{ email: "aarav.210@srmap.edu.in", at: iso(-9) }, { email: "rohan.232@srmap.edu.in", at: iso(-4) }] },
  { id: "cp2", collegeId: "srmap", code: "SRMAP-CSE", label: "CSE department", maxUses: 400, expiresAt: null, paused: false, note: "", createdAt: iso(-12), redemptions: [] },
  { id: "cp3", collegeId: "vit", code: "VIT-PILOT", label: "Pilot", maxUses: 50, expiresAt: iso(-1), paused: false, note: "Expired trial code", createdAt: iso(-40), redemptions: [] },
];
export const TOP_OPPS = [
  { title: "Software Engineering Intern", company: "Amazon", clicks: 1284 }, { title: "Codegeist 2026", company: "Atlassian", clicks: 1102 },
  { title: "Software Engineering Intern", company: "Visa", clicks: 864 }, { title: "Machine Learning and AI Undergrad Internships", company: "Apple", clicks: 731 }, { title: "Interim Engineering Intern 2027 SW", company: "Qualcomm", clicks: 512 },
];
export interface AuditEntry { id: string; actor: string; role: string; action: string; target: string; at: string }
export const AUDIT_SEED: AuditEntry[] = [
  ["Super Admin", "Super Admin", "Created college", "KL University"], ["Priya Menon", "Validator", "Approved", "Amazon SDE Intern"],
  ["Super Admin", "Super Admin", "Deactivated validator", "Rahul Shah"], ["Arjun Rao", "Validator", "Rejected (Duplicate)", "HackerEarth Sprint"],
  ["Super Admin", "Super Admin", "Edited source", "Devfolio — frequency 4h"], ["Kavya Iyer", "Validator", "Edited fields", "Walmart Codehers"],
  ["Dr. Satish Kumar", "Institution admin", "Exported report", "Department breakdown"], ["Super Admin", "Super Admin", "Sent digest", "Weekly email — 6,412 students"],
  ["Super Admin", "Super Admin", "Paused schedule", "Events (weekly)"], ["Priya Menon", "Validator", "Approved", "NASA Space Apps"],
].map(([actor, role, action, target], i) => ({ id: `au${i}`, actor: actor!, role: role!, action: action!, target: target!, at: iso(-i * 0.35) }));
export interface DigestTemplate { audience?: string | undefined; id: string; name: string; channel: "Email" | "WhatsApp"; frequency: "Daily" | "Weekly"; sendTime: string; day?: string | undefined; subject: string; body: string; enabled: boolean; lastSent: string; recipients: number; openRate: number }
export const TEMPLATES_SEED: DigestTemplate[] = [
  { id: "t1", name: "Weekly email digest", channel: "Email", frequency: "Weekly", sendTime: "08:00", day: "Monday", subject: "{{count_new}} new opportunities for you this week", body: "Hi {{first_name}},\n\nClosing soon:\n{{closing_list}}\n\nNew this week:\n{{new_list}}\n\nOpen your dashboard: {{dashboard_link}}", enabled: true, lastSent: iso(-2), recipients: 6412, openRate: 0.41 },
  { id: "t2", name: "Daily closing-soon email", channel: "Email", frequency: "Daily", sendTime: "07:30", subject: "⏰ {{count_closing}} deadlines in the next 48 hours", body: "Hi {{first_name}}, these close soon:\n{{closing_list}}\n\n{{dashboard_link}}", enabled: true, lastSent: iso(-0.4), recipients: 2210, openRate: 0.37 },
  { id: "t3", name: "WhatsApp weekly", channel: "WhatsApp", frequency: "Weekly", sendTime: "18:00", day: "Sunday", subject: "", body: "🎯 Nxtintern: {{count_new}} new + {{count_closing}} closing this week. See them: {{dashboard_link}}", enabled: false, lastSent: iso(-9), recipients: 3105, openRate: 0.68 },
];
export { BRANCHES };
