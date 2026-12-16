/**
 * Seniors who got in (demo): students from the same college who chose to be listed against a
 * company they interned with or a contest they did well in. Students can send them a question;
 * only the student's name and branch are shared, never contact details.
 */
import type { Opportunity } from "./data";

export interface Senior { id: string; name: string; college: string; branch: string; batch: string; company: string; role: string; when: string; outcome: string; tip?: string }
export interface SeniorAsk { id: string; seniorId: string; oppId: string; text: string; at: string; reply?: string | undefined; replyAt?: string | undefined }

const SRM = "SRM University";
export const SENIORS: Senior[] = [
  { id: "s1", name: "Sneha P.", college: SRM, branch: "CSE", batch: "2026", company: "Visa", role: "Software Engineering Intern", when: "Summer 2025", outcome: "Interned", tip: "Revise OOP and practise timed problems before the assessment." },
  { id: "s2", name: "Karthik V.", college: SRM, branch: "CSE", batch: "2025", company: "Visa", role: "Software Engineering Intern", when: "Summer 2024", outcome: "Interned, then joined full-time" },
  { id: "s3", name: "Rahul M.", college: SRM, branch: "CSE", batch: "2026", company: "Amazon", role: "SDE Intern", when: "Summer 2025", outcome: "Interned" },
  { id: "s4", name: "Divya K.", college: SRM, branch: "CSE", batch: "2026", company: "Razorpay", role: "AI Builder Intern", when: "Jan–Jun 2026", outcome: "Interned", tip: "Keep the demo video under five minutes and show the agent failing gracefully too." },
  { id: "s5", name: "Nikhil S.", college: SRM, branch: "IT", batch: "2026", company: "FamPay", role: "Backend Engineering Intern", when: "Jan–Jun 2026", outcome: "Interned", tip: "The take-home is judged on tests and readability, not only on whether it runs." },
  { id: "s6", name: "Ananya R.", college: SRM, branch: "CSE", batch: "2026", company: "London Stock Exchange Group", role: "AI/ML Intern", when: "Jan–Jun 2026", outcome: "Interned" },
  { id: "s7", name: "Harsha T.", college: SRM, branch: "ECE", batch: "2026", company: "C-DOT (Dept. of Telecommunications)", role: "Research Intern", when: "Summer 2025", outcome: "Interned", tip: "Ask your department for the NOC early; mine took a week." },
  { id: "s8", name: "Meghana B.", college: SRM, branch: "CSE", batch: "2027", company: "Tata Consultancy Services", role: "CodeVita Season 13", when: "2025", outcome: "Reached Round 2" },
  { id: "s9", name: "Vamsi K.", college: SRM, branch: "CSE", batch: "2025", company: "Google", role: "STEP Intern", when: "Summer 2023", outcome: "Interned" },
  { id: "s10", name: "Pooja N.", college: SRM, branch: "CSE", batch: "2026", company: "PayPal", role: "Software Engineer Intern", when: "Summer 2025", outcome: "Interned" },
  { id: "s11", name: "Sai Teja G.", college: SRM, branch: "ECE", batch: "2026", company: "Qualcomm", role: "Hardware Engineering Intern", when: "Jan–Jun 2026", outcome: "Interned" },
  { id: "s12", name: "Aditya R.", college: SRM, branch: "CSE", batch: "2026", company: "Capital One", role: "Business Analyst Intern", when: "Summer 2025", outcome: "Interned" },
  { id: "s13", name: "Kavya M.", college: SRM, branch: "CSE", batch: "2026", company: "Electronic Arts", role: "Software Engineering Intern", when: "Jan–Jun 2026", outcome: "Interned" },
];

export const seniorsFor = (o: Pick<Opportunity, "company">, college: string, list = SENIORS) => list.filter((s) => s.college === college && s.company === o.company);
export const seniorById = (id: string) => SENIORS.find((s) => s.id === id);

/** One answered question so the demo shows what a reply looks like. */
export function demoAsks(now = Date.now()): SeniorAsk[] {
  const d = (n: number) => new Date(now - n * 86400000).toISOString();
  return [{ id: "a1", seniorId: "s1", oppId: "visa-software-engineering-intern-4de0", text: "What did the online assessment cover, and how long was it?", at: d(6), reply: "Mostly problem solving with a few questions on JavaScript and OOP. Practise timed problems on arrays and strings, and revise classes and interfaces. All the best!", replyAt: d(5) }];
}
