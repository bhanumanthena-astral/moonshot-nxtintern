import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BookOpen, Check, CheckCircle2, ChevronDown, CircleHelp, Copy, ExternalLink, FileText, Flag, Pencil, Plus, RotateCcw, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { type Opportunity, deadlineLabel, similarOpportunities } from "@/lib/data";
import { PREP_BASIS_LABEL, allDetailItems, hostOf, type ListingDetails, type PrepRound } from "@/lib/details";
import { eligibilityCheck, skillsMatch, studentFacts, type RuleRow } from "@/lib/eligibility";
import { applicationKit, wordCount, type KitItem } from "@/lib/kit";
import { resourceFor } from "@/lib/skills";
import { agentProfile, demoStory } from "@/lib/story";
import { actions, useStore } from "@/lib/store";
import { audit, skillsStore } from "@/lib/demo-stores";

const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }) : "");

/** Reads the student's facts once for all three sections. */
export function useStudentFacts() {
  const st = useStore();
  const s = st.student;
  if (!s) return null;
  const story = st.story ?? demoStory(s);
  return { student: s, story, facts: studentFacts(s, story), profile: agentProfile(s, story), kitDrafts: st.kitDrafts ?? {}, prepDone: st.prepDone ?? {} };
}

/** A titled section with an optional one-line status under the title. */
export function FoldSection({ id, title, line, children }: { id: string; title: string; line?: string | undefined; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-32">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      {line && <p className="text-sm font-medium text-muted-foreground">{line}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** "From cdot.in, checked by our internship experts team on 8 Dec." plus Report a problem. */
export function SourceLine({ d, o }: { d: ListingDetails; o: Opportunity }) {
  const hosts = [...new Set(allDetailItems(d).map((x) => x.item.source).filter((x) => !!x).sort((a, b) => (a!.kind === "official" ? -1 : 0) - (b!.kind === "official" ? -1 : 0)).map((x) => hostOf(x!.url)))].slice(0, 3);
  const [open, setOpen] = useState(false);
  const report = (why: string) => { audit("Student", "Student", `Reported a problem (${why})`, `${o.title} · ${o.company}`); toast.success("Thanks. Our internship experts will check it."); setOpen(false); };
  return (
    <div className="mt-4 space-y-2 border-t pt-3 text-sm text-muted-foreground">
      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1"><ShieldCheck className="h-4 w-4 text-primary" />
        {hosts.length ? <>From {hosts.join(", ")}</> : <>Written by our team</>}{d.checkedAt ? `, checked by our internship experts team on ${day(d.checkedAt)}.` : "."}
        <button onClick={() => setOpen(!open)} className="ml-1 inline-flex items-center gap-1 font-medium text-teal-deep hover:underline"><Flag className="h-3.5 w-3.5" />Report a problem</button>
      </p>
      {open && <div className="flex flex-wrap gap-2">{["Something here is wrong", "The link doesn't work", "It closed early"].map((w) => <Button key={w} size="sm" variant="outline" className="rounded-full" onClick={() => report(w)}>{w}</Button>)}</div>}
    </div>
  );
}

const MARK: Record<RuleRow["result"], { icon: typeof Check; cls: string; label: string }> = {
  meets: { icon: CheckCircle2, cls: "text-teal-deep", label: "Meets" },
  "not-met": { icon: X, cls: "text-coral-deep", label: "Doesn't meet" },
  add: { icon: Plus, cls: "text-gold-foreground", label: "Add to check" },
  self: { icon: CircleHelp, cls: "text-muted-foreground", label: "Check yourself" },
};

export function CanIApply({ o, all }: { o: Opportunity; all: Opportunity[] }) {
  const me = useStudentFacts();
  const library = skillsStore.use();
  if (!me) return null;
  const check = eligibilityCheck(o, me.facts);
  const skills = skillsMatch(o.details?.skillNeeds, me.facts, library);
  const alternatives = check.notMet ? similarOpportunities(o, 8, all).filter((x) => eligibilityCheck(x, me.facts).notMet === 0).slice(0, 2) : [];
  const line = `${check.summary}${skills.requiredTotal ? ` · ${skills.requiredHave}/${skills.requiredTotal} skills` : ""}`;
  return (
    <FoldSection id="eligibility" title="Can I apply?" line={line}>
      <div className={cn("mb-3 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold", check.tone === "good" ? "bg-accent text-accent-foreground" : check.tone === "bad" ? "bg-coral/10 text-coral-deep" : "bg-secondary text-foreground")}>
        {check.tone === "good" ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : check.tone === "bad" ? <X className="h-5 w-5 shrink-0" /> : <CircleHelp className="h-5 w-5 shrink-0" />}{check.summary}
      </div>
      {check.rows.length > 0 && (
        <ul className="divide-y rounded-xl border">
          {check.rows.map((r) => { const m = MARK[r.result]; return (
            <li key={r.id} className="flex items-start gap-3 px-4 py-3">
              <m.icon className={cn("mt-0.5 h-5 w-5 shrink-0", m.cls)} aria-label={m.label} />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] leading-snug">{r.text}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{m.label}{r.mine ? ` · ${r.mine}` : ""}
                  {r.fix && <> · <Link to="/profile" hash={r.fix} className="font-medium text-teal-deep hover:underline">{r.fixText ?? "Add in My Story"}</Link></>}
                  {r.result === "self" && r.rule?.source?.quote && <span className="block italic">"{r.rule.source.quote}"</span>}
                </p>
              </div>
            </li>
          ); })}
        </ul>
      )}
      {o.eligibility && <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{o.eligibility}</p>}

      {skills.rows.length > 0 && (
        <div className="mt-5">
          <h3 className="text-base font-semibold">Skills {skills.requiredTotal > 0 && <span className="font-normal text-muted-foreground">· you have {skills.requiredHave} of {skills.requiredTotal} required</span>}</h3>
          <ul className="mt-2 space-y-2">
            {skills.rows.map((s) => (
              <li key={s.skill} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-3 py-2", s.level === "nice" && "border-dashed")}>
                {s.have ? <CheckCircle2 className="h-4 w-4 text-teal-deep" /> : <Plus className="h-4 w-4 text-gold-foreground" />}
                <span className={cn("font-medium", s.level === "nice" && "text-muted-foreground")}>{s.skill}</span>
                <span className="text-xs text-muted-foreground">{s.level === "required" ? "Required" : "Nice to have"}{s.have ? " · in your My Story" : ""}</span>
                {!s.have && s.resource && <a href={s.resource.url} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-teal-deep hover:underline"><BookOpen className="h-4 w-4" />Free: {s.resource.title}<ExternalLink className="h-3.5 w-3.5" /></a>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {o.details && o.details.eligibilityRules && !o.details.skillNeeds?.length && <p className="mt-3 text-sm text-muted-foreground">The employer names no specific skills for this one.</p>}

      {alternatives.length > 0 && (
        <div className="mt-5 rounded-xl bg-secondary/60 p-4">
          <p className="text-sm font-semibold">You do qualify for these</p>
          <ul className="mt-2 space-y-1.5">{alternatives.map((x) => <li key={x.id}><Link to="/opportunities/$id" params={{ id: x.id }} className="text-sm font-medium text-teal-deep hover:underline">{x.title} · {x.company}</Link><span className="text-sm text-muted-foreground"> · {deadlineLabel(x).text}</span></li>)}</ul>
        </div>
      )}
      {(o.teamSize || o.duration) && <div className="mt-3 flex flex-wrap gap-2 text-sm">{o.teamSize && <span className="rounded-full border px-3 py-1">Team: {o.teamSize}</span>}{o.duration && <span className="rounded-full border px-3 py-1">Duration: {o.duration}</span>}</div>}
      <p className="mt-3 text-xs text-muted-foreground">This checks your My Story against the rules our team confirmed. The employer makes the final decision.</p>
      {o.details && <SourceLine d={o.details} o={o} />}
    </FoldSection>
  );
}

const KIND_LABEL: Record<KitItem["q"]["type"], string> = { short: "Short answer", long: "Long answer", file: "File", link: "Link", choice: "Choice" };

export function ApplicationKit({ o }: { o: Opportunity }) {
  const me = useStudentFacts();
  if (!me || !o.details?.formQuestions?.length) return null;
  const kit = applicationKit(o, me.profile);
  const mine = me.kitDrafts[o.id] ?? {};
  const ready = kit.items.filter((i) => mine[i.q.id] || i.draft || i.doc).length;
  return (
    <FoldSection id="kit" title="Application kit" line={`${ready} of ${kit.total} ready`}>
      <p className="mb-3 rounded-xl bg-secondary/70 px-4 py-3 text-sm">Drafts from your My Story. Check and edit before you paste; nothing is sent for you. <span className="font-semibold">{ready} of {kit.total} answers ready.</span></p>
      <ol className="space-y-3">{kit.items.map((it, i) => <KitCard key={it.q.id} n={i + 1} it={it} oppId={o.id} saved={mine[it.q.id]} />)}</ol>
    </FoldSection>
  );
}

function KitCard({ n, it, oppId, saved }: { n: number; it: KitItem; oppId: string; saved?: string | undefined }) {
  const [edit, setEdit] = useState(false);
  const text = saved ?? it.draft ?? "";
  const [v, setV] = useState(text);
  const words = wordCount(edit ? v : text);
  const over = it.limitWords !== undefined && words > it.limitWords;
  const copy = async () => { try { await navigator.clipboard.writeText(text); toast.success("Copied"); } catch { toast("Couldn't copy. Select the text instead."); } };
  return (
    <li className="rounded-xl border p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-accent-foreground">{n}</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug">{it.q.label}</p>
          <p className="text-xs text-muted-foreground">{KIND_LABEL[it.q.type]}{it.q.limit ? ` · ${it.q.limit}` : ""}{it.q.required ? " · Required" : " · Optional"}</p>
        </div>
      </div>
      <div className="mt-3 pl-10">
        {it.doc ? <p className="flex items-center gap-2 text-sm"><FileText className="h-4 w-4 text-teal-deep" /><span className="font-medium">{it.doc}</span><span className="text-muted-foreground">from My Story</span></p>
          : edit ? (
            <div className="space-y-2">
              <Textarea value={v} rows={Math.min(10, Math.max(3, Math.ceil(v.length / 70)))} onChange={(e) => setV(e.target.value)} className="text-[15px]" aria-label={`Your answer: ${it.q.label}`} />
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" className="rounded-full" onClick={() => { actions.setKitDraft(oppId, it.q.id, v); setEdit(false); toast.success("Saved"); }}>Save</Button>
                <Button size="sm" variant="ghost" onClick={() => { setV(text); setEdit(false); }}>Cancel</Button>
                {it.limitWords !== undefined && <span className={cn("ml-auto text-xs tabular", over ? "font-semibold text-coral-deep" : "text-muted-foreground")}>{wordCount(v)} / {it.limitWords} words</span>}
              </div>
            </div>
          ) : text ? (
            <>
              <p className="whitespace-pre-wrap rounded-lg bg-secondary/50 px-3 py-2 text-[15px] leading-relaxed">{text}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" className="rounded-full" onClick={copy}><Copy className="h-4 w-4" />Copy</Button>
                <Button size="sm" variant="ghost" className="rounded-full" onClick={() => { setV(text); setEdit(true); }}><Pencil className="h-4 w-4" />Edit</Button>
                {saved !== undefined && it.draft && <Button size="sm" variant="ghost" className="rounded-full text-muted-foreground" onClick={() => { actions.setKitDraft(oppId, it.q.id, null); setV(it.draft ?? ""); toast("Back to the draft from My Story"); }}><RotateCcw className="h-4 w-4" />Use the draft</Button>}
                <span className={cn("ml-auto text-xs", over ? "font-semibold text-coral-deep" : "text-muted-foreground")}>{saved !== undefined ? "Your version" : "Draft from My Story"}{it.limitWords !== undefined ? ` · ${words} / ${it.limitWords} words` : ""}{it.shortened && saved === undefined ? " · shortened to fit" : ""}</span>
              </div>
            </>
          ) : it.missing ? (
            <p className="text-sm"><Link to="/profile" hash={it.missing.section} className="font-medium text-teal-deep hover:underline">{it.missing.text}</Link><span className="text-muted-foreground"> to fill this in.</span></p>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">Nothing in My Story answers this one, so write it yourself.
              <Button size="sm" variant="ghost" className="rounded-full" onClick={() => { setV(""); setEdit(true); }}><Pencil className="h-4 w-4" />Write it here</Button></div>
          )}
      </div>
    </li>
  );
}

export function PrepareRounds({ o }: { o: Opportunity }) {
  const me = useStudentFacts();
  const library = skillsStore.use();
  const rounds = o.details?.prepRounds ?? [];
  if (!me || !rounds.length) return null;
  const done = me.prepDone[o.id] ?? [];
  return (
    <FoldSection id="rounds" title="Interview rounds" line={`${rounds.length} ${rounds.length === 1 ? "round" : "rounds"} · ${done.filter((d) => rounds.some((r) => r.id === d)).length} prepared`}>
      <ol className="space-y-3">{rounds.map((r, i) => <RoundCard key={r.id} r={r} n={i + 1} prepared={done.includes(r.id)} oppId={o.id} resource={(t) => resourceFor(t, library)} />)}</ol>
    </FoldSection>
  );
}

function RoundCard({ r, n, prepared, oppId, resource }: { r: PrepRound; n: number; prepared: boolean; oppId: string; resource: (t: string) => ReturnType<typeof resourceFor> }) {
  const [show, setShow] = useState(false);
  return (
    <li className={cn("rounded-xl border p-4", prepared && "border-teal-deep/40 bg-accent/30")}>
      <div className="flex items-start gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-accent-foreground">{n}</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug">{r.name}</p>
          <p className="text-sm text-muted-foreground">{r.format}</p>
          <span className={cn("mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium", r.basis === "official" ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground")}>{PREP_BASIS_LABEL[r.basis]}</span>
        </div>
      </div>
      <div className="mt-3 space-y-3 pl-10">
        {r.topics.length > 0 && <div className="flex flex-wrap gap-1.5">{r.topics.map((t) => { const res = resource(t); return res
          ? <a key={t} href={res.url} target="_blank" rel="noopener noreferrer" title={`Free: ${res.title}`} className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-sm hover:border-teal-deep">{t}<BookOpen className="h-3.5 w-3.5 text-teal-deep" /></a>
          : <span key={t} className="rounded-full border px-2.5 py-1 text-sm">{t}</span>; })}</div>}
        {r.practice.length > 0 && (
          <div>
            <button onClick={() => setShow(!show)} className="inline-flex items-center gap-1 text-sm font-semibold text-teal-deep">{show ? "Hide" : "Show"} {r.practice.length} practice {r.practice.length === 1 ? "question" : "questions"}<ChevronDown className={cn("h-4 w-4 transition", show && "rotate-180")} /></button>
            {show && <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[15px]">{r.practice.map((p) => <li key={p}>{p}</li>)}</ol>}
            {show && <p className="mt-1 text-xs text-muted-foreground">Written by our team for practice; not taken from past papers.</p>}
          </div>
        )}
        {r.tips && <p className="text-sm text-muted-foreground">{r.tips}</p>}
        <Button size="sm" variant={prepared ? "secondary" : "outline"} className="rounded-full" onClick={() => actions.togglePrep(oppId, r.id)}>{prepared ? <><Check className="h-4 w-4" />Prepared</> : "Mark as prepared"}</Button>
      </div>
    </li>
  );
}
