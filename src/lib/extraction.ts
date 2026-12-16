/**
 * How the scrapers pull listing details (pass 2: the official page; pass 3: prep research),
 * the fixed output format they must return, the automatic checks before an item reaches the
 * validator queue, and the cross-check. Pure: the backend function in a later step imports this.
 *
 * Perplexity: Sonar Chat Completions support ended on 27 Sep 2026; new work uses the Agent API
 * (responses.create + web_search tool + response_format json_schema). Links are taken from the
 * search results the API returns (source_index), never from the model's own text.
 */
import {
  type CrossCheck, type EligibilityRule, type FormQuestion, type ListingDetails, type PrepRound, type RuleKind, type SkillNeed,
  allDetailItems, hostOf, isOfficialSource,
} from "./details";
import { canonicalSkill } from "./skills";

export const RULE_KINDS: RuleKind[] = ["batch", "degree", "branch", "cgpa", "percent", "year", "backlogs", "age", "nationality", "institute", "other"];
const str = { type: "string" } as const;
const int = { type: "integer" } as const;
const obj = (properties: Record<string, unknown>) => ({ type: "object", additionalProperties: false, required: Object.keys(properties), properties });
const arr = (items: unknown) => ({ type: "array", items });

/** Pass 2 output format. Every object closes additionalProperties and lists every field as required (Perplexity's rules). */
export const DETAILS_SCHEMA = obj({
  eligibility: arr(obj({ kind: { type: "string", enum: RULE_KINDS }, value: str, text: str, quote: str, source_index: int })),
  skills: arr(obj({ skill: str, level: { type: "string", enum: ["required", "nice"] }, quote: str, source_index: int })),
  form_questions: arr(obj({ label: str, type: { type: "string", enum: ["short", "long", "file", "link", "choice"] }, limit: str, required: { type: "boolean" }, quote: str, source_index: int })),
  rounds: arr(obj({ order: int, name: str, format: str, topics: arr(str), quote: str, source_index: int })),
});
/** Pass 3 output format: rounds only, from other sites. Topics and formats, never copied questions. */
export const PREP_SCHEMA = obj({
  rounds: arr(obj({ order: int, name: str, format: str, topics: arr(str), quote: str, source_index: int })),
});

export interface ListingRef { title: string; company: string; applyUrl: string }
export const detailsPrompt = (l: ListingRef) => [
  `You are reading the official page for one student opportunity: ${l.title} at ${l.company} (${l.applyUrl}).`,
  `Return only facts this page states. For every fact, copy the exact words from the page into "quote" and give the index of the search result it came from in "source_index".`,
  `If the page does not state something, leave it out. Do not guess.`,
  `Return: eligibility rules, required and nice-to-have skills, the questions the application form asks, and the selection rounds with their format.`,
].join("\n");
export const prepPrompt = (l: ListingRef) => [
  `Find how ${l.company} selects candidates for "${l.title}" or the same role in the last two years, from interview reports by past candidates and the company's careers blog.`,
  `For each round return its order, name, format (duration and question types) and the topics it covers. Copy the exact supporting words into "quote" with "source_index".`,
  `Do not copy any test or interview questions. If you find nothing reliable, return an empty list.`,
].join("\n");

export const DENYLIST = ["-reddit.com", "-quora.com", "-telegram.me", "-t.me", "-whatsapp.com"];
/** Perplexity Agent API endpoint (/v1/responses is accepted as an alias). Called only from the backend; the key never reaches the browser. */
export const AGENT_ENDPOINT = "https://api.perplexity.ai/v1/agent";
/**
 * Request body for Perplexity's Agent API. Pass 2 allowlists the official site; pass 3 denylists untrusted sites
 * (never both in one request). A model without a provider prefix (e.g. "pro-search") is sent as a preset.
 * The docs show JSON-schema output as `response_format`; their FAQ also names `text.format`. Confirm on the first live call.
 */
export function buildAgentRequest(pass: "details" | "prep", l: ListingRef, opts: { model: string; officialDomains?: string[] | undefined; untrusted?: string[] | undefined; recency?: "day" | "week" | "month" | "year" | undefined }) {
  const domains = opts.officialDomains?.length ? opts.officialDomains : [hostOf(l.applyUrl)].filter(Boolean);
  const deny = opts.untrusted?.length ? opts.untrusted.map((d) => `-${d.replace(/^-/, "")}`) : DENYLIST;
  const filters = pass === "details" ? { search_domain_filter: domains.slice(0, 10) } : { search_domain_filter: deny.slice(0, 10), ...(opts.recency ? { search_recency_filter: opts.recency } : {}) };
  return {
    ...(opts.model.includes("/") ? { model: opts.model } : { preset: opts.model }),
    input: pass === "details" ? detailsPrompt(l) : prepPrompt(l),
    tools: [{ type: "web_search", filters }],
    response_format: { type: "json_schema", json_schema: { name: pass === "details" ? "listing_details" : "prep_rounds", schema: pass === "details" ? DETAILS_SCHEMA : PREP_SCHEMA } },
  };
}

// ---------- Turning engine output into checkable details ----------
interface RawRule { kind: string; value: string; text: string; quote: string; source_index: number }
interface RawSkill { skill: string; level: string; quote: string; source_index: number }
interface RawQuestion { label: string; type: string; limit: string; required: boolean; quote: string; source_index: number }
interface RawRound { order: number; name: string; format: string; topics: string[]; quote: string; source_index: number }
export interface RawDetails { eligibility?: RawRule[]; skills?: RawSkill[]; form_questions?: RawQuestion[]; rounds?: RawRound[] }
export interface SearchResult { url: string; title?: string | undefined }
export interface ExtractContext { applyUrl: string; engine: string; foundAt: string; sources: SearchResult[]; basis?: "official" | "reported" }

const id = (p: string, i: number) => `${p}${i + 1}`;
const answerFromLabel = (label: string): FormQuestion["answerFrom"] => {
  const l = label.toLowerCase();
  if (/statement of purpose|\bsop\b|motivation|cover letter/.test(l)) return "sop";
  if (/why .*(join|role|us|company|intern)/.test(l)) return "why";
  if (/resume|\bcv\b/.test(l)) return "resume";
  if (/transcript|marksheet|mark sheet|grade card/.test(l)) return "transcript";
  if (/\bnoc\b|no.objection|bonafide/.test(l)) return "noc";
  if (/photo/.test(l)) return "photo";
  if (/college id|id card/.test(l)) return "collegeId";
  if (/certificate/.test(l)) return "certificate";
  if (/project/.test(l)) return "projects";
  if (/experience|internship/.test(l)) return "experience";
  if (/skill/.test(l)) return "skills";
  if (/github|linkedin|portfolio|link/.test(l)) return "links";
  if (/cgpa|gpa|percentage|marks/.test(l)) return "cgpa";
  if (/semester|year of study/.test(l)) return "semester";
  if (/degree|course/.test(l)) return "degree";
  if (/institute|college|university/.test(l)) return "college";
  if (/e-?mail/.test(l)) return "email";
  if (/phone|mobile/.test(l)) return "phone";
  if (/name/.test(l)) return "name";
  if (/about you|summary|introduce/.test(l)) return "summary";
  return "custom";
};

/** Engine JSON → details marked "Not yet checked", each with its source taken from the API's own search results. */
export function normaliseExtraction(raw: RawDetails, ctx: ExtractContext): ListingDetails {
  const src = (i: number, quote: string) => {
    const url = ctx.sources[i]?.url ?? "";
    return url ? { url, quote: quote.trim(), kind: isOfficialSource(url, ctx.applyUrl) ? "official" as const : "other" as const, engine: ctx.engine, foundAt: ctx.foundAt } : undefined;
  };
  const eligibilityRules: EligibilityRule[] = (raw.eligibility ?? []).filter((r) => RULE_KINDS.includes(r.kind as RuleKind))
    .map((r, i) => ({ id: id("r", i), kind: r.kind as RuleKind, value: r.value.trim(), text: r.text.trim(), source: src(r.source_index, r.quote), status: "unchecked" }));
  const skillNeeds: SkillNeed[] = (raw.skills ?? []).map((s) => ({ skill: canonicalSkill(s.skill) ?? s.skill.trim(), level: s.level === "nice" ? "nice" as const : "required" as const, source: src(s.source_index, s.quote), status: "unchecked" as const }))
    .filter((s, i, a) => a.findIndex((x) => x.skill === s.skill) === i);
  const formQuestions: FormQuestion[] = (raw.form_questions ?? []).map((q, i) => ({ id: id("f", i), label: q.label.trim(), type: (["short", "long", "file", "link", "choice"].includes(q.type) ? q.type : "short") as FormQuestion["type"], limit: q.limit.trim() || undefined, required: !!q.required, answerFrom: answerFromLabel(q.label), source: src(q.source_index, q.quote), status: "unchecked" }));
  const prepRounds: PrepRound[] = (raw.rounds ?? []).map((r, i) => {
    const source = src(r.source_index, r.quote);
    return { id: id(ctx.basis === "reported" ? "p" : "o", i), order: r.order || i + 1, name: r.name.trim(), format: r.format.trim(), topics: r.topics.map((t) => t.trim()).filter(Boolean), practice: [], basis: ctx.basis === "reported" || source?.kind !== "official" ? "reported" as const : "official" as const, source, status: "unchecked" };
  });
  return { eligibilityRules, skillNeeds, formQuestions, prepRounds };
}

// ---------- Automatic checks (before the queue) ----------
export interface DetailIssue { key: string; level: "block" | "warn"; msg: string }
const num = (v: string) => Number.parseFloat(v.replace(/[^\d.]/g, ""));
/** Problems a validator must see. "block" problems stop posting until the detail is fixed or removed. */
export function detailIssues(d: ListingDetails | undefined, applyUrl: string, now = new Date()): DetailIssue[] {
  if (!d) return [];
  const out: DetailIssue[] = [];
  const year = now.getUTCFullYear();
  for (const r of d.eligibilityRules ?? []) {
    if (r.status === "removed") continue;
    const k = `rule:${r.id}`;
    if (!r.source?.quote) out.push({ key: k, level: "block", msg: `"${r.text}" has no quoted words from a source.` });
    else if (r.source.kind !== "official" || !isOfficialSource(r.source.url, applyUrl)) out.push({ key: k, level: "block", msg: `"${r.text}" does not come from the official site.` });
    if (r.kind === "cgpa" && !(num(r.value) > 0 && num(r.value) <= 10)) out.push({ key: k, level: "block", msg: `CGPA "${r.value}" is outside 0 to 10.` });
    if (r.kind === "percent" && !(num(r.value) > 0 && num(r.value) <= 100)) out.push({ key: k, level: "block", msg: `Percentage "${r.value}" is outside 0 to 100.` });
    if (r.kind === "batch") { const ys = r.value.split(/[,\s]+/).map(Number).filter(Boolean); if (ys.length && ys.every((y) => y < year)) out.push({ key: k, level: "block", msg: `Batch ${r.value} has already graduated.` }); }
  }
  for (const s of d.skillNeeds ?? []) {
    if (s.status === "removed") continue;
    const k = `skill:${s.skill}`;
    if (!s.source?.quote) out.push({ key: k, level: "warn", msg: `Skill "${s.skill}" has no quoted words from a source.` });
    if (!canonicalSkill(s.skill)) out.push({ key: k, level: "warn", msg: `"${s.skill}" is not on the shared skill list.` });
  }
  for (const q of d.formQuestions ?? []) {
    if (q.status === "removed") continue;
    const k = `question:${q.id}`;
    if (!q.source?.quote) out.push({ key: k, level: "warn", msg: `Form question "${q.label}" has no source. Fine if you saw it on the form yourself.` });
    if (!q.answerFrom || q.answerFrom === "custom") out.push({ key: k, level: "warn", msg: `"${q.label}" is not linked to a My Story detail.` });
  }
  for (const r of d.prepRounds ?? []) {
    if (r.status === "removed") continue;
    const k = `round:${r.id}`;
    if (r.basis === "official" && !(r.source && isOfficialSource(r.source.url, applyUrl))) out.push({ key: k, level: "block", msg: `"${r.name}" is marked official but its source is ${r.source ? hostOf(r.source.url) : "missing"}.` });
    if (!r.practice.filter(Boolean).length) out.push({ key: k, level: "warn", msg: `"${r.name}" has no practice questions yet.` });
  }
  return out;
}

// ---------- Cross-check ----------
const squash = (s: string) => s.toLowerCase().replace(/[‘’“”]/g, "'").replace(/\s+/g, " ").trim();
/**
 * Re-reads the stored page text for each detail and marks it agrees / disagrees / not-found.
 * In the prototype the page text is what the scraper saved; the live version re-fetches the page with a second engine.
 */
export function crossCheck(d: ListingDetails, pages: { url: string; text: string }[], applyUrl: string): ListingDetails {
  const text = (url: string) => pages.find((p) => p.url === url)?.text;
  const verdict = (x: { source?: { url: string; quote: string } | undefined }, officialClaim = false): CrossCheck => {
    if (!x.source?.quote) return "not-found";
    const t = text(x.source.url);
    if (!t || !squash(t).includes(squash(x.source.quote))) return "not-found";
    if (officialClaim && !isOfficialSource(x.source.url, applyUrl)) return "disagrees";
    return "agrees";
  };
  return {
    ...d,
    eligibilityRules: d.eligibilityRules?.map((r) => ({ ...r, crossCheck: verdict(r, true) })),
    skillNeeds: d.skillNeeds?.map((s) => ({ ...s, crossCheck: verdict(s) })),
    formQuestions: d.formQuestions?.map((q) => ({ ...q, crossCheck: verdict(q) })),
    prepRounds: d.prepRounds?.map((r) => ({ ...r, crossCheck: verdict(r, r.basis === "official") })),
  };
}

export const crossCheckCounts = (d?: ListingDetails) => {
  const items = allDetailItems(d).filter((x) => x.item.status !== "removed");
  return { agrees: items.filter((x) => x.item.crossCheck === "agrees").length, disagrees: items.filter((x) => x.item.crossCheck === "disagrees").length, notFound: items.filter((x) => x.item.crossCheck === "not-found").length };
};
