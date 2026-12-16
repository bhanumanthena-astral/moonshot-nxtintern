import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Briefcase, CalendarDays, ChevronDown, Code2, GraduationCap, LayoutGrid, Search as SearchIcon, SlidersHorizontal, Target, Trophy, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { RequireStudent } from "@/components/RequireStudent";
import { OpportunityCard } from "@/components/OpportunityCard";
import { TypeChips } from "@/components/TypeChips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAllOpportunities } from "@/lib/live-opps";
import { STAGES, stageLabel, BRANCHES, CATEGORIES, EMPTY_FILTERS, MODES, isClosed, type Opportunity, matches, sortOpportunities, type Filters, type SortKey } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { fitsCredit } from "@/lib/credits";
import { useCreditTarget } from "@/lib/credit-fit";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/explore")({
  validateSearch: (s: Record<string, unknown>): { credit?: boolean } => (s["credit"] === true || s["credit"] === "true" ? { credit: true } : {}),
  head: () => pageHead("Explore opportunities", "Explore every internship, hackathon, contest, competition and event with quick filters, sorted by closing date."),
  component: () => <RequireStudent><Explore /></RequireStudent>,
});

type Key = "category" | "year" | "branch" | "mode" | "region" | "closing";
const count = (OPEN: Opportunity[], f: Filters, k: Key, v: unknown) => OPEN.filter((o) => matches(o, { ...f, [k]: v } as Filters)).length;

const GROUPS: { k: Key; label: string; opts: [unknown, string][]; list?: boolean }[] = [
  { k: "category", label: "Type", list: true, opts: [["all", "All types"], ...CATEGORIES.map((c) => [c, c] as [unknown, string])] },
  { k: "closing", label: "Closing", opts: [["today", "Today"], ["week", "This week"], ["month", "This month"]] },
  { k: "year", label: "Stage", opts: [["all", "Anytime"], ...STAGES.map((y) => [y, stageLabel(y)] as [unknown, string])] },
  { k: "mode", label: "Mode", opts: MODES.map((m) => [m, m]) },
  { k: "region", label: "Where", opts: [["domestic", "India"], ["international", "International"]] },
  { k: "branch", label: "Branch", list: true, opts: [["all", "Any branch"], ...BRANCHES.map((b) => [b, b] as [unknown, string])] },
];
const labelOf = (k: Key, v: unknown) => GROUPS.find((g) => g.k === k)?.opts.find(([x]) => x === v)?.[1] ?? String(v);

function Explore() {
  const [f, setF] = useState<Filters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortKey>("closing");
  const [open, setOpen] = useState(false);
  const [order, setOrder] = useState<Key[]>([]);
  const all = useAllOpportunities();
  const target = useCreditTarget();
  const [credit, setCredit] = useState(!!Route.useSearch().credit);
  const onCredit = credit && !!target;
  const OPEN = useMemo(() => all.filter((o) => !isClosed(o)), [all]);
  const list = useMemo(() => sortOpportunities(OPEN.filter((o) => matches(o, f) && (!onCredit || fitsCredit(o, target!))), sort), [OPEN, f, sort, onCredit, target]);
  // Hundreds of live listings: show a page at a time, and start again from the top when the filters change.
  const PAGE = 24;
  const [shown, setShown] = useState(PAGE);
  useEffect(() => setShown(PAGE), [f, sort, onCredit]);
  const set = (k: Key, v: unknown) => { setF((p) => ({ ...p, [k]: v })); setOrder((o) => [...o.filter((x) => x !== k), ...(v === "all" ? [] : [k])]); };
  const active = GROUPS.map((g) => g.k).filter((k) => (f[k] ?? "all") !== "all");
  const clearAll = () => { setF({ ...EMPTY_FILTERS, q: f.q }); setOrder([]); setCredit(false); };
  const creditToggle = target ? { on: onCredit, set: setCredit, hours: target.hours } : undefined;
  const last = order[order.length - 1];

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-8 sm:py-8 lg:grid lg:grid-cols-[264px_1fr] lg:gap-8">
      <aside className="hidden lg:block">
        <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border bg-secondary/40 p-3 shadow-soft backdrop-blur [mask-image:linear-gradient(to_bottom,black_calc(100%-24px),transparent)] [scrollbar-width:thin]">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="flex items-center gap-2 font-display text-lg font-bold">Filters{active.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-teal-deep px-1.5 text-xs font-semibold text-primary-foreground">{active.length}</span>}</p>
            {active.length > 0 && <button onClick={clearAll} className="text-sm font-semibold text-teal-deep">Reset all</button>}
          </div>
          <FilterPanel f={f} set={set} total={list.length} credit={creditToggle} />
          <div className="h-6" />
        </div>
      </aside>

      <main className="min-w-0 space-y-4">
        <h1 className="font-display text-2xl font-bold sm:text-[32px]">Explore</h1>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Roles, companies, hackathons" aria-label="Search" className="h-12 rounded-xl bg-card pl-11 text-base" />
            {f.q && <button aria-label="Clear search" onClick={() => setF({ ...f, q: "" })} className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center text-muted-foreground"><X className="h-4 w-4" /></button>}
          </div>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" aria-label="Filters" className="h-12 gap-2 rounded-xl px-4 lg:hidden"><SlidersHorizontal className="h-4 w-4" /><span className="hidden sm:inline">Filters</span>{active.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-teal-deep px-1 text-xs text-primary-foreground">{active.length}</span>}</Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-2xl sm:mx-auto sm:max-w-xl">
              <SheetHeader><SheetTitle className="font-display text-xl">Filters</SheetTitle></SheetHeader>
              <div className="px-4 py-2"><FilterPanel f={f} set={set} total={list.length} credit={creditToggle} /></div>
              <SheetFooter className="flex-row gap-2">
                <Button variant="ghost" className="flex-1" onClick={clearAll}>Reset</Button>
                <Button className="flex-1 bg-teal-deep" onClick={() => setOpen(false)}>Show {list.length} results</Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
        <div className="lg:hidden"><TypeChips value={f.category} onChange={(c) => set("category", c)} /></div>

        {(active.length > 0 || onCredit) && (
          <div className="flex flex-wrap items-center gap-2">
            {onCredit && <button onClick={() => setCredit(false)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-3 text-sm font-semibold text-accent-foreground">Counts for credit <X className="h-3.5 w-3.5" /></button>}
            {active.map((k) => (
              <button key={k} onClick={() => set(k, "all")} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-3 text-sm font-semibold text-accent-foreground">
                {labelOf(k, f[k])} <X className="h-3.5 w-3.5" />
              </button>
            ))}
            <button onClick={clearAll} className="px-2 text-sm font-semibold text-teal-deep">Clear all</button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[15px] font-semibold tabular" aria-live="polite">{list.length} {list.length === 1 ? "result" : "results"}</p>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">Sort
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="h-9 rounded-full border bg-card px-3 text-sm font-semibold text-foreground">
              <option value="closing">Closing soon</option><option value="newest">Newest</option><option value="pay">Highest pay</option>
            </select>
          </label>
        </div>

        {list.length === 0 ? (
          <div className="rounded-2xl border border-dashed bg-card p-10 text-center">
            <p className="text-lg font-semibold">No matches</p>
            <p className="mt-1 text-muted-foreground">Try removing a filter.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {last && <Button variant="outline" className="rounded-full" onClick={() => set(last, "all")}>Remove “{labelOf(last, f[last])}”</Button>}
              <Button className="rounded-full bg-teal-deep" onClick={() => { setF(EMPTY_FILTERS); setOrder([]); }}>Clear everything</Button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{list.slice(0, shown).map((o) => <OpportunityCard key={o.id} o={o} />)}</div>
            {list.length > shown && (
              <div className="mt-5 flex flex-col items-center gap-2">
                <p className="text-sm text-muted-foreground tabular">Showing {shown} of {list.length}</p>
                <Button variant="outline" className="rounded-full" onClick={() => setShown((n) => n + PAGE * 2)}>Show {Math.min(PAGE * 2, list.length - shown)} more</Button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

const TYPE_ICON: Record<string, typeof Briefcase> = { Internship: Briefcase, Hackathon: Code2, "Coding contest": Target, Competition: Trophy, Event: CalendarDays };

function FilterPanel({ f, set, total, credit }: { f: Filters; set: (k: Key, v: unknown) => void; total?: number; credit?: { on: boolean; set: (v: boolean) => void; hours: number } | undefined }) {
  const OPEN = useAllOpportunities().filter((o) => !isClosed(o));
  const { student } = useStore();
  const [shut, setShut] = useState<Record<string, boolean>>({});
  const [allBranches, setAllBranches] = useState(false);
  const [bq, setBq] = useState("");
  const mine = !!student && f.year === student.year && f.branch === student.branch;
  const forMe = () => { if (!student) return; if (mine) { set("year", "all"); set("branch", "all"); } else { set("year", student.year); set("branch", student.branch); } };
  return (
    <div className="space-y-3">
      {total != null && <p className="text-sm text-muted-foreground" aria-live="polite"><span className="font-semibold text-foreground tabular">{total}</span> {total === 1 ? "opportunity matches" : "opportunities match"}</p>}
      {student && (
        <button type="button" aria-pressed={mine} onClick={forMe} className={cn("flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors", mine ? "border-teal-deep bg-accent" : "bg-card hover:border-teal-deep")}>
          <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full", mine ? "bg-teal-deep text-primary-foreground" : "bg-secondary text-teal-deep")}><Target className="h-4 w-4" /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">For me</span><span className="block truncate text-xs text-muted-foreground">{stageLabel(student.year)} · {student.branch}</span></span>
          <span className={cn("h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors", mine ? "bg-teal-deep" : "bg-secondary")}><span className={cn("block h-4 w-4 rounded-full bg-card shadow transition-transform", mine && "translate-x-4")} /></span>
        </button>
      )}
      {credit && (
        <button type="button" aria-pressed={credit.on} onClick={() => credit.set(!credit.on)} className={cn("flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors", credit.on ? "border-teal-deep bg-accent" : "bg-card hover:border-teal-deep")}>
          <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full", credit.on ? "bg-teal-deep text-primary-foreground" : "bg-secondary text-teal-deep")}><GraduationCap className="h-4 w-4" /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Counts for credit</span><span className="block truncate text-xs text-muted-foreground">Long enough for your {credit.hours} hours</span></span>
          <span className={cn("h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors", credit.on ? "bg-teal-deep" : "bg-secondary")}><span className={cn("block h-4 w-4 rounded-full bg-card shadow transition-transform", credit.on && "translate-x-4")} /></span>
        </button>
      )}
      <div className="divide-y rounded-xl border bg-card">
      {GROUPS.map((g) => {
        const cur = f[g.k] ?? "all";
        const closed = !!shut[g.k];
        let opts = g.opts;
        if (g.k === "branch") {
          const rest = opts.slice(1).filter(([v]) => String(v).toLowerCase().includes(bq.toLowerCase()));
          const own = student ? rest.filter(([v]) => v === student.branch) : [];
          const sorted = [...own, ...rest.filter((o) => !own.includes(o))];
          opts = [opts[0]!, ...(allBranches || bq ? sorted : sorted.slice(0, 6))];
        }
        return (
          <fieldset key={g.k} className="px-3 py-2.5">
            <button type="button" onClick={() => setShut((x) => ({ ...x, [g.k]: !closed }))} aria-expanded={!closed} className="flex w-full items-center gap-2 py-1 text-left">
              <legend className="text-sm font-semibold">{g.label}</legend>
              {cur !== "all" && <span className="truncate rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">{labelOf(g.k, cur)}</span>}
              <ChevronDown className={cn("ml-auto h-4 w-4 shrink-0 text-muted-foreground transition-transform", closed && "-rotate-90")} />
            </button>
            {!closed && <div className="pt-2">
            {g.k === "branch" && <Input value={bq} onChange={(e) => setBq(e.target.value)} placeholder="Find a branch" aria-label="Find a branch" className="mb-2 h-9 rounded-lg text-sm" />}
            {g.list ? (
              <div className="space-y-0.5">
                {opts.map(([v, l]) => { const on = cur === v; const n = count(OPEN, f, g.k, v); const Icon = g.k === "category" ? (TYPE_ICON[String(v)] ?? LayoutGrid) : null; return (
                  <button key={String(v)} type="button" aria-pressed={on} onClick={() => set(g.k, v)} disabled={!on && n === 0}
                    className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors disabled:opacity-40", on ? "bg-accent font-semibold text-accent-foreground ring-1 ring-teal-deep/30" : "hover:bg-secondary")}>
                    {Icon && <Icon className={cn("h-4 w-4 shrink-0", on ? "text-teal-deep" : "text-muted-foreground")} strokeWidth={1.75} />}
                    <span className="flex-1 truncate">{l}</span><span className="text-xs tabular text-muted-foreground">{n}</span>
                  </button>); })}
                {g.k === "branch" && !bq && g.opts.length - 1 > 6 && <button type="button" onClick={() => setAllBranches((x) => !x)} className="mt-1 px-2.5 text-sm font-semibold text-teal-deep">{allBranches ? "Show fewer" : `Show all ${g.opts.length - 1}`}</button>}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {opts.map(([v, l]) => { const on = cur === v; const n = count(OPEN, f, g.k, v); return (
                  <button key={String(v)} type="button" aria-pressed={on} onClick={() => set(g.k, on ? "all" : v)} disabled={!on && n === 0}
                    className={cn("inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-medium transition-colors disabled:opacity-40", on ? "border-teal-deep bg-accent text-accent-foreground" : "bg-card hover:border-teal-deep")}>
                    <span className="whitespace-nowrap">{l}</span><span className="text-xs tabular text-muted-foreground">{n}</span>
                  </button>); })}
              </div>
            )}
            </div>}
          </fieldset>
        );
      })}
      </div>
    </div>
  );
}
