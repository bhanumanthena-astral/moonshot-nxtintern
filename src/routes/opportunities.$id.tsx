import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute, notFound, useNavigate, useRouter } from "@tanstack/react-router";
import {
  ArrowLeft, ArrowRight, Award, BookOpenCheck, Calendar, Check, CheckCircle2, CircleAlert, ClipboardCheck, Clock, ExternalLink, FileText, GraduationCap, Hourglass, MapPin,
  NotebookPen, PartyPopper, Send, Share2, ShieldCheck, Trophy, Users, Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { RequireStudent } from "@/components/RequireStudent";
import { OrgAvatar, SaveButton, applyAndLog } from "@/components/OpportunityCard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { type Opportunity, deadlineLabel, destination, eligibilityLabel, getOpportunity, isNew, isPrize, moreFromOrg, similarOpportunities, siteName, splitSteps } from "@/lib/data";
import { actions, useStore } from "@/lib/store";
import { pageHead } from "@/lib/head";
import { useAllOpportunities } from "@/lib/live-opps";
import { STATUS_OPTIONS, statusLabel, statusStep, statusTone } from "@/lib/status";
import type { AppStatus } from "@/lib/store";
import { ApplicationKit, CanIApply, PrepareRounds, useStudentFacts } from "@/components/OpportunityDetails";
import { eligibilityCheck } from "@/lib/eligibility";
import { applicationKit } from "@/lib/kit";
import { ReopenBanner, RemindRow, SeniorsSection } from "@/components/Seniors";
import { seniorsFor } from "@/lib/seniors";
import { PrepMaterials, usePrepMaterials } from "@/components/materials/PrepMaterials";
import { MaterialViewer } from "@/components/materials/MaterialViewer";
import type { Material, MaterialMatch } from "@/lib/materials";

const TABS = ["overview", "apply", "prepare", "seniors"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/opportunities/$id")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => (TABS.includes(s["tab"] as Tab) ? { tab: s["tab"] as Tab } : {}),
  loader: ({ params }) => { const o = getOpportunity(params.id); if (!o && !/^[mv]-/.test(params.id)) throw notFound(); return o ?? null; },
  head: ({ loaderData }) => loaderData ? pageHead(`${loaderData.title} at ${loaderData.company}`, loaderData.description) : { meta: [{ title: "Unavailable · NextIntern" }, { name: "robots", content: "noindex" }] },
  component: () => <RequireStudent><DetailGate /></RequireStudent>,
});

const fmt = (iso?: string) => iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) + " IST" : "—";
const fmtDay = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
const ago = (iso?: string) => { if (!iso) return ""; const d = Math.floor((Date.now() - +new Date(iso)) / 864e5); return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`; };

function DetailGate() {
  const seed = Route.useLoaderData(); const { id } = Route.useParams();
  const all = useAllOpportunities();
  const o = all.find((x) => x.id === id) ?? seed;
  if (!o) return <div className="mx-auto max-w-xl px-4 py-16 text-center"><h1 className="font-display text-2xl font-bold">This opportunity is no longer listed</h1><Link to="/explore" className="mt-4 inline-block font-semibold text-teal-deep">Explore open ones</Link></div>;
  return <Detail key={o.id} o={o} all={all} />;
}

function Detail({ o, all }: { o: Opportunity; all: Opportunity[] }) {
  const router = useRouter();
  const navigate = useNavigate({ from: Route.fullPath });
  const search = Route.useSearch();
  const { followed, student, appStatus, statusAt, clicks, matProgress, prepDone } = useStore();
  const me = useStudentFacts();
  const matches = usePrepMaterials(o);
  const [viewing, setViewing] = useState<Material | null>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  const isFollowing = followed.includes(o.company);
  const d = deadlineLabel(o);
  const closed = d.urgency === "closed";
  const soon = o.status === "Opening soon";
  const status = appStatus[o.id];
  const visited = clicks.some((c) => c.opportunityId === o.id);
  const check = me ? eligibilityCheck(o, me.facts) : null;
  const similar = similarOpportunities(o, 3, all);
  const more = moreFromOrg(o, all).slice(0, 3);
  const rounds = o.details?.prepRounds ?? [];
  const seniors = student ? seniorsFor(o, student.college) : [];
  const prepTotal = matches.length + rounds.length;
  const prepDoneCount = matches.filter((x) => matProgress?.[x.m.id]?.done).length + (prepDone?.[o.id] ?? []).filter((r) => rounds.some((x) => x.id === r)).length;
  const kit = me && o.details?.formQuestions?.length ? applicationKit(o, me.profile) : null;
  const kitReady = kit ? kit.items.filter((i) => me!.kitDrafts[o.id]?.[i.q.id] || i.draft || i.doc).length : 0;

  const stage = statusStep(status);
  const defaultTab: Tab = (status === "applied" || status === "shortlisted" || status === "interview") && prepTotal > 0 ? "prepare" : "overview";
  const tab: Tab = search.tab && (search.tab !== "seniors" || seniors.length) ? search.tab : defaultTab;
  const go = (t: Tab, scroll = true) => {
    void navigate({ search: (s) => ({ ...s, tab: t }), replace: true, resetScroll: false });
    if (scroll && tabsRef.current) { const top = tabsRef.current.getBoundingClientRect().top + window.scrollY - 72; if (window.scrollY > top || scroll) window.scrollTo({ top, behavior: "smooth" }); }
  };
  const share = async () => { try { await navigator.clipboard.writeText(window.location.href); toast.success("Link copied"); } catch { toast("Couldn't copy the link"); } };

  const facts = [
    { icon: Calendar, k: closed ? "Closed" : soon ? "Opens" : "Apply by", v: o.deadline ? fmtDay(o.deadline) : soon ? fmtDay(o.opensAt ?? o.postedAt) : "Always open", sub: o.deadline && !closed ? d.text : undefined, hot: d.urgency === "now" },
    { icon: isPrize(o) ? Trophy : Wallet, k: isPrize(o) ? "Prize" : "Stipend", v: o.stipend ?? "Not stated" },
    { icon: MapPin, k: "Where", v: o.mode === "Remote" ? "Remote" : o.location, sub: o.mode === "Remote" ? undefined : o.mode },
    ...(o.duration ? [{ icon: Hourglass, k: "Duration", v: o.duration }] : []),
    { icon: Users, k: "Who can apply", v: eligibilityLabel(o), sub: check && check.rows.length ? check.summary : undefined, tone: check?.tone },
  ];

  const tabs: { id: Tab; label: string; badge?: string | undefined; show: boolean }[] = [
    { id: "overview", label: "Overview", show: true },
    { id: "apply", label: "Apply", badge: check && check.notMet ? `${check.notMet} to fix` : undefined, show: true },
    { id: "prepare", label: "Prepare", badge: prepTotal ? `${prepTotal}` : undefined, show: true },
    { id: "seniors", label: "Seniors", badge: seniors.length ? `${seniors.length}` : undefined, show: seniors.length > 0 },
  ];

  return (
    <div className="mx-auto max-w-6xl overflow-x-clip px-4 pb-64 pt-4 sm:px-6 sm:pt-6 lg:pb-16">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={() => router.history.back()} className="-ml-2 flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium hover:bg-secondary"><ArrowLeft className="h-5 w-5" />Back</button>
        <div className="flex items-center gap-1">
          <button onClick={share} aria-label="Share" className="grid h-11 w-11 place-items-center rounded-full hover:bg-secondary"><Share2 className="h-5 w-5" /></button>
          <SaveButton o={o} className="m-0" />
        </div>
      </div>

      {/* Hero */}
      <header className="overflow-hidden rounded-3xl border bg-card shadow-soft">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:p-7">
          <OrgAvatar name={o.company} size="lg" />
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border px-2.5 py-0.5 text-sm font-medium text-muted-foreground">{o.category}</span>
              {isNew(o) && <span className="rounded-full bg-accent px-2.5 py-0.5 text-sm font-semibold text-accent-foreground">New</span>}
              {status && status !== "not-yet" && <span className={cn("rounded-full px-2.5 py-0.5 text-sm font-semibold", TONE[statusTone(status)])}>{statusLabel(status)}{statusAt?.[o.id] ? ` · ${ago(statusAt[o.id])}` : ""}</span>}
            </div>
            <h1 className="font-display text-[28px] font-bold leading-tight sm:text-[38px]">{o.title}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="font-semibold">{o.company}</span>
              {o.officialUrl && <a href={o.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-teal-deep hover:underline">{destination(o.officialUrl)}<ExternalLink className="h-3.5 w-3.5" /></a>}
              <Button size="sm" className="h-8 rounded-full" variant={isFollowing ? "secondary" : "outline"} onClick={() => actions.toggleFollow(o.company)}>{isFollowing ? <><Check className="h-4 w-4" />Following</> : "Follow"}</Button>
            </div>
          </div>
        </div>
        <dl className="grid grid-cols-2 border-t sm:grid-cols-3 lg:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]" style={{ "--n": facts.length } as React.CSSProperties}>
          {facts.map((f, k) => (
            <div key={f.k} className={cn("min-w-0 p-4 sm:px-5", k > 0 && "border-l", k >= 2 && "max-sm:border-t", k === 2 && "max-sm:border-l-0", k >= 3 && "sm:max-lg:border-t", k === 3 && "sm:max-lg:border-l-0")}>
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><f.icon className="h-4 w-4 text-primary" />{f.k}</dt>
              <dd className={cn("mt-1 line-clamp-2 font-semibold leading-snug", "hot" in f && f.hot && "text-coral-deep")} title={f.v}>{f.v}</dd>
              {f.sub && <dd className={cn("mt-0.5 line-clamp-2 text-sm leading-snug", "tone" in f && f.tone === "good" ? "text-teal-deep" : "tone" in f && f.tone === "bad" ? "text-coral-deep" : "text-muted-foreground")}>{f.sub}</dd>}
            </div>
          ))}
        </dl>
      </header>

      <NextStep o={o} status={status} statusAt={statusAt?.[o.id]} check={check} closed={closed} soon={soon} matches={matches} rounds={rounds.length} kit={kit ? { ready: kitReady, total: kit.total } : null} go={go} />

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <ReopenBanner o={o} />
          <div ref={tabsRef} role="tablist" aria-label="Sections" className="sticky top-16 z-20 flex max-w-full gap-1 overflow-x-auto rounded-full border bg-card/95 p-1 shadow-soft backdrop-blur">
            {tabs.filter((t) => t.show).map((t) => (
              <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`panel-${t.id}`} onClick={() => go(t.id, false)}
                className={cn("flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors", tab === t.id ? "bg-navy text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}>
                {t.label}{t.badge && <span className={cn("rounded-full px-1.5 text-xs tabular", tab === t.id ? "bg-primary-foreground/20" : t.id === "apply" && check?.notMet ? "bg-coral/15 text-coral-deep" : "bg-secondary")}>{t.badge}</span>}
              </button>
            ))}
          </div>

          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="space-y-6 rounded-2xl border bg-card p-5 shadow-soft sm:p-7">
            {tab === "overview" && <Overview o={o} matches={matches} rounds={rounds.length} go={go} />}
            {tab === "apply" && <>
              <CanIApply o={o} all={all} />
              <section id="apply" className="scroll-mt-32">
                <h2 className="mb-3 font-display text-xl font-bold">How to apply</h2>
                <ol className="space-y-3">{splitSteps(o.howToApply).map((s, i) => (
                  <li key={i} className="flex gap-3 text-base"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-accent-foreground">{i + 1}</span><span className="pt-0.5 leading-relaxed">{s}</span></li>
                ))}</ol>
              </section>
              <RemindRow o={o} />
              <Documents o={o} />
              <ApplicationKit o={o} />
            </>}
            {tab === "prepare" && <>
              {prepTotal === 0 && (
                <div className="rounded-2xl bg-secondary/60 p-5"><p className="font-display text-lg font-semibold">No prep material for this role yet</p><p className="mt-1 text-sm text-muted-foreground">Our team adds cheat sheets and round-by-round guides as listings come in. Your notes below still save.</p></div>
              )}
              <PrepMaterials matches={matches} open={setViewing} />
              <PrepareRounds o={o} />
              <Notes oppId={o.id} />
            </>}
            {tab === "seniors" && <SeniorsSection o={o} />}
            <p className="flex items-center gap-2 border-t pt-4 text-sm text-muted-foreground"><ShieldCheck className="h-4 w-4 text-primary" />Every opportunity is vetted by our team of internship experts.</p>
          </div>
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="hidden rounded-2xl border bg-card p-5 shadow-lift lg:block">
            <div className={cn("text-lg font-bold", d.urgency === "now" && "text-coral-deep")}>{d.text}</div>
            <div className="text-sm text-muted-foreground tabular">{o.deadline ? fmt(o.deadline) : soon ? `Opens ${fmt(o.opensAt)}` : "No deadline"}</div>
            <div className="mt-4"><ApplyAction o={o} closed={closed} soon={soon} /></div>
            <StatusLine o={o} status={status} visited={visited} />
          </div>

          {prepTotal > 0 && (
            <div className="rounded-2xl border bg-card p-5 shadow-soft">
              <div className="flex items-center justify-between gap-2"><h3 className="font-display text-lg font-semibold">Your prep</h3><span className="text-sm font-semibold tabular">{prepDoneCount} of {prepTotal}</span></div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-teal-deep transition-all" style={{ width: `${(prepDoneCount / prepTotal) * 100}%` }} /></div>
              <ul className="mt-3 space-y-2 text-sm">
                {matches.slice(0, 3).map(({ m }) => (
                  <li key={m.id}><button onClick={() => setViewing(m)} className="flex w-full items-center gap-2 text-left hover:text-teal-deep">
                    {matProgress?.[m.id]?.done ? <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-deep" /> : <BookOpenCheck className="h-4 w-4 shrink-0 text-muted-foreground" />}<span className="truncate">{m.title}</span></button></li>
                ))}
                {rounds.length > 0 && <li className="flex items-center gap-2 text-muted-foreground"><GraduationCap className="h-4 w-4 shrink-0" />{rounds.length} interview {rounds.length === 1 ? "round" : "rounds"} to revise</li>}
              </ul>
              {tab !== "prepare" && <Button variant="outline" className="mt-4 w-full rounded-full" onClick={() => go("prepare")}>Open prep<ArrowRight className="h-4 w-4" /></Button>}
            </div>
          )}

          <div className="rounded-2xl border bg-card p-5 shadow-soft">
            <div className="flex items-center gap-3"><OrgAvatar name={o.company} /><div><div className="font-semibold">{o.company}</div><div className="text-sm text-muted-foreground">{destination(o.applyUrl)}</div></div></div>
            {more.length > 0 ? <MiniList title={`More from ${o.company}`} items={more} /> : <p className="mt-3 text-sm text-muted-foreground">No other open roles from them right now. Follow to hear first.</p>}
          </div>
          {similar.length > 0 && <div id="similar" className="scroll-mt-24 rounded-2xl border bg-card p-5 shadow-soft"><MiniList title="Similar opportunities" items={similar} /></div>}
        </aside>
      </div>

      {/* Apply bar: phone and tablet */}
      <div className="fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 rounded-2xl border bg-card/95 p-3 shadow-overlay backdrop-blur lg:hidden">
        <div className="mx-auto max-w-3xl">{stage < 1 && status !== "rejected" && <ApplyAction o={o} closed={closed} soon={soon} />}<StatusLine o={o} status={status} visited={visited} compact /></div>
      </div>

      <MaterialViewer m={viewing} onClose={() => setViewing(null)} onSwitch={setViewing} context={{ title: o.title, company: o.company, oppId: o.id, others: matches }} />
    </div>
  );
}

/** One line on where the student stands with this listing, and the button for what comes next. */
function NextStep({ o, status, statusAt, check, closed, soon, matches, rounds, kit, go }: {
  o: Opportunity; status?: AppStatus | undefined; statusAt?: string | undefined; check: ReturnType<typeof eligibilityCheck> | null; closed: boolean; soon: boolean;
  matches: MaterialMatch[]; rounds: number; kit: { ready: number; total: number } | null; go: (t: Tab) => void;
}) {
  const { credits } = useStore();
  const prep = [matches.length ? `${matches.length} prep ${matches.length === 1 ? "material" : "materials"}` : "", rounds ? `${rounds} interview ${rounds === 1 ? "round" : "rounds"}` : ""].filter(Boolean).join(" and ");
  const prepBtn = prep ? { label: "Start preparing", run: () => go("prepare") } : null;
  let v: { tone: "teal" | "gold" | "coral" | "navy"; icon: typeof Send; title: string; body: string; cta?: { label: string; run: () => void } | null; link?: { to: "/internship" | "/applications"; label: string } } | null = null;
  if (status === "offer") {
    const inFile = credits?.internships.some((i) => i.fromOppId === o.id);
    v = { tone: "gold", icon: PartyPopper, title: `You have an offer from ${o.company}`, body: inFile ? "It's in My Internship. Log your hours and documents there once you start." : "Add it to My Internship to ask for a NOC and count it towards your internship credit.", link: { to: "/internship", label: inFile ? "Open My Internship" : "Add to My Internship" } };
  } else if (status === "interview") {
    v = { tone: "coral", icon: Award, title: `Get ready for your ${o.company} interview`, body: prep ? `Revise with ${prep}, then keep your notes for the call.` : "Write down what to revise and what to ask in your notes on the Prepare tab.", cta: { label: "Start preparing", run: () => go("prepare") } };
  } else if (status === "shortlisted") {
    v = { tone: "teal", icon: ClipboardCheck, title: `You're shortlisted at ${o.company}`, body: prep ? `The interview usually comes next. Start with ${prep}.` : "The interview usually comes next. Keep your notes on the Prepare tab.", cta: { label: "Start preparing", run: () => go("prepare") } };
  } else if (status === "applied") {
    v = { tone: "navy", icon: Clock, title: `Applied${statusAt ? ` ${ago(statusAt)}` : ""}. Prepare while you wait`, body: prep ? `Get a head start with ${prep}.` : "Track replies in My Apps and update the status when you hear back.", cta: prepBtn, ...(prep ? {} : { link: { to: "/applications" as const, label: "Open My Apps" } }) };
  } else if (status === "rejected") {
    v = { tone: "navy", icon: ArrowRight, title: "This one didn't work out", body: "Similar roles that are open now are listed alongside. Your Application kit answers carry over.", cta: { label: "See similar roles", run: () => document.getElementById("similar")?.scrollIntoView({ behavior: "smooth" }) } };
  } else if (!closed && !soon) {
    if (check && check.notMet) v = { tone: "coral", icon: CircleAlert, title: "You may not meet every rule for this one", body: `${check.summary}. See what's missing before you spend time on the form.`, cta: { label: "See what's missing", run: () => go("apply") } };
    else v = { tone: "teal", icon: Send, title: check && check.rows.length ? "You meet the rules. Apply when you're ready" : "Open to apply", body: kit ? `Your Application kit has ${kit.ready} of ${kit.total} answers ready from My Story.${prep ? ` ${prep[0]!.toUpperCase()}${prep.slice(1)} are waiting on the Prepare tab.` : ""}` : prep ? `${prep[0]!.toUpperCase()}${prep.slice(1)} can help you stand out.` : `It takes a few minutes on ${destination(o.applyUrl)}.`, cta: { label: kit ? "Get your answers ready" : "See how to apply", run: () => go("apply") } };
  }
  if (!v) return null;
  const tone = { teal: "border-teal-deep/20 bg-accent", gold: "border-gold/50 bg-gold/15", coral: "border-coral/30 bg-coral/10", navy: "border-navy/15 bg-navy/5" }[v.tone];
  const ic = { teal: "bg-teal-deep text-primary-foreground", gold: "bg-gold text-foreground", coral: "bg-coral text-coral-foreground", navy: "bg-navy text-primary-foreground" }[v.tone];
  return (
    <section aria-label="Your next step" className={cn("mt-4 flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:p-5", tone)}>
      <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full", ic)}><v.icon className="h-5 w-5" /></span>
      <div className="min-w-0 flex-1"><p className="font-display text-lg font-semibold leading-snug text-navy">{v.title}</p><p className="text-[15px] text-navy/75">{v.body}</p></div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {v.cta && <Button className="h-11 rounded-xl bg-navy px-5 hover:bg-navy/90" onClick={v.cta.run}>{v.cta.label}<ArrowRight className="h-4 w-4" /></Button>}
        {v.link && <Button className="h-11 rounded-xl bg-navy px-5 hover:bg-navy/90" asChild><Link to={v.link.to}>{v.link.label}<ArrowRight className="h-4 w-4" /></Link></Button>}
      </div>
    </section>
  );
}

function Overview({ o, matches, rounds, go }: { o: Opportunity; matches: MaterialMatch[]; rounds: number; go: (t: Tab) => void }) {
  const extras = [o.teamSize && { k: "Team", v: o.teamSize }, o.fee && { k: "Fee", v: o.fee }, o.eventDate && { k: "Event day", v: fmt(o.eventDate) }].filter(Boolean) as { k: string; v: string }[];
  return (
    <>
      <section id="about" className="scroll-mt-32">
        <h2 className="mb-3 font-display text-xl font-bold">About</h2>
        <p className="max-w-[68ch] text-base leading-relaxed">{o.description}</p>
        {extras.length > 0 && <dl className="mt-4 flex flex-wrap gap-2">{extras.map((x) => <div key={x.k} className="rounded-full border px-3 py-1 text-sm"><dt className="inline text-muted-foreground">{x.k}: </dt><dd className="inline font-medium">{x.v}</dd></div>)}</dl>}
      </section>
      <section className="scroll-mt-32">
        <h2 className="mb-2 font-display text-xl font-bold">Who can apply</h2>
        <p className="max-w-[68ch] text-[15px] leading-relaxed text-muted-foreground">{o.eligibility}</p>
        <button onClick={() => go("apply")} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-teal-deep hover:underline">Check it against your My Story<ArrowRight className="h-4 w-4" /></button>
      </section>
      {(matches.length > 0 || rounds > 0) && (
        <button onClick={() => go("prepare")} className="flex w-full items-center gap-4 rounded-2xl border bg-secondary/40 p-4 text-left transition-colors hover:border-teal-deep">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-navy text-primary-foreground"><BookOpenCheck className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1"><span className="block font-semibold">Prepare for this role inside NxtIntern</span>
            <span className="block text-sm text-muted-foreground">{[matches.length && `${matches.length} prep ${matches.length === 1 ? "material" : "materials"}`, rounds && `${rounds} interview ${rounds === 1 ? "round" : "rounds"}`].filter(Boolean).join(" · ")}</span></span>
          <ArrowRight className="h-5 w-5 text-muted-foreground" />
        </button>
      )}
      <section id="dates" className="scroll-mt-32"><h2 className="mb-3 font-display text-xl font-bold">Key dates</h2><Timeline o={o} /></section>
    </>
  );
}

/** What to keep ready, shown as file tiles. */
function Documents({ o }: { o: Opportunity }) {
  if (!o.documents?.length && !o.fee) return null;
  return (
    <section className="scroll-mt-32">
      <h2 className="mb-1 font-display text-xl font-bold">Keep these ready</h2>
      <p className="mb-3 text-sm text-muted-foreground">The form asks you to upload or show these{o.fee ? `. Fee: ${o.fee}` : ""}.</p>
      {o.documents?.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">{o.documents.map((doc) => (
          <li key={doc} className="flex items-center gap-3 rounded-xl border border-dashed p-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-secondary"><FileText className="h-5 w-5 text-navy" /></span>
            <span className="min-w-0 flex-1 text-[15px] font-medium leading-snug">{doc}</span>
          </li>
        ))}</ul>
      ) : null}
    </section>
  );
}

function Notes({ oppId }: { oppId: string }) {
  const { prepNotes } = useStore();
  const [v, setV] = useState(prepNotes?.[oppId] ?? "");
  useEffect(() => { setV(prepNotes?.[oppId] ?? ""); }, [oppId]); // eslint-disable-line react-hooks/exhaustive-deps
  const saved = (prepNotes?.[oppId] ?? "") === v;
  return (
    <section id="notes" className="scroll-mt-32">
      <h2 className="flex items-center gap-2 font-display text-xl font-bold"><NotebookPen className="h-5 w-5 text-primary" />Your notes</h2>
      <p className="mb-3 text-sm text-muted-foreground">Only you see these. They're also beside every material while you read.</p>
      <Textarea rows={5} value={v} onChange={(e) => { setV(e.target.value); actions.setPrepNote(oppId, e.target.value); }} placeholder="Points to revise and questions to ask the interviewer" className="text-[15px]" />
      <p className="mt-1 text-xs text-muted-foreground">{saved ? (v ? "Saved" : "") : "Saving"}</p>
    </section>
  );
}

function Timeline({ o }: { o: Opportunity }) {
  const now = Date.now();
  const pts = [
    { k: "Posted", at: o.postedAt },
    ...(o.opensAt ? [{ k: "Opens", at: o.opensAt }] : []),
    ...(o.deadline ? [{ k: "Closes", at: o.deadline }] : []),
    ...(o.eventDate ? [{ k: "Event day", at: o.eventDate }] : []),
  ];
  if (!o.deadline) pts.push({ k: "Always open", at: "" });
  return (
    <ol className="relative ml-3 space-y-4 border-l-2 border-border pl-6">
      {pts.map((p) => {
        const past = p.at && new Date(p.at).getTime() < now;
        return (
          <li key={p.k} className="relative">
            <span className={cn("absolute -left-[33px] top-1 h-4 w-4 rounded-full border-2 border-card", past ? "bg-primary" : "bg-border")} />
            <div className="text-base font-semibold">{p.k}</div>
            {p.at && <div className="text-sm text-muted-foreground tabular">{fmt(p.at)}{past ? " · done" : ""}</div>}
          </li>
        );
      })}
    </ol>
  );
}

function ApplyAction({ o, closed, soon }: { o: Opportunity; closed: boolean; soon: boolean }) {
  const d = deadlineLabel(o);
  if (closed || soon) return <div className="rounded-xl bg-secondary px-4 py-3 text-center text-sm font-medium text-muted-foreground">{closed ? d.text : `${d.text} · save it to get a reminder`}</div>;
  return (
    <>
      <a href={o.applyUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => applyAndLog(o, e)}
        className="flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-coral px-4 py-2 text-center text-base font-bold text-coral-foreground transition hover:bg-coral/90">
        <span className="min-w-0 break-words">Apply on {siteName(o.applyUrl)}</span> <ExternalLink className="h-4 w-4 shrink-0" />
      </a>
      <p className="mt-1.5 text-center text-sm text-muted-foreground">Opens {destination(o.applyUrl)} in a new tab</p>
    </>
  );
}

const TONE = { navy: "bg-primary text-primary-foreground", teal: "bg-accent text-accent-foreground", gold: "bg-gold/25 text-foreground ring-1 ring-gold", muted: "bg-secondary text-muted-foreground" } as const;
const RAIL = ["Applied", "Shortlist", "Interview", "Offer"];

function StatusLine({ o, status, visited, compact }: { o: Opportunity; status?: AppStatus | undefined; visited: boolean; compact?: boolean }) {
  const step = statusStep(status);
  const cur = status && status !== "not-yet" ? status : "none";
  const change = (v: string) => {
    actions.setStatus([o.id], v === "none" ? null : (v as AppStatus));
    toast.success(v === "none" ? "Status cleared" : `Marked as ${statusLabel(v as AppStatus).toLowerCase()}`);
  };
  return (
    <div className={cn("space-y-3 text-sm", compact ? "mt-2 border-t pt-2 first:mt-0 first:border-t-0 first:pt-0" : "mt-4 border-t pt-4")}>
      <label className="flex items-center justify-between gap-2">
        <span className="text-muted-foreground">Your status{cur === "none" && visited ? " · visited" : ""}</span>
        <select value={cur} onChange={(e) => change(e.target.value)} aria-label="Your application status"
          className="h-10 rounded-full border bg-card px-3 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
          {STATUS_OPTIONS.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}
        </select>
      </label>
      {!compact && step >= 0 && (
        <ol className="flex items-center" aria-label={`Stage: ${statusLabel(status)}`}>
          {RAIL.map((l, k) => (
            <li key={l} className="flex flex-1 flex-col items-center gap-1 last:flex-none">
              <div className="flex w-full items-center">
                <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", k <= step ? (k === 3 ? "bg-gold" : "bg-teal-deep") : "bg-border")} />
                {k < 3 && <span className={cn("h-0.5 flex-1", k < step ? "bg-teal-deep" : "bg-border")} />}
              </div>
            </li>
          ))}
        </ol>
      )}
      {!compact && step >= 0 && <div className="flex justify-between text-xs text-muted-foreground">{RAIL.map((l) => <span key={l}>{l}</span>)}</div>}
    </div>
  );
}
function MiniList({ title, items }: { title: string; items: Opportunity[] }) {
  return (
    <div className="mt-1">
      <h3 className="mb-2 mt-3 text-sm font-semibold text-muted-foreground">{title}</h3>
      <ul className="divide-y">
        {items.map((x) => (
          <li key={x.id}>
            <Link to="/opportunities/$id" params={{ id: x.id }} className="flex items-center gap-3 py-2.5 hover:opacity-80">
              <OrgAvatar name={x.company} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{x.title}</div>
                <div className="truncate text-sm text-muted-foreground">{x.company} · {deadlineLabel(x).text}{x.deadline ? ` · ${fmtDay(x.deadline)}` : ""}</div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

