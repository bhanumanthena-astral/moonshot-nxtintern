/**
 * Application kit: for each question the employer's form asks, a draft answer built from My Story.
 * Reads only agentProfile() (the one form-fill contract). Templates, not AI: nothing is invented
 * about the student, and a missing detail produces an "Add ..." prompt instead of a gap.
 */
import type { Opportunity } from "./data";
import type { FormQuestion } from "./details";
import { canonicalSkill } from "./skills";
import type { agentProfile, SectionKey } from "./story";

export type Profile = ReturnType<typeof agentProfile>;
export interface KitItem {
  q: FormQuestion;
  draft?: string | undefined;
  /** For file questions: the My Story document that answers it. */
  doc?: string | undefined;
  missing?: { text: string; section: SectionKey } | undefined;
  /** Nothing in My Story answers this: the student writes it. */
  own?: boolean | undefined;
  limitWords?: number | undefined;
  shortened?: boolean | undefined;
}

const ord = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
export const wordCount = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
export const limitWordsOf = (limit?: string) => { const m = limit?.match(/(\d+)\s*words?/i); return m ? Number(m[1]) : undefined; };
const firstSentence = (t: string) => (t.match(/^[^.!?]+[.!?]/)?.[0] ?? t).trim();
const lowerFirst = (t: string) => (t ? t.charAt(0).toLowerCase() + t.slice(1) : t);
const stripEnd = (t: string) => t.replace(/[.!?\s]+$/, "");

const STOP = new Set(["and", "the", "for", "with", "your", "you", "basics", "intern", "internship", "role", "semester", "summer", "program"]);
const SYN: Record<string, string> = { lstm: "ml", "machine": "ml", learning: "ml", model: "ml", models: "ml", pytorch: "ml", spacy: "nlp", nlp: "nlp", language: "nlp", generative: "ml", ai: "ml" };
const tokens = (t: string) => t.toLowerCase().split(/[^a-z0-9+#]+/).filter((w) => w.length >= 2).map((w) => SYN[w] ?? w);
/** Projects ordered by how many of the listing's skills and topics they mention. */
export function rankProjects(p: Profile, o: Opportunity) {
  const words = new Set([...(o.details?.skillNeeds ?? []).map((s) => s.skill), ...(o.details?.prepRounds ?? []).flatMap((r) => r.topics), ...(o.interests ?? []), o.title]
    .flatMap((w) => tokens(w)).filter((w) => !STOP.has(w)));
  const score = (t: string) => tokens(t).filter((w) => words.has(w)).length;
  return [...p.projects].map((x, i) => ({ x, s: score(`${x.title} ${x.summary}`), i })).sort((a, b) => b.s - a.s || a.i - b.i).map((r) => r.x);
}

const matchedSkills = (p: Profile, o: Opportunity) => {
  const need = new Set((o.details?.skillNeeds ?? []).map((s) => (canonicalSkill(s.skill) ?? s.skill).toLowerCase()));
  return p.skills.filter((k) => need.has((canonicalSkill(k) ?? k).toLowerCase()));
};

/** Fit sentences into a word limit: drop the optional ones first, then cut at a sentence end. */
function fit(sentences: { t: string; optional?: boolean }[], limit?: number) {
  let parts = sentences.filter((x) => x.t);
  const text = () => parts.map((x) => x.t).join(" ");
  if (!limit || wordCount(text()) <= limit) return { text: text(), shortened: false };
  for (let i = parts.length - 1; i >= 0 && wordCount(text()) > limit; i--) if (parts[i]!.optional) parts = parts.filter((_, j) => j !== i);
  while (parts.length > 1 && wordCount(text()) > limit) parts = parts.slice(0, -1);
  let t = text();
  if (wordCount(t) > limit) t = t.split(/\s+/).slice(0, limit).join(" ").replace(/[,;:]$/, "") + "…";
  return { text: t, shortened: true };
}

/** "Why this role" or statement of purpose, from the student's own details only. */
export function motivationDraft(p: Profile, o: Opportunity, kind: "why" | "sop", limit?: number) {
  const proj = rankProjects(p, o)[0];
  const skills = matchedSkills(p, o);
  const exp = p.experience[0];
  const own = p.motivation?.trim() || firstSentence(p.summary);
  const year = typeof p.year === "number" && p.year >= 1 && p.year <= 4 ? `${ord(p.year)}-year ` : "";
  return fit([
    { t: p.branch && p.college ? `I'm a ${year}${p.branch} student at ${p.college}.` : "" },
    { t: own && !/student at/i.test(own) ? own : "", optional: true },
    { t: proj ? `The work closest to this role is ${proj.title}: ${lowerFirst(stripEnd(proj.summary))}.` : "" },
    { t: kind === "sop" && exp ? `As ${exp.role} at ${exp.org}, I ${lowerFirst(stripEnd(exp.summary))}.` : "", optional: true },
    { t: skills.length ? `I work with ${skills.slice(0, 4).join(", ")}, which this role asks for.` : "", optional: true },
    { t: `I'd like to bring this to the ${o.title} role at ${o.company} and learn from the team there.` },
  ], limit);
}

const DOC_FOR: Partial<Record<NonNullable<FormQuestion["answerFrom"]>, { kind: string; label: string }>> = {
  resume: { kind: "resume", label: "your resume" }, transcript: { kind: "transcript", label: "your transcript or marksheets" },
  collegeId: { kind: "collegeId", label: "your college ID" }, noc: { kind: "noc", label: "a bonafide or NOC" },
  certificate: { kind: "certificate", label: "your certificates" }, photo: { kind: "other", label: "a photograph (under Other)" },
};

export function kitItem(q: FormQuestion, p: Profile, o: Opportunity): KitItem {
  const limitWords = limitWordsOf(q.limit);
  const base = { q, limitWords };
  const val = (v: unknown, text: string, section: SectionKey): KitItem => (v !== undefined && v !== null && String(v).trim() ? { ...base, draft: String(v) } : { ...base, missing: { text, section } });
  const doc = DOC_FOR[q.answerFrom ?? "custom"];
  if (doc) {
    const d = p.documents.find((x) => x.kind === doc.kind && (doc.kind !== "other" || /photo|passport|pic/i.test(x.name)));
    return d ? { ...base, doc: d.name } : { ...base, missing: { text: `Upload ${doc.label} in My Story`, section: "documents" } };
  }
  switch (q.answerFrom) {
    case "name": return val(p.fullName, "Add your name", "personal");
    case "email": return val(p.email, "Add your email", "personal");
    case "phone": return val(p.phone, "Add your mobile number", "personal");
    case "college": return val(p.college, "Add your college", "personal");
    case "degree": return val(p.degree, "Add your degree", "education");
    case "semester": return val(p.semester, "Add your semester", "personal");
    case "gradYear": return val(p.graduationYear, "Add your graduation year", "education");
    case "cgpa": return val(p.cgpa, "Add your CGPA", "education");
    case "summary": return val(p.summary, "Write a short summary", "summary");
    case "skills": return val(p.skills.join(", "), "Add your skills", "skills");
    case "links": { const l = [p.github && `GitHub: ${p.github}`, p.linkedin && `LinkedIn: ${p.linkedin}`, p.website && `Website: ${p.website}`].filter(Boolean).join("\n"); return val(l, "Add your GitHub or LinkedIn", "links"); }
    case "projects": {
      const ps = rankProjects(p, o).slice(0, 3);
      if (!ps.length) return { ...base, missing: { text: "Add your projects", section: "projects" } };
      const f = fit(ps.map((x, i) => ({ t: `${x.title}${x.link ? ` (${x.link})` : ""}: ${stripEnd(x.summary)}.`, optional: i > 0 })), limitWords);
      return { ...base, draft: f.text.replace(/\. (?=\S)/g, ".\n"), shortened: f.shortened };
    }
    case "experience": {
      if (!p.experience.length) return { ...base, missing: { text: "Add your experience", section: "experience" } };
      const f = fit(p.experience.map((x, i) => ({ t: `${x.role}, ${x.org} (${[x.start, x.end].filter(Boolean).join(" to ")}): ${stripEnd(x.summary)}.`, optional: i > 0 })), limitWords);
      return { ...base, draft: f.text, shortened: f.shortened };
    }
    case "why":
    case "sop": {
      if (!p.summary && !p.projects.length) return { ...base, missing: { text: "Write a short summary and add a project", section: "summary" } };
      const f = motivationDraft(p, o, q.answerFrom, limitWords);
      return { ...base, draft: f.text, shortened: f.shortened };
    }
    default: return { ...base, own: true };
  }
}

export function applicationKit(o: Opportunity, p: Profile) {
  const items = (o.details?.formQuestions ?? []).map((q) => kitItem(q, p, o));
  return { items, ready: items.filter((i) => i.draft || i.doc).length, total: items.length };
}
