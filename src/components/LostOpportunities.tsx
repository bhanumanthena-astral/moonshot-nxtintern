import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import { BellRing, CalendarX2, ChevronRight, X } from "lucide-react";
import { toast } from "sonner";
import { deadlineLabel, inrShort, stageLabel, worthINR } from "@/lib/data";
import { useAllOpportunities } from "@/lib/live-opps";
import { closedAgo, lostForStudent, type MissedItem } from "@/lib/missed";
import { actions, useStore } from "@/lib/store";
import { OrgAvatar } from "@/components/OpportunityCard";
import { cn } from "@/lib/utils";

/** How far back "lost" looks. */
export const LOST_DAYS = 90;
const DAY = 86400000;

/** Closed in the last 90 days, open to this student, never applied to, and saved or on their interests. */
export function useLost() {
  const all = useAllOpportunities();
  const { student, saved, appStatus } = useStore();
  return useMemo(() => {
    if (!student) return { items: [] as MissedItem[], worth: 0, paid: 0, savedN: 0, avgOpen: 0, thisWeek: 0, closingSoon: 0 };
    const items = lostForStudent(all, student, { saved, appStatus, days: LOST_DAYS });
    const openDays = items.map(({ o }) => Math.max(1, Math.round((+new Date(o.deadline!) - +new Date(o.postedAt)) / DAY)));
    const now = Date.now();
    const closingSoon = all.filter((o) => o.deadline && +new Date(o.deadline) > now && +new Date(o.deadline) - now <= 7 * DAY && (!o.years.length || o.years.includes(student.year)) && (!o.branches.length || o.branches.includes(student.branch)) && !appStatus[o.id]).length;
    return {
      items,
      worth: items.reduce((s, x) => s + worthINR(x.o), 0),
      paid: items.filter(({ o }) => o.category === "Internship" && /₹|\$|€|paid/i.test(o.stipend ?? "")).length,
      savedN: items.filter((x) => x.saved).length,
      avgOpen: openDays.length ? Math.round(openDays.reduce((a, b) => a + b, 0) / openDays.length) : 0,
      thisWeek: items.filter((x) => x.closedDaysAgo <= 7).length,
      closingSoon,
    };
  }, [all, student, saved, appStatus]);
}

/** Home card: how many opportunities slipped past, opening the full list. Hidden when nothing was lost. */
export function LostCard({ compact, className }: { compact?: boolean; className?: string }) {
  const lost = useLost();
  const [open, setOpen] = useState(false);
  const n = lost.items.length;
  if (!n) return null;
  const sheet = open && createPortal(<LostView lost={lost} onClose={() => setOpen(false)} />, document.body);
  if (compact) {
    return (
      <>
        <button onClick={() => setOpen(true)} className={cn("flex w-full items-center gap-3 rounded-2xl border border-coral/30 bg-card px-3.5 py-3 text-left shadow-soft", className)}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-coral/12"><CalendarX2 className="h-5 w-5 text-coral-deep" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold"><span className="tabular text-coral-deep">{n}</span> opportunities lost</span>
            <span className="block truncate text-xs text-muted-foreground">{lost.worth ? `About ${inrShort(lost.worth)} in stipends and prizes` : `In the last ${LOST_DAYS} days`}</span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
        </button>
        {sheet}
      </>
    );
  }
  return (
    <section aria-label="Lost opportunities" className={cn("rounded-[20px] border-2 border-coral/25 bg-card p-4 shadow-lift", className)}>
      <button onClick={() => setOpen(true)} className="block w-full text-left">
        <span className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-coral/12"><CalendarX2 className="h-5 w-5 text-coral-deep" /></span>
          <span className="min-w-0"><span className="block font-display text-lg font-bold leading-tight">Lost opportunities</span><span className="block text-xs text-muted-foreground">Last {LOST_DAYS} days</span></span>
          {lost.thisWeek > 0 && <span className="ml-auto shrink-0 rounded-full bg-coral px-2.5 py-1 text-xs font-bold text-coral-foreground tabular">{lost.thisWeek} this week</span>}
        </span>
        <span className="mt-3 flex items-baseline gap-2">
          <span className="font-display text-[40px] font-bold leading-none text-coral-deep tabular">{n}</span>
          <span className="text-sm font-medium leading-snug">closed while open to you, and you never applied</span>
        </span>
        {(lost.worth > 0 || lost.savedN > 0) && (
          <span className="mt-2 block text-sm text-muted-foreground">
            {lost.worth > 0 && <>Worth about <b className="text-foreground">{inrShort(lost.worth)}</b> in stipends and prizes</>}
            {lost.worth > 0 && lost.savedN > 0 && " · "}
            {lost.savedN > 0 && <><b className="text-foreground">{lost.savedN}</b> you had saved</>}
          </span>
        )}
        <span className="mt-3 flex items-center gap-2">
          <span className="flex -space-x-1.5">{lost.items.slice(0, 5).map(({ o }) => <span key={o.id} className="rounded-md ring-2 ring-card"><OrgAvatar name={o.company} /></span>)}</span>
          <span className="ml-auto inline-flex items-center gap-0.5 text-sm font-semibold text-coral-deep">See what you missed<ChevronRight className="h-4 w-4" /></span>
        </span>
      </button>
      {sheet}
    </section>
  );
}

function LostView({ lost, onClose }: { lost: ReturnType<typeof useLost>; onClose: () => void }) {
  const xRef = useRef<HTMLButtonElement>(null);
  const { student, followed, reminders } = useStore();
  useEffect(() => {
    xRef.current?.focus();
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", esc); };
  }, [onClose]);
  const groups: [string, MissedItem[]][] = [
    ["You saved these, then let them close", lost.items.filter((x) => x.saved)],
    ["Closed this week", lost.items.filter((x) => !x.saved && x.closedDaysAgo <= 7)],
    ["Closed this month", lost.items.filter((x) => !x.saved && x.closedDaysAgo > 7 && x.closedDaysAgo <= 30)],
    ["Earlier", lost.items.filter((x) => !x.saved && x.closedDaysAgo > 30)],
  ];
  const who = student ? `${stageLabel(student.year)} ${student.branch}` : "you";
  const deadlinesOn = reminders?.deadline !== false;
  return (
    <div role="dialog" aria-modal="true" aria-label="Lost opportunities" className="fixed inset-0 z-50 overflow-y-auto bg-background">
      <div className="sticky top-0 z-10 flex h-16 items-center gap-3 bg-hero px-4 text-primary-foreground shadow-soft sm:px-6">
        <CalendarX2 className="h-5 w-5" />
        <h2 className="font-display text-xl font-bold">Lost opportunities</h2>
        <button ref={xRef} aria-label="Close" onClick={onClose} className="ml-auto grid h-10 w-10 place-items-center rounded-full hover:bg-primary-foreground/20"><X className="h-5 w-5" /></button>
      </div>
      <div className="mx-auto max-w-[1100px] space-y-6 p-4 pb-28 sm:p-6">
        <header className="space-y-4">
          <div>
            <p className="font-display text-3xl font-bold leading-tight sm:text-4xl">You lost <span className="text-coral-deep tabular">{lost.items.length}</span> opportunities in the last {LOST_DAYS} days.</p>
            <p className="mt-2 max-w-2xl text-[15px] text-muted-foreground">Each one was open to a {who} student on Nxtintern, and each closed before you applied.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat value={lost.worth ? inrShort(lost.worth) : "—"} label="in stipends and prizes" hot />
            <Stat value={String(lost.paid)} label={lost.paid === 1 ? "paid internship" : "paid internships"} />
            <Stat value={String(lost.savedN)} label="you saved but never applied to" />
            <Stat value={`${lost.avgOpen} days`} label="each was open, on average" />
          </div>
        </header>

        {groups.filter(([, list]) => list.length).map(([title, list]) => (
          <section key={title} className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title} <span className="tabular">· {list.length}</span></h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {list.map((x) => <LostRow key={x.o.id} x={x} following={followed.includes(x.o.company)} />)}
            </div>
          </section>
        ))}

        <section className="rounded-[20px] bg-hero p-5 text-primary-foreground sm:p-6">
          <p className="font-display text-xl font-bold">Don't lose the next one</p>
          <p className="mt-1 max-w-2xl text-sm opacity-90">
            {lost.closingSoon > 0 ? <><b className="tabular">{lost.closingSoon}</b> {lost.closingSoon === 1 ? "opportunity" : "opportunities"} open to you close in the next 7 days. </> : null}
            Most of these were open for weeks. A two-minute look at your board each day is enough to catch them.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/" search={{ col: "week" }} onClick={onClose} className="inline-flex h-10 items-center rounded-full bg-primary-foreground px-4 text-sm font-semibold text-navy">See what closes this week</Link>
            {deadlinesOn
              ? <span className="inline-flex h-10 items-center gap-1.5 rounded-full border border-primary-foreground/40 px-4 text-sm font-semibold"><BellRing className="h-4 w-4" />Deadline reminders are on</span>
              : <button onClick={() => { actions.setReminders({ deadline: true }); toast.success("We'll remind you a day before anything you saved closes."); }} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-primary-foreground/60 px-4 text-sm font-semibold hover:bg-primary-foreground/10"><BellRing className="h-4 w-4" />Turn on deadline reminders</button>}
          </div>
        </section>
      </div>
    </div>
  );
}

function Stat({ value, label, hot }: { value: string; label: string; hot?: boolean }) {
  return (
    <div className={cn("rounded-2xl border bg-card p-3.5 shadow-soft", hot && "border-coral/30 bg-coral/5")}>
      <p className={cn("font-display text-2xl font-bold tabular", hot && "text-coral-deep")}>{value}</p>
      <p className="text-xs leading-snug text-muted-foreground">{label}</p>
    </div>
  );
}

function LostRow({ x, following }: { x: MissedItem; following: boolean }) {
  const { o, closedDaysAgo, nextLabel, similar, saved } = x;
  const openFor = Math.max(1, Math.round((+new Date(o.deadline!) - +new Date(o.postedAt)) / DAY));
  return (
    <article className={cn("flex min-w-0 flex-col rounded-2xl border bg-card p-4 shadow-soft", saved && "border-coral/40")}>
      <div className="flex items-start gap-3">
        <OrgAvatar name={o.company} size="lg" />
        <div className="min-w-0 flex-1">
          <Link to="/opportunities/$id" params={{ id: o.id }} className="line-clamp-2 font-semibold leading-snug hover:text-teal-deep">{o.title}</Link>
          <p className="truncate text-sm text-muted-foreground">{o.company} · {o.category}</p>
        </div>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px]">
        {o.stipend && <span className="rounded-md bg-gold px-2 py-0.5 text-xs font-semibold text-gold-foreground">{o.stipend}</span>}
        <span className="font-semibold text-coral-deep">{closedAgo(closedDaysAgo)}</span>
        <span className="text-muted-foreground">Open for {openFor} {openFor === 1 ? "day" : "days"}</span>
        {saved && <span className="rounded-full bg-coral/12 px-2 py-0.5 text-xs font-semibold text-coral-deep">You saved it</span>}
      </p>
      <div className="mt-auto pt-3">
        {nextLabel ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-accent px-3 py-2 text-[13px] text-teal-deep">
            <span className="font-medium">Usually opens again around {nextLabel}</span>
            <button onClick={() => { actions.toggleFollow(o.company); toast(following ? `Stopped following ${o.company}` : `Following ${o.company}. We'll tell you when it opens.`); }} className={cn("ml-auto h-8 rounded-full border px-3 text-xs font-semibold", following ? "border-teal-deep bg-card" : "border-teal-deep/40 bg-card")}>{following ? "Following" : "Tell me when it opens"}</button>
          </div>
        ) : similar ? (
          <Link to="/opportunities/$id" params={{ id: similar.id }} className="flex min-w-0 flex-wrap items-center gap-x-2 rounded-xl bg-secondary px-3 py-2 text-[13px] hover:bg-accent">
            <span className="shrink-0 font-semibold text-teal-deep">Open now:</span>
            <span className="min-w-0 flex-1 truncate">{similar.title} · {similar.company}</span>
            <span className="w-full text-xs text-muted-foreground sm:w-auto sm:shrink-0">{deadlineLabel(similar).text}</span>
          </Link>
        ) : null}
      </div>
    </article>
  );
}
