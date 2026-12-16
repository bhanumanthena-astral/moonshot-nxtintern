// Presentation demo: one believable student journey across every My Apps stage.
import type { AppStatus, State, Student } from "./store";
import { uid, type StudentStory } from "./story";
import { demoAsks } from "./seniors";
import { demoCreditFile } from "./credits";
import { getOpportunity } from "./data";

const DAY = 86400000;
/**
 * [opportunity id, status or "saved", days since saved, days since status changed].
 * Every listing here is a live upload (real company, real apply link), except the two closed ones she let slip.
 * Days are counted back from today and never go before the listing went up on NxtIntern.
 */
export const DEMO_TRACK: [string, AppStatus | "saved", number, number][] = [
  // To apply: deadlines spread over the coming weeks, so something is always closing soon.
  ["codechef-starters-270-16f8", "saved", 3, 0], ["atlassian-codegeist-2026-build-with-context-eaa8", "saved", 6, 0],
  ["codeforces-good-bye-2026-74e2", "saved", 2, 0], ["cognizant-open-agentic-web-challenge-f92d", "saved", 9, 0],
  ["qualcomm-interim-engineering-intern-2027-sw-e201", "saved", 1, 0], ["apple-machine-learning-and-artificial-in-5c4d", "saved", 4, 0],
  ["interview-kickstart-intern-agentic-ai-540a", "saved", 3, 0], ["twilio-twilio-voice-ai-hackathon-c790", "saved", 5, 0],
  // Applied and waiting.
  ["karya-research-engineering-intern-ai-eva-38f4", "applied", 1, 0], ["enterpret-machine-learning-intern-2707", "applied", 6, 5],
  ["thales-software-intern-bb1d", "applied", 12, 10], ["interview-kickstart-intern-software-development-engine-6811", "applied", 4, 3],
  // Moving forward.
  ["visa-software-engineering-intern-4de0", "shortlisted", 3, 1], ["apple-software-engineer-intern-core-os-8685", "shortlisted", 14, 4],
  ["amazon-software-engineering-intern-0a3c", "interview", 8, 1], ["enterpret-software-engineering-intern-backen-7c01", "interview", 16, 3],
  ["hevo-data-associate-software-development-eng-61b0", "offer", 25, 2],
  ["merkle-science-software-engineer-intern-backend-2d00", "rejected", 18, 6],
  // Saved, then never applied: both closed and now sit in her lost list.
  ["gs-eng-intern", "saved", 12, 0], ["uber-hacktag", "saved", 9, 0],
];
export const DEMO_STUDENT: Student = {
  email: "riya.sharma@srmap.edu.in", name: "Riya Sharma", college: "SRM University", branch: "Computer Science", year: 3, semester: 5,
  mobile: "+91 98480 21734", interests: ["Software development", "AI and machine learning", "Data science"], batch: "CSE-A 2027",
};

export function demoTracking(student: Student | null, now = Date.now()): Partial<State> {
  // Never before the listing went up on NxtIntern (live uploads carry their own posting dates).
  const ago = (id: string, d: number) => new Date(Math.max(now - d * DAY - 3 * 3600000, +new Date(getOpportunity(id)!.postedAt) + 2 * 3600000)).toISOString();
  // A later upload can drop a listing; keep only the ones that still exist.
  const track = DEMO_TRACK.filter(([id]) => !!getOpportunity(id));
  const saved = track.map(([id]) => id);
  const savedAt = Object.fromEntries(track.map(([id, , s]) => [id, ago(id, s)]));
  const tracked = track.filter(([, st]) => st !== "saved");
  const appStatus = Object.fromEntries(tracked.map(([id, st]) => [id, st as AppStatus]));
  const statusAt = Object.fromEntries(tracked.map(([id, , , c]) => [id, ago(id, c)]));
  const clicks = student ? tracked.map(([id, , s]) => ({ opportunityId: id, email: student.email, college: student.college, branch: student.branch, year: student.year, at: ago(id, Math.max(0, s - 1)) })) : [];
  return { saved, savedAt, appStatus, statusAt, clicks, followed: ["Visa", "Amazon", "Apple", "Qualcomm"], demoV2: true, demoPicks: true };
}

/** Internship credits, a senior's reply and WhatsApp reminders, so every student feature has something to show. */
export function demoExtras(now = Date.now()): Partial<State> {
  return {
    credits: demoCreditFile(now), seniorAsks: demoAsks(now),
    // Riya revised the coding-round sheet for her Visa shortlist, and keeps notes for the Amazon interview.
    matProgress: { "bigo-patterns": { opened: new Date(now - 3 * DAY).toISOString(), done: new Date(now - 3 * DAY).toISOString() } },
    prepNotes: { "amazon-software-engineering-intern-0a3c": "Practise hash maps, BFS and two pointers on timed problems.\nPrepare two Leadership Principles stories: the CampusQ launch (ownership) and the NLP lab results (dive deep)." },
    reminders: { deadline: true, weekly: true, log: true }, remindOff: [],
    digest: { email: true, whatsapp: true, frequency: "weekly" },
  };
}

/** About 85% ready: transcript and college ID still missing so the "Next" hint shows. */
export function showcaseStory(s: Student): StudentStory {
  const at = new Date(Date.now() - 9 * DAY).toISOString();
  const first = s.name.split(" ")[0] || "Riya";
  return {
    personal: { dob: "2005-06-21", gender: "Female", city: "Vijayawada", rollNo: "AP23110010417" },
    summary: "Third-year CSE student at SRM University who builds full-stack and ML projects. Won two hackathons, interned with the college's research lab, and wants a backend or AI engineering internship for summer 2027.",
    skills: ["Python", "Java", "React", "Node.js", "SQL", "PyTorch", "Docker", "Git"],
    education: [
      { id: uid(), level: "Degree", institution: s.college, course: `B.Tech ${s.branch}`, score: "9.12 CGPA", startYear: "2023", endYear: "2027", degreeType: "B.Tech", backlogs: "0" },
      { id: uid(), level: "Class 12", institution: "Sri Chaitanya Junior College, Vijayawada", course: "MPC", score: "96.4%", startYear: "2021", endYear: "2023" },
      { id: uid(), level: "Class 10", institution: "Kendriya Vidyalaya No. 1, Vijayawada", course: "CBSE", score: "94.6%", startYear: "2020", endYear: "2021" },
    ],
    experience: [
      { id: uid(), role: "Research intern, NLP lab", org: "SRM University", start: "May 2026", end: "Jul 2026", summary: "Fine-tuned a Telugu–English translation model; improved BLEU by 3.1 points on the lab benchmark." },
      { id: uid(), role: "Web lead", org: "Infinitus tech fest", start: "Aug 2025", end: "Feb 2026", summary: "Led a 5-person team that shipped the fest site and registrations for 4,000+ visitors." },
    ],
    projects: [
      { id: uid(), title: "KisanMitra – crop price predictor", link: "https://github.com/riyasharma-dev/kisanmitra", summary: "LSTM model on Agmarknet data with a WhatsApp bot that sends weekly price forecasts to farmers." },
      { id: uid(), title: "CampusQ – canteen queue app", link: "https://github.com/riyasharma-dev/campusq", summary: "React + Node app with live order tokens; used by 1,200 students in its first month." },
      { id: uid(), title: "Resume parser API", link: "", summary: "FastAPI service that extracts skills and education from PDF resumes using spaCy." },
    ],
    achievements: [
      { id: uid(), title: "Winner, Smart India Hackathon internal round", issuer: "SRM University", year: "2025" },
      { id: uid(), title: "Top 4%, Codeforces (Specialist, 1512)", issuer: "Codeforces", year: "2026" },
    ],
    links: { linkedin: "https://www.linkedin.com/in/riyasharma-dev", github: "https://github.com/riyasharma-dev", website: "" },
    documents: [
      { id: uid(), kind: "resume", name: `${first}_Sharma_Resume_2026.pdf`, uploadedAt: at },
      { id: uid(), kind: "certificate", name: "SIH_Internal_Winner.pdf", uploadedAt: at },
    ],
  };
}
