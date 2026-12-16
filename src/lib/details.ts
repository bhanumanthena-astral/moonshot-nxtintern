/**
 * Listing details used by the three student features (Can I apply?, Application kit, Prepare)
 * and checked by validators before students see them. Pure so the backend can reuse it.
 *
 * Every detail carries its source (link + the exact words it came from) and a check status.
 * Students only ever see details a validator confirmed or edited (see publishedDetails).
 */
export type CheckStatus = "unchecked" | "confirmed" | "edited" | "removed";
export type CrossCheck = "agrees" | "disagrees" | "not-found";

export interface SourceRef {
  url: string;
  /** The exact words on the source page this detail came from. */
  quote: string;
  /** "official" = the employer's or organiser's own site. */
  kind: "official" | "other";
  engine?: string | undefined;
  foundAt?: string | undefined;
}

export interface Checked {
  source?: SourceRef | undefined;
  status: CheckStatus;
  checkedBy?: string | undefined;
  checkedAt?: string | undefined;
  crossCheck?: CrossCheck | undefined;
}

export type RuleKind = "batch" | "degree" | "branch" | "cgpa" | "percent" | "year" | "backlogs" | "age" | "nationality" | "institute" | "other";
export interface EligibilityRule extends Checked {
  id: string;
  kind: RuleKind;
  /** Machine-readable value: "2027,2028" for batch, "7" for cgpa, "B.Tech,BE" for degree, "3" for year (completed), "0" for backlogs. */
  value: string;
  /** How students read it, e.g. "CGPA 7.0 or above". */
  text: string;
}

export interface SkillNeed extends Checked { skill: string; level: "required" | "nice" }

export type AnswerFrom = "name" | "email" | "phone" | "college" | "degree" | "semester" | "gradYear" | "cgpa" | "summary" | "projects" | "experience" | "skills" | "sop" | "why" | "links" | "resume" | "transcript" | "collegeId" | "noc" | "photo" | "certificate" | "custom";
export interface FormQuestion extends Checked {
  id: string;
  label: string;
  type: "short" | "long" | "file" | "link" | "choice";
  /** e.g. "300 words", "PDF, 2 MB". */
  limit?: string | undefined;
  required: boolean;
  answerFrom?: AnswerFrom | undefined;
}

/** official = stated by the employer; reported = other sites or past candidates; suggested = written by our team. */
export type PrepBasis = "official" | "reported" | "suggested";
export interface PrepRound extends Checked {
  id: string;
  order: number;
  name: string;
  format: string;
  topics: string[];
  /** Practice questions written by our team on the topics; never copied from other sites. */
  practice: string[];
  tips?: string | undefined;
  basis: PrepBasis;
}

export interface ListingDetails {
  eligibilityRules?: EligibilityRule[] | undefined;
  skillNeeds?: SkillNeed[] | undefined;
  formQuestions?: FormQuestion[] | undefined;
  prepRounds?: PrepRound[] | undefined;
  /** When a validator last checked these details. */
  checkedAt?: string | undefined;
  checkedBy?: string | undefined;
}

export const PREP_BASIS_LABEL: Record<PrepBasis, string> = {
  official: "Official",
  reported: "Reported by other sites, checked by our team",
  suggested: "Suggested by our internship experts",
};

const live = <T extends Checked>(xs?: T[]) => (xs ?? []).filter((x) => x.status === "confirmed" || x.status === "edited");

/** What students may see: only confirmed or edited details. Undefined when nothing is left. */
export function publishedDetails(d?: ListingDetails): ListingDetails | undefined {
  if (!d) return undefined;
  const out: ListingDetails = {
    eligibilityRules: live(d.eligibilityRules), skillNeeds: live(d.skillNeeds), formQuestions: live(d.formQuestions),
    prepRounds: live(d.prepRounds).sort((a, b) => a.order - b.order), checkedAt: d.checkedAt, checkedBy: d.checkedBy,
  };
  const any = out.eligibilityRules!.length + out.skillNeeds!.length + out.formQuestions!.length + out.prepRounds!.length;
  return any ? out : undefined;
}

/** Every checkable item in one flat list, for counting and bulk actions. */
export function allDetailItems(d?: ListingDetails): { group: "rule" | "skill" | "question" | "round"; item: Checked; key: string }[] {
  if (!d) return [];
  return [
    ...(d.eligibilityRules ?? []).map((r) => ({ group: "rule" as const, item: r, key: `rule:${r.id}` })),
    ...(d.skillNeeds ?? []).map((s) => ({ group: "skill" as const, item: s, key: `skill:${s.skill}` })),
    ...(d.formQuestions ?? []).map((q) => ({ group: "question" as const, item: q, key: `question:${q.id}` })),
    ...(d.prepRounds ?? []).map((r) => ({ group: "round" as const, item: r, key: `round:${r.id}` })),
  ];
}

export const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };
/** Sites that re-post listings; they are never an official source. */
export const AGGREGATORS = ["notify.careers", "offcampusjobs4u.com", "hiretoday.in", "freshershunt.in", "job4freshers.co.in", "freejobalert.com", "jobyaari.com", "govtjobsalert.in", "talentd.in", "hackathonradar.com", "jagranjosh.com"];
export const isAggregator = (url: string) => { const h = hostOf(url); return AGGREGATORS.some((a) => h === a || h.endsWith(`.${a}`)); };
const rootOf = (host: string) => host.split(".").slice(-2).join(".");
/** A source is official when it sits on the same site as the official link and is not a re-posting site. */
export function isOfficialSource(sourceUrl: string, officialUrl: string) {
  if (!sourceUrl || isAggregator(sourceUrl) || isAggregator(officialUrl)) return false;
  const a = hostOf(sourceUrl), b = hostOf(officialUrl);
  return !!a && !!b && rootOf(a) === rootOf(b);
}

export const detailCounts = (d?: ListingDetails) => {
  const items = allDetailItems(d);
  return {
    total: items.length,
    unchecked: items.filter((x) => x.item.status === "unchecked").length,
    confirmed: items.filter((x) => x.item.status === "confirmed").length,
    edited: items.filter((x) => x.item.status === "edited").length,
    removed: items.filter((x) => x.item.status === "removed").length,
  };
};
