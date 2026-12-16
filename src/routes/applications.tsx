import { createFileRoute, Link } from "@tanstack/react-router";
import { useAllOpportunities } from "@/lib/live-opps";
import { useRef, useState } from "react";
import { Bookmark, Check, ChevronDown, Clock, ExternalLink, MessageCircle, PartyPopper, Send, Target, Trophy, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { AppIcon, type IconName } from "@/components/AppIcon";
import { RequireStudent } from "@/components/RequireStudent";
import { DeadlineText, OrgAvatar, PrizeChip, SaveButton, applyAndLog } from "@/components/OpportunityCard";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { deadlineLabel, isClosed, isPrize, similarOpportunities, type Opportunity } from "@/lib/data";
import { applicationGroups, inStage, nextSteps, stageDetails, trackedItems, type ExactStage, type Nudge } from "@/lib/applications";
import { actions, useStore, type AppStatus } from "@/lib/store";
import { cn } from "@/lib/utils";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/applications")({
  head: () => pageHead("My applications", "Track what you saved, applied to and heard back from, with clear next steps."),
  component: () => <RequireStudent><Applications /></RequireStudent>,
});

const RAIL: { v: AppStatus | "saved"; l: string }[] = [
  { v: "saved", l: "Saved" }, { v: "applied", l: "Applied" }, { v: "shortlisted", l: "Shortlist" }, { v: "interview", l: "Interview" }, { v: "offer", l: "Offer" },
];
const STAGE_UI: Record<ExactStage, { l: string; icon: IconName }> = {
  saved: { l: "Saved", icon: "saved" }, applied: { l: "Applied", icon: "applied" }, shortlisted: { l: "Shortlist", icon: "shortlist" }, interview: { l: "Interview", icon: "interview" }, offer: { l: "Offer", icon: "offer" },
};
type Col = "todo" | "waiting" | "forward" | "offer";
const COLS: { k: Col; l: string; hint: string; bar: string; icon: IconName }[] = [
  { k: "todo", l: "To apply", hint: "Saved, closing soonest first", bar: "bg-col-week", icon: "saved" },
  { k: "waiting", l: "Applied, waiting", hint: "Tell us when you hear back", bar: "bg-col-next", icon: "applied" },
  { k: "forward", l: "Moving forward", hint: "Shortlists and interviews", bar: "bg-col-picks", icon: "forward" },
  { k: "offer", l: "Offers and wins", hint: "Well done", bar: "bg-col-offer", icon: "offer" },
];
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
const ago = (iso?: string) => { if (!iso) return null; const d = Math.floor((Date.now() - +new Date(iso)) / 86400000); return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`; };

function change(id: string, s: AppStatus | null, prev: AppStatus | undefined, msg: string) {
  actions.setStatus([id], s);
  toast(msg, { action: { label: "Undo", onClick: () => actions.setStatus([id], prev ?? null) } });
}

function Applications() {
  const { saved, appStatus, statusAt = {}, followed, nudgeSnooze = {}, prepDone = {} } = useStore();
  const [stage, setStage] = useState<ExactStage | null>(null);
  const [tab, setTab] = useState<Col>("todo");
  const [showPast, setShowPast] = useState(false);
  const listRef = useRef<HTMLElement>(null);
  const OPPORTUNITIES = useAllOpportunities();
  const items = trackedItems(OPPORTUNITIES, saved, appStatus);
  const g = applicationGroups(items, appStatus);
  const cols: Record<Col, Opportunity[]> = { todo: g.todo, waiting: g.waiting, forward: g.forward.filter((o) => appStatus[o.id] !== "offer"), offer: g.forward.filter((o) => appStatus[o.id] === "offer") };
  const stages = stageDetails(items, appStatus, statusAt);
  const pick = (k: ExactStage) => {
    const next = stage === k ? null : k;
    setStage(next);
    if (next) requestAnimationFrame(() => listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const stageList = stage ? inStage(items, appStatus, stage) : [];

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      <header>
        <h1 className="font-display text-2xl font-bold sm:text-[32px]">My applications</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">Where every application stands, and what to do next.</p>
      </header>

      <StageStrip stages={stages} active={stage} onPick={pick} />
      <div className="hidden sm:block"><StageTiles stages={stages} active={stage} onPick={pick} /></div>

      <ActionRadar items={items} appStatus={appStatus} statusAt={statusAt} snooze={nudgeSnooze} prepDone={prepDone} />

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">Tap the bookmark on any card to start tracking it here. <Link to="/explore" className="font-medium text-teal-deep">Explore opportunities</Link></div>
      ) : stage ? (
        <section ref={listRef} className="scroll-mt-24 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">{STAGE_UI[stage].l} <span className="tabular text-muted-foreground">· {stageList.length}</span></h2>
            <button onClick={() => setStage(null)} className="text-sm font-semibold text-teal-deep">Show all stages</button>
          </div>
          {stageList.length === 0 ? <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Nothing in this stage yet.</div> : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {stageList.map((o) => <TrackerCard key={o.id} o={o} status={appStatus[o.id]} since={statusAt[o.id]} />)}
            </div>
          )}
        </section>
      ) : (
        <section ref={listRef} className="scroll-mt-24 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Your board</h2>
          </div>
          <div role="tablist" className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:hidden">
            {COLS.map((c) => (
              <button key={c.k} role="tab" aria-selected={tab === c.k} onClick={() => setTab(c.k)}
                className={cn("h-10 shrink-0 rounded-full border px-4 text-sm font-semibold", tab === c.k ? "border-navy bg-navy text-primary-foreground" : "bg-card text-muted-foreground")}>
                {c.l} <span className="tabular">{cols[c.k].length}</span>
              </button>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-4">
            {COLS.map((c) => {
              const list = cols[c.k];
              return (
                <div key={c.k} className={cn("space-y-3 transition", tab !== c.k && "hidden lg:block")}>
                  <div className={cn("hidden items-center justify-between rounded-xl px-4 py-2.5 text-primary-foreground lg:flex", c.bar)}>
                    <span className="flex items-center gap-2 font-semibold"><span className="grid h-7 w-7 place-items-center rounded-lg bg-card/90"><AppIcon name={c.icon} size={18} className="text-teal-deep" /></span>{c.l}</span>
                    <span className="tabular grid h-6 min-w-6 place-items-center rounded-full bg-card px-1.5 text-sm font-bold text-foreground">{list.length}</span>
                  </div>
                  <p className="hidden text-sm text-muted-foreground lg:block">{c.hint}</p>
                  {list.length === 0 && <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Nothing here yet.</div>}
                  {list.map((o) => <TrackerCard key={o.id} o={o} status={appStatus[o.id]} since={statusAt[o.id]} />)}
                  {c.k === "offer" && g.past.length > 0 && (
                    <div className="space-y-3 pt-1">
                      <button onClick={() => setShowPast(!showPast)} className="flex items-center gap-1 text-sm font-semibold text-muted-foreground">
                        {showPast ? "Hide" : "Show"} {g.past.length} not selected <ChevronDown className={cn("h-4 w-4 transition", showPast && "rotate-180")} />
                      </button>
                      {showPast && g.past.map((o) => <TrackerCard key={o.id} o={o} status={appStatus[o.id]} since={statusAt[o.id]} />)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {followed.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold">Companies you follow</h2>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {followed.map((c) => (
              <div key={c} className="flex shrink-0 items-center gap-2 rounded-full border bg-card py-1.5 pl-1.5 pr-2 shadow-soft">
                <OrgAvatar name={c} /><span className="text-sm font-medium">{c}</span>
                <span className="text-sm text-muted-foreground">{OPPORTUNITIES.filter((o) => o.company === c && !isClosed(o)).length} open</span>
                <Button size="sm" variant="ghost" className="h-8 px-2" onClick={() => actions.toggleFollow(c)}>Unfollow</Button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function StageStrip({ stages, active, onPick }: { stages: ReturnType<typeof stageDetails>; active: ExactStage | null; onPick: (k: ExactStage) => void }) {
  const reached = stages.reduce((m, s, i) => (s.n > 0 ? i : m), -1);
  const sel = stages.find((s) => s.key === active) ?? stages[Math.max(reached, 0)]!;
  return (
    <section aria-label="Your journey" className="bg-hero rounded-3xl px-3 pb-4 pt-5 text-primary-foreground shadow-lift sm:hidden">
      <ol className="relative grid grid-cols-5">
        <span aria-hidden className="absolute left-[10%] right-[10%] top-[18px] h-0.5 rounded-full bg-primary-foreground/20" />
        <span aria-hidden className="absolute left-[10%] top-[18px] h-0.5 rounded-full bg-teal-bright transition-all" style={{ width: `${Math.max(reached, 0) * 20}%` }} />
        {stages.map((s) => {
          const ui = STAGE_UI[s.key]; const on = sel.key === s.key; const gold = s.key === "offer" && s.n > 0;
          return (
            <li key={s.key} className="relative flex justify-center">
              <button onClick={() => onPick(s.key)} aria-pressed={active === s.key} aria-label={`${ui.l}: ${s.n}`} className="flex flex-col items-center gap-1.5">
                <span className={cn("grid h-9 w-9 place-items-center rounded-full transition", on ? "bg-card text-navy ring-4 ring-primary-foreground/25" : s.n ? "bg-teal-bright/90 text-navy" : "bg-navy/60 text-primary-foreground/70 ring-1 ring-primary-foreground/25")}>
                  <AppIcon name={ui.icon} size={18} />
                </span>
                <span className={cn("tabular font-display text-2xl font-bold leading-none", gold && "text-gold", !s.n && "opacity-60")}>{s.n}</span>
                <span className={cn("text-[11px] font-semibold", on ? "opacity-100" : "opacity-70")}>{ui.l}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 flex items-center justify-center gap-1.5 rounded-xl bg-primary-foreground/10 px-3 py-2 text-center text-sm">
        {sel.urgent && <span className="h-2 w-2 shrink-0 rounded-full bg-coral" />}
        <span className="font-semibold">{STAGE_UI[sel.key].l}:</span> <span className="opacity-85">{sel.detail}{sel.conv != null ? ` · ${sel.conv}% moved on` : ""}</span>
      </p>
    </section>
  );
}

function StageTiles({ stages, active, onPick }: { stages: ReturnType<typeof stageDetails>; active: ExactStage | null; onPick: (k: ExactStage) => void }) {
  return (
    <section aria-label="Your journey" className="bg-hero overflow-hidden rounded-3xl p-4 text-primary-foreground shadow-lift sm:p-6">
      <ol className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-5 lg:gap-10 lg:overflow-visible">
        {stages.map((s, i) => {
          const ui = STAGE_UI[s.key]; const on = active === s.key; const gold = s.key === "offer" && s.n > 0; const empty = s.n === 0;
          return (
            <li key={s.key} className="relative flex min-w-[170px] snap-start items-stretch lg:min-w-0">
              {(
                <div className={cn("absolute top-1/2 -left-10 hidden w-10 -translate-y-1/2 flex-col items-center gap-1 px-1 lg:flex", i === 0 && "lg:hidden")} aria-hidden>
                  <span className={cn("h-0.5 w-full rounded-full", empty ? "bg-primary-foreground/20" : "bg-teal-bright")} />
                  {s.conv != null && <span className="tabular text-xs font-semibold opacity-75">{s.conv}%</span>}
                </div>
              )}
              <button onClick={() => onPick(s.key)} aria-pressed={on}
                className={cn("flex w-full flex-col gap-2 rounded-2xl border p-4 text-left transition hover:-translate-y-0.5",
                  gold ? "border-gold/70 bg-gold/20" : "border-primary-foreground/15 bg-primary-foreground/10",
                  empty && "opacity-60", on && "-translate-y-0.5 border-primary-foreground ring-2 ring-primary-foreground/70 opacity-100")}>
                <span className="flex items-center gap-2 text-sm font-semibold opacity-90">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-card shadow-soft"><AppIcon name={ui.icon} size={22} className="text-navy" /></span>
                  {ui.l}
                </span>
                <span className={cn("tabular font-display text-[40px] font-bold leading-none", gold && "text-gold")}>{s.n}</span>
                <span className={cn("flex items-center gap-1.5 text-sm", s.urgent ? "font-semibold" : "opacity-80")}>
                  {s.urgent && <span className="h-2 w-2 shrink-0 rounded-full bg-coral" />}{s.detail}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}


function ActionRadar({ items, appStatus, statusAt, snooze, prepDone }: { items: Opportunity[]; appStatus: Record<string, AppStatus>; statusAt: Record<string, string>; snooze: Record<string, string>; prepDone: Record<string, string[]> }) {
  const steps = nextSteps(items, appStatus, statusAt, Date.now(), snooze);
  const { savedAt } = useStore();
  const byId = (id?: string) => items.find((o) => o.id === id);
  if (steps[0]?.kind === "done") return (
    <section className="flex items-center gap-3 rounded-2xl border bg-accent p-4 text-[15px] font-semibold text-teal-deep"><CheckCircle2 className="h-5 w-5" />You are all caught up. Nothing needs you right now.</section>
  );
  const total = steps.length;
  const card = (n: Nudge, i: number) => {
    const o = byId(n.id);
    const step = `Step ${i + 1} of ${total}`;
    switch (n.kind) {
      case "closing": return o && (
        <NudgeCard key={n.kind} tone="coral" icon="closing" heading={deadlineLabel(o).text} step={step} id={o.id} title={o.title} sub={o.company}
          reason={n.ids!.length > 1 ? `${n.ids!.length} saved items close within 2 days. This one is first.` : (savedAt[o.id] ? `You saved this ${ago(savedAt[o.id])} and have not applied yet.` : "Saved but not applied yet.")}>
          <a href={o.applyUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => applyAndLog(o, e)} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-coral-deep px-4 text-sm font-semibold text-coral-foreground">Finish applying <ExternalLink className="h-4 w-4" /></a>
        </NudgeCard>
      );
      case "interview": return o && (
        <NudgeCard key={n.kind} tone="teal" icon="interview" heading="Prep for interview" step={step} id={o.id} title={o.title} sub={o.company} reason={o.details?.prepRounds?.length ? `${o.details.prepRounds.length} rounds with topics and practice questions are ready.` : "Read the role again before your interview."}>
          <Link to="/opportunities/$id" params={{ id: o.id }} hash={o.details?.prepRounds?.length ? "prepare" : "about"} className="inline-flex h-10 items-center rounded-full bg-teal-deep px-4 text-sm font-semibold text-primary-foreground">{o.details?.prepRounds?.length ? "Open prep pack" : "Open role"}</Link>
        </NudgeCard>
      );
      case "stale": return o && (
        <NudgeCard key={n.kind} tone="navy" icon="news" heading="Any news?" step={step} id={o.id} title={o.title} sub={o.company} reason={`You applied ${n.days} days ago and have not updated it since.`}>
          {([["shortlisted", "Shortlisted"], ["interview", "Interview call"], ["rejected", "Not selected"]] as const).map(([v, l]) => (
            <button key={v} onClick={() => change(o.id, v, appStatus[o.id], "Status updated")} className="h-9 rounded-full border bg-card px-3 text-sm font-semibold hover:border-navy">{l}</button>
          ))}
          <button onClick={() => { actions.snoozeNudge(o.id, 3); toast("We will ask again in 3 days"); }} className="h-9 px-2 text-sm font-semibold text-muted-foreground">Still waiting</button>
        </NudgeCard>
      );
      case "shortlistWait": return o && (
        <NudgeCard key={n.kind} tone="teal" icon="scheduled" heading="Interview scheduled?" step={step} id={o.id} title={o.title} sub={o.company} reason={`You were shortlisted ${n.days} days ago.`}>
          <button onClick={() => change(o.id, "interview", "shortlisted", "Moved to Interview")} className="h-9 rounded-full bg-navy px-4 text-sm font-semibold text-primary-foreground">Yes</button>
          <button onClick={() => { actions.snoozeNudge(o.id, 3); toast("We will ask again in 3 days"); }} className="h-9 rounded-full border bg-card px-4 text-sm font-semibold">Not yet</button>
        </NudgeCard>
      );
      case "planWeek": return o && (
        <NudgeCard key={n.kind} tone="navy" icon="planner" heading="Plan it this week" step={step} id={o.id} title={o.title} sub={o.company}
          reason={n.ids!.length > 1 ? `Closes first of ${n.ids!.length} saved items due this week. ${deadlineLabel(o).text}.` : `${deadlineLabel(o).text}. Block an hour to apply.`}>
          <Link to="/opportunities/$id" params={{ id: o.id }} className="inline-flex h-9 items-center rounded-full bg-navy px-4 text-sm font-semibold text-primary-foreground">Open and plan</Link>
        </NudgeCard>
      );
      case "offer": return o && (
        <NudgeCard key={n.kind} tone="gold" icon="offer" heading="Offer received" step={step} title={o.title} sub={o.stipend ?? o.company} reason="Great work. Follow them to hear about their next openings.">
          <FollowBtn company={o.company} />
        </NudgeCard>
      );
      case "rejected": { if (!o) return null; const sim = similarOpportunities(o, 2);
        return (
          <NudgeCard key={n.kind} tone="navy" icon="compass" heading="Not this time" step={step} title={o.title} sub="These similar ones are open now:" reason="">
            <ul className="w-full space-y-1">{sim.map((x) => <li key={x.id}><Link to="/opportunities/$id" params={{ id: x.id }} className="text-sm font-semibold text-teal-deep">{x.title} · {x.company}</Link></li>)}</ul>
          </NudgeCard>
        ); }
      case "ratio": return (
        <NudgeCard key={n.kind} tone="navy" icon="plane" heading="A small push" step={step} title="Pick one to finish today" sub="" reason={n.text}>
          <span />
        </NudgeCard>
      );
      case "empty": return (
        <NudgeCard key={n.kind} tone="teal" icon="plane" heading="Get started" step={step} title="Find your first opportunity" sub="" reason="Save a few and we will guide you from here.">
          <Link to="/explore" className="inline-flex h-9 items-center rounded-full bg-navy px-4 text-sm font-semibold text-primary-foreground">Explore</Link>
        </NudgeCard>
      );
      default: return null;
    }
  };
  return (
    <section aria-label="What to do next" className="space-y-3">
      <h2 className="font-display text-xl font-semibold">What to do next</h2>
      <div className="grid gap-4 md:grid-cols-3">{steps.map(card)}</div>
    </section>
  );
}

function FollowBtn({ company }: { company: string }) {
  const { followed } = useStore(); const on = followed.includes(company);
  return <button onClick={() => actions.toggleFollow(company)} className="h-9 rounded-full border bg-card px-4 text-sm font-semibold">{on ? "Following" : `Follow ${company}`}</button>;
}

const HEAD = { coral: "bg-col-today text-primary-foreground", navy: "bg-col-week text-primary-foreground", teal: "bg-col-picks text-primary-foreground", gold: "bg-col-offer text-gold-foreground" } as const;
const RING = { coral: "border-coral/40 shadow-[0_10px_30px_-14px_var(--color-coral)]", navy: "border-navy/25 shadow-[0_10px_30px_-14px_var(--color-navy)]", teal: "border-teal-deep/35 shadow-[0_10px_30px_-14px_var(--color-teal-deep)]", gold: "border-gold/60 shadow-[0_10px_30px_-14px_var(--color-gold)]" } as const;
const INK = { coral: "text-coral-deep", navy: "text-navy", teal: "text-teal-deep", gold: "text-gold-foreground" } as const;
function NudgeCard({ tone, icon, heading, step, title, sub, reason, children, id }: { tone: keyof typeof HEAD; icon: IconName; heading: string; step: string; title: string; sub: string; reason: string; children: React.ReactNode; id?: string }) {
  return (
    <article className={cn("flex flex-col overflow-hidden rounded-2xl border bg-card transition hover:-translate-y-0.5", RING[tone])}>
      <div className={cn("flex items-center gap-3 px-4 py-3.5", HEAD[tone])}>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-card/95 shadow-soft ring-4 ring-primary-foreground/20"><AppIcon name={icon} size={26} className={INK[tone]} /></span>
        <span className="min-w-0 flex-1">
          <span className="mb-1 inline-block rounded-full bg-primary-foreground/25 px-2 py-0.5 text-[13px] font-semibold uppercase tracking-wide">{step}</span>
          <span className="block truncate text-base font-semibold">{heading}</span>
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        {id ? (
          <Link to="/opportunities/$id" params={{ id }} className="group min-w-0">
            <p className="line-clamp-2 text-[16px] font-semibold leading-snug group-hover:text-teal-deep group-hover:underline">{title}</p>
            {sub && <p className="truncate text-sm text-muted-foreground">{sub}</p>}
          </Link>
        ) : (
          <div className="min-w-0">
            <p className="line-clamp-2 text-[16px] font-semibold leading-snug">{title}</p>
            {sub && <p className="truncate text-sm text-muted-foreground">{sub}</p>}
          </div>
        )}
        {reason && <p className="text-sm">{reason}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-2 [&>.border]:border-navy/25">{children}</div>
      </div>
    </article>
  );
}

function TrackerCard({ o, status, since }: { o: Opportunity; status?: AppStatus | undefined; since?: string | undefined }) {
  const order: (AppStatus | "saved")[] = ["saved", "applied", "shortlisted", "interview", "offer"];
  const rejected = status === "rejected";
  const idx = rejected ? 1 : Math.max(0, order.indexOf(status && status !== "not-yet" ? status : "saved"));
  const closed = isClosed(o);
  const d = deadlineLabel(o);
  const next = order[idx + 1] as AppStatus | undefined;
  const isOffer = status === "offer";
  const timing = isOffer ? "Offer received" : rejected ? "Not selected this time" : idx === 0 ? null : `${RAIL[idx]!.l} ${ago(since) ?? ""}`.trim();

  return (
    <article className={cn("relative flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift", isOffer && "border-gold ring-2 ring-gold/40", (rejected || (closed && idx === 0)) && "opacity-60 grayscale")}>
      <div className="flex items-start gap-3">
        <OrgAvatar name={o.company} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-muted-foreground">{o.company} · {o.category}</p>
          <Link to="/opportunities/$id" params={{ id: o.id }} className="line-clamp-2 font-semibold leading-snug hover:underline">{o.title}</Link>
        </div>
        {idx === 0 && <SaveButton o={o} />}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-sm">
        {o.stipend && (isPrize(o) || isOffer ? <PrizeChip>{o.stipend}</PrizeChip> : <span className="font-semibold">{o.stipend}</span>)}
        <span className="text-muted-foreground">{o.mode === "Remote" ? "Remote" : o.location}</span>
      </div>

      {/* Built-in stage rail: tap the next dot to move forward */}
      <ol className="flex items-center" aria-label={`Stage: ${rejected ? "Not selected" : RAIL[idx]!.l}`}>
        {order.map((s, k) => {
          const done = k <= idx && !rejected;
          const isNext = k === idx + 1 && !rejected && !closed;
          return (
            <li key={s} className={cn("flex items-center", k > 0 && "flex-1")}>
              {k > 0 && <span className={cn("h-0.5 flex-1", done ? "bg-teal-deep" : "bg-border")} />}
              <button disabled={!isNext} title={RAIL[k]!.l} aria-label={isNext ? `Mark as ${RAIL[k]!.l}` : RAIL[k]!.l}
                onClick={() => change(o.id, s as AppStatus, status, `Marked as ${RAIL[k]!.l.toLowerCase()}`)}
                className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition",
                  done ? (s === "offer" ? "border-gold bg-gold text-gold-foreground" : "border-teal-deep bg-teal-deep text-primary-foreground") : "border-border bg-card",
                  isNext && "border-teal-deep border-dashed hover:bg-accent")}>
                {done && <Check className="h-3.5 w-3.5" />}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="flex justify-between text-[13px] text-muted-foreground" aria-hidden>{RAIL.map((r) => <span key={r.v}>{r.l}</span>)}</div>

      <div className={cn("flex gap-2 border-t pt-3", idx === 0 && !closed ? "flex-col items-start" : "items-center justify-between")}>
        {timing ? <span className={cn("text-sm font-semibold", isOffer ? "text-foreground" : "text-muted-foreground")}>{timing}</span> : <span className={cn("text-sm font-semibold", d.urgency === "now" ? "text-coral-deep" : "")}><DeadlineText o={o} /></span>}
        <div className={cn("flex shrink-0 items-center gap-1.5", idx === 0 && "w-full [&>*]:flex-1 [&>*]:justify-center")}>
          {idx === 0 && !closed && (
            <>
              <a href={o.applyUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => applyAndLog(o, e)} className="inline-flex h-9 items-center rounded-full bg-coral-deep px-3.5 text-sm font-semibold text-coral-foreground">Apply</a>
              <button onClick={() => change(o.id, "applied", status, "Marked as applied")} className="h-9 rounded-full border px-3 text-sm font-semibold text-teal-deep hover:bg-accent">I applied</button>
            </>
          )}
          {idx > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger className="flex h-9 items-center gap-1 rounded-full bg-secondary px-3 text-sm font-semibold">
                {next && !rejected ? "Update" : "Change"}<ChevronDown className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {RAIL.slice(1).map((s) => <DropdownMenuItem key={s.v} onSelect={() => change(o.id, s.v as AppStatus, status, `Marked as ${s.l.toLowerCase()}`)}>{s.l}</DropdownMenuItem>)}
                <DropdownMenuItem onSelect={() => change(o.id, "rejected", status, "Marked as not selected")}>Not selected</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => change(o.id, null, status, "Moved back to To apply")} className="text-muted-foreground">Clear status</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </article>
  );
}
