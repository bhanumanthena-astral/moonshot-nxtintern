import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAllOpportunities } from "@/lib/live-opps";
import { useEffect, useMemo, useState } from "react";
import { RequireStudent } from "@/components/RequireStudent";
import { TypeChips } from "@/components/TypeChips";
import { ProfileCard, ProfileStrip } from "@/components/ProfileCard";
import { FollowUps } from "@/components/FollowUps";
import { LostCard } from "@/components/LostOpportunities";
import { TimeframeBoard, isColKey, toColumns, withTransition, type ColKey } from "@/components/TimeframeBoard";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SlidersHorizontal } from "lucide-react";
import { stageLabel, EMPTY_FILTERS, dashboardSections, matches, type Category } from "@/lib/data";
import { actions, useHydrated, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NoticeCarousel } from "@/components/NoticeBoard";
import { pageHead } from "@/lib/head";
import { AuthSheet, type AuthIntent } from "@/components/auth/AuthSheet";
import { homeBuild } from "@/lib/home-build";
import { StatusCheckDialog } from "@/components/StatusCheckDialog";
import { useStudentFacts } from "@/components/OpportunityDetails";
import { applyFit } from "@/lib/apply-fit";
import { seniorsFor } from "@/lib/seniors";
import type { Placed } from "@/lib/data";

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): { col?: string; followups?: string; auth?: "signup" | "login" } => ({ ...(s["auth"] === "signup" || s["auth"] === "login" ? { auth: s["auth"] } : {}), ...(typeof s["col"] === "string" ? { col: s["col"] } : {}), ...(s["followups"] != null ? { followups: String(s["followups"]) } : {}) }),
  head: () => pageHead("NextIntern — internships sorted by deadline", "Every internship, hackathon and contest for students, sorted by when it closes. Sign up with your email or college code."),
  component: HomeOrLanding,
});

/** Signed-out visitors see the marketing landing page full screen; signed-in students get Home. */
function HomeOrLanding() {
  const hydrated = useHydrated();
  const { student } = useStore();
  const { auth } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const [intent, setIntent] = useState<AuthIntent | null>(null);
  useEffect(() => { if (auth && !student) setIntent({ mode: auth }); }, [auth, student]);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "ni-auth") return;
      setIntent({ mode: e.data.mode === "login" ? "login" : "signup", email: e.data.email || "", code: e.data.code || "", google: !!e.data.google });
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);
  const close = () => { setIntent(null); if (auth) navigate({ search: (p) => { const { auth: _a, ...rest } = p; return rest; }, replace: true }); };
  const sheet = <AuthSheet intent={intent} onClose={close} />;
  if (hydrated && !student) return <><iframe title="NextIntern" src="/landing/index.html" className="fixed inset-0 z-[45] h-full w-full border-0 bg-background" />{sheet}</>;
  return <RequireStudent><Dashboard /></RequireStudent>;
}

function Dashboard() {
  const { student } = useStore();
  const [building] = useState(() => homeBuild.peek());
  useEffect(() => { if (!building) return; const t = setTimeout(homeBuild.clear, 300); return () => clearTimeout(t); }, [building]);
  const { col } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const openCol = isColKey(col) ? col : undefined;
  const setCol = (k?: ColKey) => withTransition(() => navigate({ search: (p) => { const { col: _c, ...rest } = p; return k ? { ...rest, col: k } : rest; }, resetScroll: false }));
  const [type, setType] = useState<Category | "all">("all");
  const [showAll, setShowAll] = useState(false);
  useEffect(() => {
    actions.touchVisit();
  }, []);
  const all = useAllOpportunities();
  const base = useMemo(() => all.filter((o) => matches(o, { ...EMPTY_FILTERS, category: type, ...(showAll ? {} : { year: student!.year, branch: student!.branch }) })), [all, type, showAll, student]);
  const list = useMemo(() => base, [base]);
  const s = useMemo(() => dashboardSections(list, student!.interests ?? []), [list, student]);
  const sf = useStudentFacts();
  // Each card learns whether the student qualifies, how long applying takes, and if seniors got in.
  // Closing-soon columns keep only listings the student can apply to; the rest fold away below.
  const { cols, hidden } = useMemo(() => {
    const raw = toColumns(s);
    const enrich = (p: Placed): Placed => ({ ...p, ...(sf ? { fit: applyFit(p.o, sf.facts, sf.profile) } : {}), seniors: seniorsFor(p.o, student!.college).length });
    const out = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v.map(enrich)])) as typeof raw;
    const hide: Partial<typeof raw> = {};
    for (const k of ["today", "week"] as const) { hide[k] = out[k].filter((p) => p.fit?.qualify === "no"); out[k] = out[k].filter((p) => p.fit?.qualify !== "no"); }
    return { cols: out, hidden: hide };
  }, [s, sf, student]);
  const nFilters = (type !== "all" ? 1 : 0) + (showAll ? 1 : 0);
  const weekCount = s.today.length + s.week.length + s.picks.filter((p) => p.o.deadline && +new Date(p.o.deadline) - Date.now() < 7 * 86400000).length;

  return (
    <div data-build={building ? "" : undefined} className="relative mx-auto grid max-w-[1600px] gap-4 px-4 py-4 sm:px-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
      {building && <BuildBar />}
      <StatusCheckDialog delayMs={building ? 3100 : 0} />
      <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-20">
        <div className="build-step hidden lg:block" style={{ "--d": "0s" } as React.CSSProperties}><ProfileCard /></div>
        <div className="build-step lg:hidden" style={{ "--d": "0s" } as React.CSSProperties}><ProfileStrip /></div>
        <div className="build-step empty:hidden" style={{ "--d": "0.15s" } as React.CSSProperties}><LostCard className="hidden lg:block" /><LostCard compact className="lg:hidden" /></div>
        <div className="build-step" style={{ "--d": "0.25s" } as React.CSSProperties}><FollowUps className="hidden lg:flex" /><FollowUps compact className="lg:hidden" /></div>
      </aside>

      <main className="flex min-h-0 min-w-0 flex-col gap-4">
        <header className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="build-step min-w-0" style={{ "--d": "0.5s" } as React.CSSProperties}>
            <h1 className="font-display text-2xl font-bold leading-tight sm:text-[28px]">Your opportunities</h1>
            <p className="mt-1 text-[15px] text-muted-foreground"><span className="font-semibold text-navy">{weekCount} close this week</span> <span className="hidden sm:inline"> · Updated 2 hours ago</span></p>
            </div>
            <Sheet>
              <SheetTrigger style={{ "--d": "0.5s" } as React.CSSProperties} className={cn("build-step flex h-10 shrink-0 items-center gap-1.5 rounded-full border bg-card/80 px-3.5 text-sm font-semibold sm:hidden", nFilters && "border-teal-deep text-teal-deep")}>
                <SlidersHorizontal className="h-4 w-4" />Filters{nFilters > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-teal-deep px-1 text-[11px] text-primary-foreground">{nFilters}</span>}
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-3xl pb-8">
                <SheetHeader><SheetTitle>Filters</SheetTitle></SheetHeader>
                <div className="space-y-5 px-4">
                  <div className="space-y-2"><p className="text-sm font-semibold">Type</p><div className="flex flex-wrap gap-2 [&>div]:mx-0 [&>div]:flex-wrap [&>div]:px-0"><TypeChips value={type} onChange={setType} /></div></div>
                  <label className="flex items-center justify-between gap-3 rounded-xl border p-3 text-sm"><span><span className="block font-semibold">Show all</span><span className="text-muted-foreground">Off: only {stageLabel(student!.year)}, {student!.branch}</span></span><Switch checked={showAll} onCheckedChange={setShowAll} /></label>
                </div>
              </SheetContent>
            </Sheet>
          </div>
          <div className="build-step hidden grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:grid" style={{ "--d": "0.7s" } as React.CSSProperties}>
            <div className="min-w-0 overflow-hidden [&>div]:mx-0 [&>div]:px-0"><TypeChips value={type} onChange={setType} /></div>
            <label className="flex shrink-0 items-center gap-2 rounded-full border bg-card/80 px-3 py-2 text-sm font-medium" title={`Off: only Year ${student!.year}, ${student!.branch}`}>Show all <Switch checked={showAll} onCheckedChange={setShowAll} /></label>
          </div>
        </header>

        <div className="build-step" style={{ "--d": "0.9s" } as React.CSSProperties}><NoticeCarousel /></div>
        <div className="build-cols min-w-0">
        {list.length === 0
          ? <div className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">Nothing matches these filters yet. <button className="font-medium text-teal-deep" onClick={() => { setType("all"); setShowAll(true); }}>Clear filters</button></div>
          : <TimeframeBoard cols={cols} hidden={hidden} open={openCol} onOpen={setCol} />}
        </div>
      </main>

    </div>
  );
}

/** Thin progress line shown while Home builds itself after sign-in. */
function BuildBar() {
  return (
    <div className="build-bar pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center lg:bottom-8" aria-live="polite">
      <div className="flex items-center gap-3 rounded-full border bg-card/95 px-4 py-2 text-sm font-semibold text-navy shadow-lift">
        Building your board...
        <span className="relative h-1.5 w-28 overflow-hidden rounded-full bg-secondary"><span className="build-fill absolute inset-y-0 left-0 rounded-full bg-primary" /></span>
      </div>
    </div>
  );
}
