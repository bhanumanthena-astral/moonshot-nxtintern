import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle, ArrowRight, BadgeCheck, BookOpen, Briefcase, CalendarClock, Check, Clock, Download, Eye, FileText, Hourglass, MessageCircle, Plus, Printer, Search, Send,
  ShieldCheck, UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { OrgAvatar } from "@/components/OpportunityCard";
import {
  DOC_LABEL, EMPTY_FILE, STAGE_LABEL, canSubmit, creditChecks, creditHours, creditStatus, daysLeft, durationWeeks, fitsCredit, fmtDay, journey, nextStep, pace, paceLine,
  ruleFor, ruleForDept, todos, weekToLog, type CreditFile, type CreditInternship, type CreditRule, type NextStep, type Todo,
} from "@/lib/credits";
import { creditLetterHtml, summaryHtml, type Who } from "@/lib/credit-docs";
import { EMPTY_FILTERS, isClosed, matches, stageLabel } from "@/lib/data";
import { creditRulesStore } from "@/lib/demo-stores";
import { useAllOpportunities } from "@/lib/live-opps";
import { actions, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { FocusCtx, HELP, InfoTip, useFocus, type Focus, type Section } from "./help";
import { AddInternship, InternshipCard, askMentor, firstName, getReport, mentorText, printPage, shortDay } from "./InternshipCard";
import { LogSheet } from "./weeks";

const EXTRA = "rounded-full hover:bg-card/70 hover:text-navy";
const programmeOf = (dept: string) => (dept === "BBA" || dept === "MBA" ? dept : `B.Tech ${dept}`);

export function MyInternship() {
  const { student, story, credits = EMPTY_FILE } = useStore();
  const rules = creditRulesStore.use();
  const [adding, setAdding] = useState(false);
  const [preview, setPreview] = useState(false);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [log, setLog] = useState<{ id: string; week?: string | undefined } | null>(null);
  if (!student) return null;
  const rule = ruleFor(rules, student.branch, student.year);
  const later = ruleForDept(rules, student.branch);
  const who: Who = { name: student.name, rollNo: story?.personal.rollNo ?? "", programme: programmeOf(student.branch), year: student.year, college: student.college };
  const status = rule ? creditStatus(credits, rule) : undefined;
  const locked = status === "submitted" || status === "approved";
  const logI = log ? credits.internships.find((i) => i.id === log.id) : undefined;
  const ctx = {
    focus,
    go: (id: string, sec: Section) => setFocus((f) => ({ id, sec, n: (f?.n ?? 0) + 1 })),
    openLog: (id: string, week?: string) => { const i = credits.internships.find((x) => x.id === id); setLog({ id, week: week ?? (i ? weekToLog(i) : undefined) }); },
  };

  if (preview && later) return <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:py-8"><PreviewBar off={() => setPreview(false)} /><PlanAhead rule={later} year={1} college={student.college} branch={student.branch} onAdd={() => toast("This is a preview of the first-year view")} /></div>;

  return (
    <FocusCtx.Provider value={ctx}>
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        {rule && status ? (
          <>
            <Header rule={rule} status={status} />
            <Journey f={credits} rule={rule} />
            {status === "approved" ? <Approved f={credits} rule={rule} who={who} /> : <NextStepCard f={credits} rule={rule} who={who} onAdd={() => setAdding(true)} />}
            {status !== "not-started" && <StillToDo f={credits} rule={rule} />}
            {status === "not-started" && <FindShelf rule={rule} year={student.year} branch={student.branch} title={`Long enough for your ${rule.hours} hours`} />}
          </>
        ) : later && student.year < later.year
          ? <PlanAhead rule={later} year={student.year} college={student.college} branch={student.branch} onAdd={() => setAdding(true)} />
          : <NoneDue />}

        <section aria-labelledby="interns-h" className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="interns-h" className="font-display text-xl font-semibold">Your internships</h2>
              <p className="text-sm text-muted-foreground">{!rule ? "Everything you add stays on your record." : rule.combine ? "Hours from more than one internship can add up." : "Add every internship, then choose the one that counts."}</p>
            </div>
            <Button variant="outline" className="rounded-full" onClick={() => setAdding(true)}><Plus className="h-4 w-4" />Add internship</Button>
          </div>
          {credits.internships.length === 0
            ? <button onClick={() => setAdding(true)} className="w-full rounded-2xl border border-dashed bg-card p-8 text-center transition-colors hover:border-teal-deep"><p className="font-display text-lg font-semibold">Add the internship you're doing</p><p className="mt-1 text-sm text-muted-foreground">Or an offer you've accepted. It takes a minute.</p></button>
            : <div className="space-y-4">{[...credits.internships].sort((a, b) => Number(b.forCredit) - Number(a.forCredit)).map((i) => <InternshipCard key={i.id} i={i} rule={rule ?? later} locked={locked && i.forCredit} approved={status === "approved"} who={who} />)}</div>}
        </section>

        {later && student.year >= later.year && (
          <p className="text-center text-sm text-muted-foreground">Demo: <button onClick={() => { setPreview(true); window.scrollTo({ top: 0 }); }} className="font-semibold text-teal-deep underline-offset-4 hover:underline">see what a first-year student sees here</button></p>
        )}
      </div>
      <AddInternship open={adding} onOpenChange={setAdding} canCredit={!!rule && !locked} />
      <LogSheet i={logI} week={log?.week} open={!!log} onOpenChange={(v) => !v && setLog(null)} />
    </FocusCtx.Provider>
  );
}

function Header({ rule, status }: { rule: CreditRule; status: string }) {
  const dl = daysLeft(rule.deadline);
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl font-bold">My internship</h1>
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-muted-foreground">{rule.label} · {rule.hours} hours · {rule.credits} credits<InfoTip label="credits">{HELP.credits(rule.credits)}</InfoTip></p>
      </div>
      {status !== "approved" && (
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold", dl <= 7 ? "bg-coral/15 text-coral-deep" : "bg-secondary text-foreground")}>
          <Clock className="h-4 w-4" />{dl < 0 ? "Deadline passed" : dl === 0 ? "Due today" : `${dl} days left`}<span className="font-normal text-muted-foreground">· {fmtDay(rule.deadline)}</span>
        </span>
      )}
    </header>
  );
}

function Journey({ f, rule }: { f: CreditFile; rule: CreditRule }) {
  const stages = journey(f, rule);
  const cur = stages.findIndex((s) => !s.done);
  return (
    <ol aria-label="Your progress" className="grid grid-cols-5 gap-1.5">
      {stages.map((s, k) => {
        const on = k === cur;
        return (
          <li key={s.key} className="space-y-1.5" aria-current={on ? "step" : undefined}>
            <div className={cn("h-1.5 rounded-full", s.done ? "bg-teal-deep" : on ? "bg-teal-deep/40" : "bg-secondary")} />
            <span className={cn("block truncate text-xs sm:text-sm", s.done ? "text-foreground" : on ? "font-semibold text-teal-deep" : "text-muted-foreground")}>
              {STAGE_LABEL[s.key]}<span className="sr-only">{s.done ? ", done" : on ? ", you're here" : ", to come"}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

interface StepView { tone: "act" | "wait" | "warn"; title: string; body?: ReactNode; cta?: { label: string; icon: typeof Send; run: () => void } | undefined; extra?: ReactNode }
function useStepView(step: NextStep, f: CreditFile, rule: CreditRule, who: Who, onAdd: () => void): StepView {
  const { go, openLog } = useFocus();
  const i = "id" in step ? f.internships.find((x) => x.id === step.id) : undefined;
  switch (step.kind) {
    case "add": return { tone: "act", title: "Add your internship", body: `Add the internship you're doing, or an offer you've accepted. Need one? The ones below are long enough for your ${rule.hours} hours.`, cta: { label: "Add internship", icon: Plus, run: onAdd } };
    case "noc": return step.waiting
      ? { tone: "wait", title: "Waiting for your NOC", body: `You asked on ${shortDay(i!.noc!.at)}. Your placement cell issues it here, and you'll get a WhatsApp message.` }
      : { tone: "act", title: `Ask your college for a NOC for ${i!.org}`, body: <>{i!.org} is outside the college, so your placement cell has to say it's fine before you start. <InfoTip label="a NOC">{HELP.noc}</InfoTip></>, cta: { label: "Request NOC", icon: Send, run: () => { actions.requestNoc(i!.id); toast.success("NOC requested from your placement cell"); } } };
    case "doc": return {
      tone: "act", title: step.doc === "offer" ? "Upload your offer letter" : step.doc === "certificate" ? "Upload your completion certificate" : "Upload your internship report",
      body: step.doc === "report" ? "A few pages on what you worked on and learned. Start from the template: it already has your details and weekly log." : step.doc === "certificate" ? "Ask the organisation for it in your last week. It must show your name, the dates, the hours and a signature." : "Shows your name, the organisation, your role and the start date. A saved email works too.",
      cta: { label: step.doc === "report" ? "Get the template" : "Upload", icon: step.doc === "report" ? Download : FileText, run: () => (step.doc === "report" ? getReport(who, i!) : go(i!.id, "docs")) },
      extra: step.doc === "report" ? <Button variant="ghost" className={EXTRA} onClick={() => go(i!.id, "docs")}>Upload report</Button> : undefined,
    };
    case "hours": {
      const p = pace(f, rule);
      const last = p && p.perWeek && step.left <= p.perWeek;
      return { tone: p && !p.onTrack ? "warn" : "act", title: step.left === rule.hours ? "Log your first week" : last ? `Log your last ${step.left} hours` : "Log this week's hours", body: p ? paceLine(p, rule) : undefined, cta: { label: "Log this week", icon: Plus, run: () => openLog(i!.id) } };
    }
    case "mentor": return step.waiting
      ? { tone: "wait", title: `Waiting for ${i!.mentor}`, body: `You asked on ${shortDay(step.asked!)}. If it's been a few days, a reminder on WhatsApp usually works.`, cta: { label: "Send a reminder", icon: Send, run: () => askMentor(i!) }, extra: <WaButton i={i!} who={who} /> }
      : { tone: "act", title: `Ask ${firstName(i!.mentor)} to confirm ${step.hours} hours`, body: <>They get an email with your weekly log and confirm it in a minute. <InfoTip label="mentor confirmation">{HELP.mentor}</InfoTip></>, cta: { label: "Ask by email", icon: UserCheck, run: () => askMentor(i!) }, extra: <WaButton i={i!} who={who} /> };
    case "submit": return { tone: "act", title: "Everything's in. Send it to your college", body: "Your placement cell checks your log, documents and your mentor's confirmation. Their decision shows here.", cta: { label: `Submit to ${who.college}`, icon: Send, run: () => { actions.submitCredits(); toast.success(`Sent to ${who.college}'s placement cell`); } }, extra: <Button variant="ghost" className={EXTRA} onClick={() => printPage(summaryHtml(who, f, rule))}><Eye className="h-4 w-4" />Preview what they see</Button> };
    case "submitted": return { tone: "wait", title: "Waiting for your college", body: `Sent on ${shortDay(step.at)}. ${who.college}'s placement cell checks it, and their decision shows here. You'll get a WhatsApp message too.`, extra: <Button variant="ghost" className={EXTRA} onClick={() => printPage(summaryHtml(who, f, rule))}><Printer className="h-4 w-4" />Print summary</Button> };
    case "changes": return { tone: "warn", title: "Your college asked for a change", body: <><span className="block rounded-xl bg-card/70 p-3 text-foreground"><b>{step.by}:</b> {step.note ?? "See your internship below."}</span><span className="mt-2 block">Fix it below, then send it again.</span></>, cta: canSubmit(f, rule) ? { label: "Submit again", icon: Send, run: () => { actions.submitCredits(); toast.success("Sent again"); } } : undefined };
    case "approved": return { tone: "act", title: "Credits approved" };
  }
}

function WaButton({ i, who }: { i: CreditInternship; who: Who }) {
  return <Button variant="ghost" className={EXTRA} asChild><a href={`https://wa.me/?text=${encodeURIComponent(mentorText(i, who))}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />Send on WhatsApp</a></Button>;
}

function NextStepCard({ f, rule, who, onAdd }: { f: CreditFile; rule: CreditRule; who: Who; onAdd: () => void }) {
  const step = nextStep(f, rule);
  const v = useStepView(step, f, rule, who, onAdd);
  const ref = useRef<HTMLElement>(null);
  const [out, setOut] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const ob = new IntersectionObserver(([e]) => setOut(!e!.isIntersecting && e!.boundingClientRect.top < 0));
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  const tone = { act: "border-teal-deep/20 bg-accent", wait: "border-gold/50 bg-gold/15", warn: "border-coral/30 bg-coral/10" }[v.tone];
  const label = { act: "Your next step", wait: "Nothing for you to do right now", warn: "Needs your attention" }[v.tone];
  return (
    <>
      <section ref={ref} aria-live="polite" className={cn("rounded-2xl border p-5 sm:p-6", tone)}>
        <p className={cn("flex items-center gap-1.5 text-sm font-semibold", v.tone === "act" ? "text-teal-deep" : v.tone === "wait" ? "text-gold-foreground" : "text-coral-deep")}>
          {v.tone === "wait" ? <Clock className="h-4 w-4" /> : v.tone === "warn" ? <AlertTriangle className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}{label}
        </p>
        <h2 className="mt-1.5 font-display text-2xl font-semibold leading-tight text-navy">{v.title}</h2>
        {v.body && <div className="mt-2 max-w-2xl text-[15px] leading-relaxed text-navy/80">{v.body}</div>}
        {(v.cta || v.extra) && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {v.cta && <Button className="h-11 rounded-xl bg-teal-deep px-5 text-base" onClick={v.cta.run}><v.cta.icon className="h-4 w-4" />{v.cta.label}</Button>}
            {v.extra}
          </div>
        )}
      </section>
      {out && v.cta && (
        <div className="fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 rounded-2xl border bg-card/95 p-2 pl-4 shadow-overlay backdrop-blur lg:hidden">
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{v.title}</span>
          <Button size="sm" className="h-10 shrink-0 rounded-xl bg-teal-deep" onClick={v.cta.run}><v.cta.icon className="h-4 w-4" />{v.cta.label}</Button>
        </div>
      )}
    </>
  );
}

const TODO_ICON = { noc: ShieldCheck, doc: FileText, hours: Hourglass, mentor: UserCheck } as const;
const same = (a: NextStep, b: Todo) => a.kind === b.kind && "id" in a && a.id === b.id && (a.kind !== "doc" || (b.kind === "doc" && a.doc === b.doc));

function StillToDo({ f, rule }: { f: CreditFile; rule: CreditRule }) {
  const { go, openLog } = useFocus();
  const [showDone, setShowDone] = useState(false);
  const step = nextStep(f, rule);
  const items = todos(f, rule).filter((t) => !same(step, t));
  const done = creditChecks(f, rule).filter((c) => c.done);
  const hoursLeft = rule.hours - creditHours(f, rule);
  if (!items.length && !done.length) return null;
  const row = (t: Todo) => {
    const i = f.internships.find((x) => x.id === t.id)!;
    const Icon = TODO_ICON[t.kind];
    const [label, action, sec]: [string, string, Section] =
      t.kind === "doc" ? [DOC_LABEL[t.doc], "Upload", "docs"]
      : t.kind === "hours" ? [`${t.left} more hours`, "Log", "hours"]
      : t.kind === "mentor" ? [`${firstName(i.mentor)} confirms your hours`, t.waiting ? "Waiting" : hoursLeft > 0 ? "After your hours" : "Ask", "mentor"]
      : [t.credit ? `NOC for ${i.org}` : `NOC for ${i.org} · starts ${shortDay(i.start)}`, t.waiting ? "Waiting" : "Request", "noc"];
    const muted = action === "Waiting" || action === "After your hours";
    return (
      <li key={`${t.kind}-${t.id}-${t.kind === "doc" ? t.doc : ""}`}>
        <button onClick={() => (t.kind === "hours" ? openLog(t.id) : go(t.id, sec))} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/60">
          <Icon className={cn("h-5 w-5 shrink-0", muted ? "text-muted-foreground" : "text-coral-deep")} />
          <span className="min-w-0 flex-1 text-sm">{label}{!t.credit && <span className="block text-xs text-muted-foreground">Not part of your credit, but needed before you start</span>}</span>
          <span className={cn("shrink-0 text-sm font-semibold", action === "Waiting" ? "text-gold-foreground" : muted ? "text-muted-foreground" : "text-teal-deep")}>{action}</span>
        </button>
      </li>
    );
  };
  return (
    <section aria-labelledby="todo-h" className="rounded-2xl border bg-card shadow-soft">
      <div className="flex items-center justify-between px-4 pt-4"><h2 id="todo-h" className="font-display text-lg font-semibold">{items.length ? "Still to do" : "All done"}</h2>{done.length > 0 && <button onClick={() => setShowDone(!showDone)} aria-expanded={showDone} className="text-sm font-semibold text-teal-deep">{showDone ? "Hide done" : `${done.length} done`}</button>}</div>
      <ul className="mt-2 divide-y">{items.map(row)}</ul>
      {showDone && <ul className="space-y-1.5 border-t px-4 py-3">{done.map((c) => <li key={c.k} className="flex items-center gap-2 text-sm text-muted-foreground"><Check className="h-4 w-4 text-teal-deep" />{c.label.replace(/^Upload /, "").replace(/^\w/, (x) => x.toUpperCase())}</li>)}</ul>}
      {!showDone && <div className="h-2" />}
    </section>
  );
}

function Approved({ f, rule, who }: { f: CreditFile; rule: CreditRule; who: Who }) {
  const r = f.review!;
  return (
    <section className="relative overflow-hidden rounded-2xl bg-teal-deep p-6 text-primary-foreground shadow-soft sm:p-8">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {[[4, 10, "bg-gold"], [30, 6, "bg-primary-foreground/60"], [58, 9, "bg-coral"], [93, 16, "bg-gold"], [96, 64, "bg-primary-foreground/50"], [80, 90, "bg-coral/80"], [52, 92, "bg-gold"], [90, 40, "bg-coral"]].map(([x, y, c], k) => (
          <span key={k} className={cn("absolute h-2 w-2 rounded-full motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-0 motion-safe:slide-in-from-bottom-6", String(c))} style={{ left: `${x}%`, top: `${y}%`, animationDuration: "900ms", animationDelay: `${k * 90}ms`, animationFillMode: "both" }} />
        ))}
      </div>
      <BadgeCheck className="relative h-12 w-12 motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-700" />
      <h2 className="relative mt-3 font-display text-3xl font-bold">{r.credits ?? rule.credits} credits approved</h2>
      <p className="relative mt-1 text-primary-foreground/85">Approved on {shortDay(r.at)} by {r.by}. {creditHours(f, rule)} hours, every document and your mentor's confirmation.</p>
      <div className="relative mt-5 flex flex-wrap gap-2">
        <Button className="rounded-xl bg-card text-teal-deep hover:bg-card/90" onClick={() => printPage(creditLetterHtml(who, f, rule))}><Download className="h-4 w-4" />Download credit letter</Button>
        <Button variant="ghost" className="rounded-xl text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" onClick={() => printPage(summaryHtml(who, f, rule))}><Printer className="h-4 w-4" />Print summary</Button>
        <Button variant="ghost" className="rounded-xl text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" asChild><Link to="/profile"><BookOpen className="h-4 w-4" />See it in My Story</Link></Button>
      </div>
    </section>
  );
}

function FindShelf({ rule, year, branch, title, any }: { rule: CreditRule; year: number; branch: string; title: string; any?: boolean }) {
  const all = useAllOpportunities();
  const list = useMemo(() => all.filter((o) => !isClosed(o) && o.category === "Internship" && matches(o, { ...EMPTY_FILTERS, year, branch }) && (any || fitsCredit(o, rule))).slice(0, 4), [all, year, branch, rule, any]);
  if (!list.length) return null;
  return (
    <section aria-labelledby="shelf-h" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="shelf-h" className="font-display text-xl font-semibold">{title}</h2>
        <Link to="/explore" search={any ? {} : { credit: true }} className="flex items-center gap-1 text-sm font-semibold text-teal-deep"><Search className="h-4 w-4" />See all on Explore</Link>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((o) => {
          const w = durationWeeks(o.duration);
          return (
            <li key={o.id}>
              <Link to="/opportunities/$id" params={{ id: o.id }} className="flex h-full items-start gap-3 rounded-xl border bg-card p-4 shadow-soft transition hover:shadow-lift">
                <OrgAvatar name={o.company} size="lg" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{o.title}</span>
                  <span className="block text-sm text-muted-foreground">{o.company} · {o.mode === "Remote" ? "Remote" : o.location}</span>
                  <span className="mt-2 flex flex-wrap gap-1.5 text-xs font-medium">
                    {o.duration && <span className="rounded-full bg-secondary px-2 py-0.5">{o.duration}</span>}
                    {!any && w !== null && <span className="rounded-full bg-accent px-2 py-0.5 text-teal-deep">Enough for {rule.hours} hours</span>}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** First and second years: what's coming, and a head start. */
function PlanAhead({ rule, year, college, branch, onAdd }: { rule: CreditRule; year: number; college: string; branch: string; onAdd: () => void }) {
  const need = [...rule.docs.map((d) => DOC_LABEL[d]), ...(rule.mentorConfirm ? ["Your mentor's confirmation"] : []), ...(rule.noc ? ["A NOC for outside internships"] : [])];
  return (
    <>
      <header>
        <h1 className="font-display text-3xl font-bold">My internship</h1>
        <p className="mt-1 text-muted-foreground">Your college's internship credit, and a head start on it.</p>
      </header>
      <section className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-teal-deep"><CalendarClock className="h-4 w-4" />Coming up in Year {rule.year}</p>
        <h2 className="mt-1.5 font-display text-2xl font-semibold leading-tight text-navy">After Semester {rule.afterSemester}, {college} asks for {rule.hours} hours of internship, for {rule.credits} credits</h2>
        <ol aria-label="Your years" className="mt-5 grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((y) => (
            <li key={y} className="space-y-1.5" aria-current={y === year ? "step" : undefined}>
              <div className={cn("h-1.5 rounded-full", y < year ? "bg-teal-deep" : y === year ? "bg-teal-deep/40" : y === rule.year ? "bg-coral" : "bg-secondary")} />
              <span className={cn("block text-xs sm:text-sm", y === year ? "font-semibold text-teal-deep" : y === rule.year ? "font-semibold text-coral-deep" : "text-muted-foreground")}>{stageLabel(y)}{y === year ? " · you" : y === rule.year ? " · credit" : ""}</span>
            </li>
          ))}
        </ol>
        <h3 className="mt-6 text-sm font-semibold">What you'll need then</h3>
        <ul className="mt-2 flex flex-wrap gap-2">{need.map((n) => <li key={n} className="rounded-full bg-secondary px-3 py-1 text-sm">{n}</li>)}</ul>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">Short internships and projects now make the one that counts easier to land. Add them here and they stay on your record and in My Story.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button className="h-11 rounded-xl bg-teal-deep px-5" asChild><Link to="/explore"><Briefcase className="h-4 w-4" />Find internships open to you</Link></Button>
          <Button variant="ghost" className="h-11 rounded-xl" onClick={onAdd}><Plus className="h-4 w-4" />Add one you've done</Button>
        </div>
      </section>
      <FindShelf rule={rule} year={year} branch={branch} title="Open to you now" any />
    </>
  );
}

function NoneDue() {
  return (
    <>
      <header><h1 className="font-display text-3xl font-bold">My internship</h1><p className="mt-1 text-muted-foreground">No internship credit is due for you this year. Keep a record of your internships here.</p></header>
    </>
  );
}

function PreviewBar({ off }: { off: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm text-primary-foreground">
      <span className="flex items-center gap-2"><Eye className="h-4 w-4" />Demo preview: what a first-year student sees</span>
      <button onClick={off} className="font-semibold underline-offset-4 hover:underline">Back to your view</button>
    </div>
  );
}
