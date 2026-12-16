import { useState, type ReactNode } from "react";
import { AlertTriangle, Check, CheckCheck, CircleCheck, CircleDashed, CircleHelp, Pencil, Plus, RotateCcw, ScanSearch, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  PREP_BASIS_LABEL, detailCounts, hostOf, isOfficialSource,
  type AnswerFrom, type Checked, type CheckStatus, type EligibilityRule, type FormQuestion, type ListingDetails, type PrepBasis, type PrepRound, type RuleKind, type SkillNeed,
} from "@/lib/details";
import { RULE_KINDS, crossCheck, crossCheckCounts, detailIssues, type DetailIssue } from "@/lib/extraction";
import { CURRENT_VALIDATOR, skillsStore } from "@/lib/demo-stores";
import { canonicalSkill } from "@/lib/skills";

export type Group = "eligibilityRules" | "skillNeeds" | "formQuestions" | "prepRounds";
export const GROUPS: Group[] = ["eligibilityRules", "formQuestions", "skillNeeds", "prepRounds"];
const KEY_PREFIX: Record<Group, string> = { eligibilityRules: "rule", skillNeeds: "skill", formQuestions: "question", prepRounds: "round" };
const itemKey = (g: Group, x: Checked & { id?: string; skill?: string }) => `${KEY_PREFIX[g]}:${g === "skillNeeds" ? x.skill : x.id}`;

const RULE_LABEL: Record<RuleKind, string> = { batch: "Graduation batch", degree: "Degree", branch: "Branch", cgpa: "Minimum CGPA", percent: "Minimum percentage", year: "Years completed", backlogs: "Most backlogs allowed", age: "Maximum age", nationality: "Nationality", institute: "Institute", other: "Other rule" };
const RULE_HINT: Record<RuleKind, string> = { batch: "e.g. 2027,2028", degree: "e.g. B.Tech,BE or Bachelors", branch: "e.g. Computer Science,Electronics", cgpa: "e.g. 7", percent: "e.g. 70", year: "years completed, e.g. 2", backlogs: "e.g. 0", age: "e.g. 25", nationality: "e.g. Indian", institute: "e.g. NIRF top 30", other: "free text" };
const ANSWER_LABEL: Record<AnswerFrom, string> = { name: "Name", email: "Email", phone: "Mobile", college: "College", degree: "Degree", semester: "Semester", gradYear: "Graduation year", cgpa: "CGPA", summary: "Summary", projects: "Projects", experience: "Experience", skills: "Skills", sop: "Statement of purpose (drafted)", why: "Why this role (drafted)", links: "Links", resume: "Resume", transcript: "Transcript", collegeId: "College ID", noc: "NOC", photo: "Photograph", certificate: "Certificates", custom: "Student writes it" };

type AnyItem = EligibilityRule | SkillNeed | FormQuestion | PrepRound;
const stamp = (status: CheckStatus) => ({ status, checkedBy: CURRENT_VALIDATOR, checkedAt: new Date().toISOString() });

export function setItem(d: ListingDetails, g: Group, i: number, patch: Partial<AnyItem>): ListingDetails {
  const arr = [...((d[g] ?? []) as AnyItem[])];
  arr[i] = { ...arr[i]!, ...patch } as AnyItem;
  return { ...d, [g]: arr };
}
/** First item still "Not yet checked", in the order validators work through them. */
export function nextUnchecked(d?: ListingDetails): { g: Group; i: number } | null {
  if (!d) return null;
  for (const g of GROUPS) { const i = ((d[g] ?? []) as AnyItem[]).findIndex((x) => x.status === "unchecked"); if (i >= 0) return { g, i }; }
  return null;
}
export function isBlocked(d: ListingDetails | undefined, g: Group, i: number, officialUrl: string) {
  const x = (d?.[g] as AnyItem[] | undefined)?.[i];
  if (!d || !x) return false;
  const key = itemKey(g, x as Checked & { id?: string; skill?: string });
  return detailIssues(d, officialUrl).some((is) => is.key === key && is.level === "block");
}
export const confirmAt = (d: ListingDetails, g: Group, i: number) => setItem(d, g, i, stamp("confirmed"));
export const removeAt = (d: ListingDetails, g: Group, i: number) => setItem(d, g, i, stamp("removed"));

const CROSS: Record<string, { l: string; cls: string }> = { agrees: { l: "Cross-check agrees", cls: "bg-accent text-accent-foreground" }, disagrees: { l: "Cross-check disagrees", cls: "bg-coral/15 text-coral-deep" }, "not-found": { l: "Not found on the page", cls: "bg-gold/20 text-gold-foreground" } };
const STATUS: Record<CheckStatus, { l: string; cls: string }> = { unchecked: { l: "Not yet checked", cls: "bg-secondary text-muted-foreground" }, confirmed: { l: "Confirmed", cls: "bg-teal-deep text-primary-foreground" }, edited: { l: "Edited", cls: "bg-primary text-primary-foreground" }, removed: { l: "Removed", cls: "bg-muted text-muted-foreground" } };
const crossRank = (x: AnyItem) => (x.crossCheck === "disagrees" ? 0 : x.crossCheck === "not-found" ? 1 : 2);

interface Props {
  details?: ListingDetails | undefined;
  onChange: (d: ListingDetails) => void;
  pages: { url: string; text: string }[];
  officialUrl: string;
  editKey: string | null;
  setEditKey: (k: string | null) => void;
  onHover: (quote: string | null) => void;
}

export function DetailsReview({ details, onChange, pages, officialUrl, editKey, setEditKey, onHover }: Props) {
  if (!details) {
    return (
      <section className="rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
        <h2 className="font-display text-lg font-semibold">Listing details</h2>
        <p className="mt-1 text-sm text-muted-foreground">Eligibility rules, skills, form questions and selection rounds for students.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-full" onClick={() => toast.info("In the live version this reads the official page (pass 2) and past candidates' reports (pass 3). In this demo, six queue items already have details: Flipkart GRiD, Razorpay, Sarvam AI, HUL, Mercedes-Benz and MLH.")}><ScanSearch className="h-4 w-4" />Fetch details</Button>
          <Button variant="ghost" className="rounded-full" onClick={() => onChange({ eligibilityRules: [], skillNeeds: [], formQuestions: [], prepRounds: [] })}><Plus className="h-4 w-4" />Add them by hand</Button>
        </div>
      </section>
    );
  }
  const issues = detailIssues(details, officialUrl);
  const counts = detailCounts(details);
  const cc = crossCheckCounts(details);
  const run = () => {
    const next = crossCheck(details, pages, officialUrl);
    const c = crossCheckCounts(next);
    onChange(next);
    toast(`Cross-check: ${c.agrees} agree, ${c.disagrees} disagree, ${c.notFound} not found`, { description: c.disagrees + c.notFound ? "Those are now at the top of each section." : undefined });
  };
  const confirmAgreeing = () => {
    let d = details; let n = 0;
    for (const g of GROUPS) ((d[g] ?? []) as AnyItem[]).forEach((x, i) => { if (x.status === "unchecked" && x.crossCheck === "agrees" && !issues.some((is) => is.key === itemKey(g, x) && is.level === "block")) { d = confirmAt(d, g, i); n++; } });
    onChange(d); toast.success(n ? `Confirmed ${n} details that match their source` : "Nothing to confirm: run the cross-check first");
  };
  const common = { details, onChange, officialUrl, issues, editKey, setEditKey, onHover };
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">Listing details</h2>
          <p className="text-sm text-muted-foreground">{counts.unchecked} not yet checked · {counts.confirmed} confirmed · {counts.edited} edited · {counts.removed} removed{cc.agrees + cc.disagrees + cc.notFound ? ` · cross-check: ${cc.agrees} agree, ${cc.disagrees} disagree, ${cc.notFound} not found` : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" className="rounded-full" onClick={run}><ScanSearch className="h-4 w-4" />Cross-check details</Button>
          <Button size="sm" variant="outline" className="rounded-full" onClick={confirmAgreeing}><CheckCheck className="h-4 w-4" />Confirm all that agree</Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Hover a detail to highlight its quoted words in the source. Shortcuts: C confirm · E edit · X remove (the next unchecked detail).</p>
      <GroupBlock g="eligibilityRules" title="Eligibility rules" note="Must come from the employer's own site." {...common} blank={() => ({ id: `r${Date.now() % 100000}`, kind: "other", value: "", text: "", ...stamp("edited") })} />
      <GroupBlock g="formQuestions" title="Application form" note="Add questions you see on the form, even behind a login." {...common} blank={() => ({ id: `f${Date.now() % 100000}`, label: "", type: "short", required: true, answerFrom: "custom", ...stamp("edited") })} />
      <GroupBlock g="skillNeeds" title="Skills" note="Names come from the shared skill list." {...common} blank={() => ({ skill: "", level: "required", ...stamp("edited") })} />
      <GroupBlock g="prepRounds" title="Rounds and prep" note="Practice questions are written by our team; never copy them from other sites." {...common} blank={() => ({ id: `p${Date.now() % 100000}`, order: (details.prepRounds?.length ?? 0) + 1, name: "", format: "", topics: [], practice: [], basis: "official", ...stamp("edited") })} />
    </section>
  );
}

function GroupBlock({ g, title, note, details, onChange, officialUrl, issues, editKey, setEditKey, onHover, blank }: { g: Group; title: string; note: string; blank: () => AnyItem } & Omit<Props, "pages" | "details"> & { details: ListingDetails; issues: DetailIssue[] }) {
  const items = (details[g] ?? []) as AnyItem[];
  const order = items.map((x, i) => ({ x, i })).sort((a, b) => (a.x.status === "removed" ? 1 : 0) - (b.x.status === "removed" ? 1 : 0) || crossRank(a.x) - crossRank(b.x) || a.i - b.i);
  const add = () => { const next = { ...details, [g]: [...items, blank()] }; onChange(next); setEditKey(`${g}#${items.length}`); };
  return (
    <div className="rounded-xl border">
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2"><div><h3 className="font-semibold">{title} <span className="font-normal text-muted-foreground">· {items.filter((x) => x.status !== "removed").length}</span></h3><p className="text-xs text-muted-foreground">{note}</p></div>
        <Button size="sm" variant="ghost" className="rounded-full" onClick={add}><Plus className="h-4 w-4" />Add</Button></div>
      {items.length === 0 && <p className="px-3 py-3 text-sm text-muted-foreground">None found.</p>}
      <ul className="divide-y">{order.map(({ x, i }) => (
        <Row key={`${g}-${i}`} g={g} i={i} x={x} details={details} onChange={onChange} officialUrl={officialUrl}
          issues={issues.filter((is) => is.key === itemKey(g, x as Checked & { id?: string; skill?: string }))}
          editing={editKey === `${g}#${i}`} setEditKey={setEditKey} onHover={onHover} />
      ))}</ul>
    </div>
  );
}

function Row({ g, i, x, details, onChange, officialUrl, issues, editing, setEditKey, onHover }: { g: Group; i: number; x: AnyItem; details: ListingDetails; onChange: (d: ListingDetails) => void; officialUrl: string; issues: DetailIssue[]; editing: boolean; setEditKey: (k: string | null) => void; onHover: (q: string | null) => void }) {
  const removed = x.status === "removed";
  const blocked = issues.some((is) => is.level === "block");
  const src = x.source;
  return (
    <li className={cn("space-y-2 px-3 py-3", removed && "opacity-60", x.crossCheck === "disagrees" && !removed && "bg-coral/5")} onMouseEnter={() => onHover(src?.quote || null)} onMouseLeave={() => onHover(null)}>
      {editing ? <Editor g={g} x={x} officialUrl={officialUrl} onCancel={() => setEditKey(null)} onSave={(patch) => { onChange(setItem(details, g, i, { ...patch, ...stamp("edited") })); setEditKey(null); toast.success("Saved as edited"); }} /> : (
        <>
          <div className="flex flex-wrap items-start gap-2">
            <div className="min-w-0 flex-1"><Summary g={g} x={x} /></div>
            <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold", STATUS[x.status].cls)}>{STATUS[x.status].l}{x.checkedBy && x.status !== "unchecked" ? ` · ${x.checkedBy.split(" ")[0]}` : ""}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className={cn("rounded-full px-2 py-0.5 font-medium", !src ? "bg-coral/15 text-coral-deep" : src.kind === "official" && isOfficialSource(src.url, officialUrl) ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground")}>{!src ? "No source" : src.kind === "official" && isOfficialSource(src.url, officialUrl) ? `Official site · ${hostOf(src.url)}` : `Other site · ${hostOf(src.url)}`}</span>
            {x.crossCheck && <span className={cn("rounded-full px-2 py-0.5 font-medium", CROSS[x.crossCheck]!.cls)}>{CROSS[x.crossCheck]!.l}</span>}
          </div>
          {src?.quote ? <blockquote className="border-l-2 border-primary/40 pl-2 text-sm italic text-muted-foreground">"{src.quote}"</blockquote> : <p className="text-sm text-coral-deep">No quoted words: check the source before confirming.</p>}
          {issues.map((is) => <p key={is.msg} className={cn("flex items-start gap-1.5 text-sm", is.level === "block" ? "font-medium text-coral-deep" : "text-gold-foreground")}>{is.level === "block" ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> : <CircleDashed className="mt-0.5 h-4 w-4 shrink-0" />}{is.msg}</p>)}
          <div className="flex flex-wrap gap-1.5">
            {removed ? <Button size="sm" variant="ghost" className="h-8 rounded-full" onClick={() => onChange(setItem(details, g, i, stamp("unchecked")))}><RotateCcw className="h-4 w-4" />Undo remove</Button> : <>
              <Button size="sm" variant={x.status === "confirmed" ? "secondary" : "outline"} className="h-8 rounded-full" disabled={blocked || x.status === "confirmed"} title={blocked ? "Fix or remove it first" : undefined} onClick={() => onChange(confirmAt(details, g, i))}><Check className="h-4 w-4" />{x.status === "confirmed" ? "Confirmed" : "Confirm"}</Button>
              <Button size="sm" variant="ghost" className="h-8 rounded-full" onClick={() => setEditKey(`${g}#${i}`)}><Pencil className="h-4 w-4" />Edit</Button>
              <Button size="sm" variant="ghost" className="h-8 rounded-full text-muted-foreground" onClick={() => onChange(removeAt(details, g, i))}><Trash2 className="h-4 w-4" />Remove</Button>
            </>}
          </div>
        </>
      )}
    </li>
  );
}

function Summary({ g, x }: { g: Group; x: AnyItem }) {
  if (g === "eligibilityRules") { const r = x as EligibilityRule; return <><p className="font-medium leading-snug">{r.text || "Untitled rule"}</p><p className="text-sm text-muted-foreground">{RULE_LABEL[r.kind]}: {r.value || "—"}</p></>; }
  if (g === "skillNeeds") { const s = x as SkillNeed; return <p className="font-medium">{s.skill || "Unnamed skill"} <span className="text-sm font-normal text-muted-foreground">· {s.level === "required" ? "Required" : "Nice to have"}{s.skill && !canonicalSkill(s.skill) ? " · not on the shared list" : ""}</span></p>; }
  if (g === "formQuestions") { const q = x as FormQuestion; return <><p className="font-medium leading-snug">{q.label || "Untitled question"}</p><p className="text-sm text-muted-foreground">{q.type}{q.limit ? ` · ${q.limit}` : ""} · {q.required ? "required" : "optional"} · answered from: {ANSWER_LABEL[q.answerFrom ?? "custom"]}</p></>; }
  const r = x as PrepRound;
  return <><p className="font-medium leading-snug">{r.order}. {r.name || "Untitled round"}</p><p className="text-sm text-muted-foreground">{r.format}</p>
    <p className="text-sm text-muted-foreground">{PREP_BASIS_LABEL[r.basis]} · topics: {r.topics.join(", ") || "none"} · {r.practice.filter(Boolean).length} practice questions</p></>;
}

function Editor({ g, x, officialUrl, onSave, onCancel }: { g: Group; x: AnyItem; officialUrl: string; onSave: (patch: Partial<AnyItem>) => void; onCancel: () => void }) {
  const [v, setV] = useState<AnyItem>(x);
  const [url, setUrl] = useState(x.source?.url ?? "");
  const [quote, setQuote] = useState(x.source?.quote ?? "");
  const library = skillsStore.use();
  const set = (patch: Partial<AnyItem>) => setV({ ...v, ...patch } as AnyItem);
  const save = () => {
    const source = url.trim() ? { url: url.trim(), quote: quote.trim(), kind: isOfficialSource(url.trim(), officialUrl) ? "official" as const : "other" as const, engine: "Added by a validator", foundAt: new Date().toISOString() } : undefined;
    onSave({ ...v, ...(g === "skillNeeds" ? { skill: canonicalSkill((v as SkillNeed).skill, library) ?? (v as SkillNeed).skill.trim() } : {}), source, crossCheck: undefined });
  };
  const F = ({ label, children, span }: { label: string; children: ReactNode; span?: boolean }) => <div className={cn("space-y-1", span && "sm:col-span-2")}><Label className="text-xs">{label}</Label>{children}</div>;
  const sel = (value: string, opts: [string, string][], on: (s: string) => void) => <select value={value} onChange={(e) => on(e.target.value)} className="h-9 w-full rounded-md border bg-card px-2 text-sm">{opts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>;
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {g === "eligibilityRules" && (() => { const r = v as EligibilityRule; return <>
          <F label="Rule type">{sel(r.kind, RULE_KINDS.map((k) => [k, RULE_LABEL[k]]), (k) => set({ kind: k as RuleKind }))}</F>
          <F label={`Value (${RULE_HINT[r.kind]})`}><Input className="h-9" value={r.value} onChange={(e) => set({ value: e.target.value })} /></F>
          <F label="How students read it" span><Input className="h-9" value={r.text} onChange={(e) => set({ text: e.target.value })} placeholder="e.g. CGPA 7.0 or above" /></F>
        </>; })()}
        {g === "skillNeeds" && (() => { const s = v as SkillNeed; return <>
          <F label="Skill"><Input className="h-9" list="skill-list" value={s.skill} onChange={(e) => set({ skill: e.target.value })} /><datalist id="skill-list">{library.map((e) => <option key={e.skill} value={e.skill} />)}</datalist></F>
          <F label="Level">{sel(s.level, [["required", "Required"], ["nice", "Nice to have"]], (l) => set({ level: l as SkillNeed["level"] }))}</F>
        </>; })()}
        {g === "formQuestions" && (() => { const q = v as FormQuestion; return <>
          <F label="Question, as the form asks it" span><Input className="h-9" value={q.label} onChange={(e) => set({ label: e.target.value })} /></F>
          <F label="Answer type">{sel(q.type, [["short", "Short text"], ["long", "Long text"], ["file", "File"], ["link", "Link"], ["choice", "Choice"]], (t) => set({ type: t as FormQuestion["type"] }))}</F>
          <F label="Limit (e.g. 150 words)"><Input className="h-9" value={q.limit ?? ""} onChange={(e) => set({ limit: e.target.value || undefined })} /></F>
          <F label="Answered from My Story">{sel(q.answerFrom ?? "custom", (Object.keys(ANSWER_LABEL) as AnswerFrom[]).map((k) => [k, ANSWER_LABEL[k]]), (a) => set({ answerFrom: a as AnswerFrom }))}</F>
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={q.required} onChange={(e) => set({ required: e.target.checked })} />Required</label>
        </>; })()}
        {g === "prepRounds" && (() => { const r = v as PrepRound; return <>
          <F label="Round name"><Input className="h-9" value={r.name} onChange={(e) => set({ name: e.target.value })} /></F>
          <F label="Order"><Input className="h-9" type="number" min={1} value={r.order} onChange={(e) => set({ order: Number(e.target.value) || 1 })} /></F>
          <F label="Format and duration" span><Input className="h-9" value={r.format} onChange={(e) => set({ format: e.target.value })} /></F>
          <F label="Topics (comma separated)" span><Input className="h-9" value={r.topics.join(", ")} onChange={(e) => set({ topics: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })} /></F>
          <F label="Practice questions, one per line (write your own)" span><Textarea rows={3} value={r.practice.join("\n")} onChange={(e) => set({ practice: e.target.value.split("\n") })} /></F>
          <F label="Tips for students" span><Input className="h-9" value={r.tips ?? ""} onChange={(e) => set({ tips: e.target.value || undefined })} /></F>
          <F label="Where it comes from">{sel(r.basis, (Object.keys(PREP_BASIS_LABEL) as PrepBasis[]).map((k) => [k, PREP_BASIS_LABEL[k]]), (b) => set({ basis: b as PrepBasis }))}</F>
        </>; })()}
        <F label="Source link"><Input className="h-9 font-mono text-xs" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" /></F>
        <F label="Quoted words from the source"><Input className="h-9" value={quote} onChange={(e) => setQuote(e.target.value)} /></F>
      </div>
      {url && <p className={cn("flex items-center gap-1.5 text-xs", isOfficialSource(url, officialUrl) ? "text-teal-deep" : "text-muted-foreground")}>{isOfficialSource(url, officialUrl) ? <CircleCheck className="h-3.5 w-3.5" /> : <CircleHelp className="h-3.5 w-3.5" />}{isOfficialSource(url, officialUrl) ? "This is the official site." : "Not the official site: fine for skills and reported rounds, not for eligibility rules."}</p>}
      <div className="flex gap-2"><Button size="sm" className="rounded-full" onClick={save}>Save</Button><Button size="sm" variant="ghost" onClick={onCancel}><X className="h-4 w-4" />Cancel</Button></div>
    </div>
  );
}

/** Compact read-only view for "Preview as student": only what students will see. */
export function DetailsPreview({ d }: { d?: ListingDetails | undefined }) {
  if (!d) return null;
  const live = <T extends Checked>(xs?: T[]) => (xs ?? []).filter((x) => x.status === "confirmed" || x.status === "edited");
  const rules = live(d.eligibilityRules), skills = live(d.skillNeeds), qs = live(d.formQuestions), rounds = live(d.prepRounds);
  const hidden = detailCounts(d).unchecked;
  return (
    <div className="space-y-2 text-sm">
      {rules.length > 0 && <div><p className="font-semibold">Can I apply?</p><ul className="list-disc pl-5">{rules.map((r) => <li key={r.id}>{r.text}</li>)}</ul></div>}
      {skills.length > 0 && <p><span className="font-semibold">Skills: </span>{skills.map((s) => s.skill).join(", ")}</p>}
      {qs.length > 0 && <div><p className="font-semibold">Application kit</p><ul className="list-disc pl-5">{qs.map((q) => <li key={q.id}>{q.label}</li>)}</ul></div>}
      {rounds.length > 0 && <div><p className="font-semibold">Prepare</p><ol className="list-decimal pl-5">{[...rounds].sort((a, b) => a.order - b.order).map((r) => <li key={r.id}>{r.name}</li>)}</ol></div>}
      {hidden > 0 && <p className="text-muted-foreground">{hidden} details are not checked yet, so students won't see them.</p>}
    </div>
  );
}
