import type { Student } from "@/lib/store";

/** Everything an application form usually asks for. The future agent reads only agentProfile(). */
export interface Education {
  id: string; level: "Degree" | "Class 12" | "Class 10" | "Diploma"; institution: string; course: string; score: string; startYear: string; endYear: string;
  /** Degree entries only: B.Tech, BE, BSc, BBA, MBA and so on. */
  degreeType?: string | undefined;
  /** Degree entries only: number of active backlogs, as text from the form. */
  backlogs?: string | undefined;
}
export interface Experience { id: string; role: string; org: string; start: string; end: string; summary: string }
export interface Project { id: string; title: string; link: string; summary: string }
export interface Achievement { id: string; title: string; issuer: string; year: string }
export type DocKind = "resume" | "cover" | "transcript" | "collegeId" | "certificate" | "noc" | "other";
export interface StoryDoc { id: string; kind: DocKind; name: string; uploadedAt: string }
export interface Personal { dob: string; gender: string; city: string; rollNo: string }
export interface StudentStory {
  personal: Personal;
  summary: string;
  /** Optional "why I want this kind of role" paragraph the application kit reuses. */
  motivation?: string | undefined;
  skills: string[];
  education: Education[];
  experience: Experience[];
  projects: Project[];
  achievements: Achievement[];
  links: { linkedin: string; github: string; website: string };
  documents: StoryDoc[];
}

export const EMPTY_STORY: StudentStory = {
  personal: { dob: "", gender: "", city: "", rollNo: "" }, summary: "", skills: [], education: [], experience: [], projects: [], achievements: [],
  links: { linkedin: "", github: "", website: "" }, documents: [],
};

export const DOC_KINDS: { kind: DocKind; label: string; multi: boolean }[] = [
  { kind: "resume", label: "Resume", multi: false },
  { kind: "cover", label: "Cover letter", multi: false },
  { kind: "transcript", label: "Transcript", multi: false },
  { kind: "collegeId", label: "College ID", multi: false },
  { kind: "certificate", label: "Certificates", multi: true },
  { kind: "noc", label: "Bonafide or NOC", multi: false },
  { kind: "other", label: "Other", multi: true },
];

export const uid = () => Math.random().toString(36).slice(2, 10);

export type SectionKey = "personal" | "interests" | "summary" | "education" | "experience" | "projects" | "skills" | "achievements" | "links" | "documents";
export interface Missing { section: SectionKey; text: string }

const has = (d: StudentStory, k: DocKind) => d.documents.some((x) => x.kind === k);

/** Checks behind the "Ready for auto-fill" meter, in the order they are shown. */
export function storyChecks(story: StudentStory, s: Student): (Missing & { done: boolean })[] {
  const p = story.personal;
  return [
    { section: "personal", text: "Add your mobile number", done: !!s.mobile },
    { section: "personal", text: "Add date of birth and city", done: !!(p.dob && p.city) },
    { section: "personal", text: "Add your roll number", done: !!p.rollNo },
    { section: "interests", text: "Pick at least one interest", done: (s.interests ?? []).length > 0 },
    { section: "summary", text: "Write a short summary", done: story.summary.trim().length >= 40 },
    { section: "education", text: "Add your degree with CGPA", done: story.education.some((e) => e.level === "Degree" && !!e.score) },
    { section: "education", text: "Add Class 12 marks", done: story.education.some((e) => e.level === "Class 12" && !!e.score) },
    { section: "projects", text: "Add at least one project", done: story.projects.length > 0 },
    { section: "skills", text: "Add at least 3 skills", done: story.skills.length >= 3 },
    { section: "links", text: "Add your LinkedIn or GitHub", done: !!(story.links.linkedin || story.links.github) },
    { section: "documents", text: "Upload your resume", done: has(story, "resume") || !!s.resumeName },
    { section: "documents", text: "Upload a transcript", done: has(story, "transcript") },
    { section: "documents", text: "Upload your college ID", done: has(story, "collegeId") },
  ];
}
export const storyCompleteness = (story: StudentStory, s: Student) => { const c = storyChecks(story, s); return Math.round((c.filter((x) => x.done).length / c.length) * 100); };
/** Groups the same checks into the sections shown on the Home profile card. */
export const STORY_GROUPS: { label: string; sections: SectionKey[] }[] = [
  { label: "Personal", sections: ["personal"] }, { label: "Interests", sections: ["interests"] },
  { label: "Education", sections: ["education"] }, { label: "Projects and skills", sections: ["summary", "projects", "skills"] },
  { label: "Links", sections: ["links"] }, { label: "Documents", sections: ["documents"] },
];
export function storySections(story: StudentStory, s: Student) {
  const c = storyChecks(story, s);
  return STORY_GROUPS.map((g) => { const mine = c.filter((x) => g.sections.includes(x.section)); return { label: g.label, done: mine.filter((x) => x.done).length, total: mine.length, next: mine.find((x) => !x.done) }; });
}
export const missingItems = (story: StudentStory, s: Student): Missing[] => storyChecks(story, s).filter((c) => !c.done).map(({ section, text }) => ({ section, text }));

export const DEGREE_TYPES = ["B.Tech", "BE", "BSc", "BCA", "BBA", "BCom", "BA", "B.Des", "M.Tech", "ME", "MSc", "MCA", "MBA", "PhD", "Diploma", "Other"];
/** Degree type from the entry, or read from the course name ("B.Tech Computer Science" → "B.Tech"). */
export function degreeTypeOf(e: Education): string {
  if (e.degreeType) return e.degreeType;
  const c = e.course.replace(/\./g, "").toLowerCase();
  const hit = DEGREE_TYPES.find((t) => { const k = t.replace(/\./g, "").toLowerCase(); return c === k || c.startsWith(`${k} `); });
  return hit ?? "";
}

/** One flat, form-ready object. Future auto-fill reads only this. */
export function agentProfile(s: Student, story: StudentStory) {
  const deg = story.education.find((e) => e.level === "Degree");
  const c12 = story.education.find((e) => e.level === "Class 12");
  const c10 = story.education.find((e) => e.level === "Class 10");
  return {
    fullName: s.name, email: s.email, phone: s.mobile, dateOfBirth: story.personal.dob, gender: story.personal.gender, city: story.personal.city,
    college: s.college, branch: s.branch, year: s.year, semester: s.semester, rollNumber: story.personal.rollNo,
    cgpa: deg?.score ?? "", graduationYear: deg?.endYear ?? "", class12Score: c12?.score ?? "", class10Score: c10?.score ?? "",
    degree: deg ? (deg.course || deg.degreeType || "") : "", degreeType: deg ? degreeTypeOf(deg) : "", activeBacklogs: deg?.backlogs ?? "",
    summary: story.summary, motivation: story.motivation ?? "", skills: story.skills, interests: s.interests ?? [],
    experience: story.experience.map(({ id: _i, ...r }) => r), projects: story.projects.map(({ id: _i, ...r }) => r), achievements: story.achievements.map(({ id: _i, ...r }) => r),
    linkedin: story.links.linkedin, github: story.links.github, website: story.links.website,
    documents: story.documents.map((d) => ({ kind: d.kind, name: d.name, uploadedAt: d.uploadedAt })),
  };
}

/** Sample story for the demo student so the page is never empty. */
export function demoStory(s: Student): StudentStory {
  const at = new Date(Date.now() - 12 * 86400000).toISOString();
  return {
    personal: { dob: "2005-03-14", gender: "", city: "Amaravati", rollNo: "" },
    summary: `${s.year}${["st", "nd", "rd", "th"][Math.min(s.year, 4) - 1]} year ${s.branch} student who likes building small web apps and taking part in hackathons.`,
    skills: ["Python", "React", "SQL", "Figma"],
    education: [
      { id: uid(), level: "Degree", institution: s.college, course: `B.Tech ${s.branch}`, score: "8.4 CGPA", startYear: String(2027 - s.year), endYear: String(2031 - s.year) },
      { id: uid(), level: "Class 12", institution: "Sri Chaitanya Junior College", course: "MPC", score: "", startYear: "2021", endYear: "2023" },
    ],
    experience: [{ id: uid(), role: "Web team volunteer", org: "College tech fest", start: "Aug 2025", end: "Oct 2025", summary: "Built the event schedule page used by 2,000 visitors." }],
    projects: [
      { id: uid(), title: "Campus lost and found", link: "https://github.com/", summary: "React app where students post and claim lost items." },
      { id: uid(), title: "Mess menu bot", link: "", summary: "Telegram bot that sends the day's menu every morning." },
    ],
    achievements: [{ id: uid(), title: "Top 10, college hackathon", issuer: "Coding club", year: "2025" }],
    links: { linkedin: "", github: "https://github.com/", website: "" },
    documents: s.resumeName ? [{ id: uid(), kind: "resume", name: s.resumeName, uploadedAt: at }] : [{ id: uid(), kind: "resume", name: `${s.name.split(" ")[0]}_Resume.pdf`, uploadedAt: at }],
  };
}

/** Basics needed before Apply works: name, mobile, city and at least one interest. */
export function basicsMissing(story: StudentStory, s: Student): Missing[] {
  const m: Missing[] = [];
  if (!s.name.trim()) m.push({ section: "personal", text: "Add your name" });
  if (!s.mobile.trim()) m.push({ section: "personal", text: "Add your mobile number" });
  if (!story.personal.city.trim()) m.push({ section: "personal", text: "Add your city" });
  if ((s.interests ?? []).length === 0) m.push({ section: "interests", text: "Pick at least one interest" });
  return m;
}
export const basicsReady = (story: StudentStory, s: Student) => basicsMissing(story, s).length === 0;

/** Simulated resume reading: fills My Story with sample details until real parsing lands on the backend. */
export function fillFromResume(s: Student, fileName: string): StudentStory {
  const d = demoStory({ ...s, resumeName: fileName });
  return { ...d, documents: [{ id: uid(), kind: "resume", name: fileName, uploadedAt: new Date().toISOString() }] };
}
