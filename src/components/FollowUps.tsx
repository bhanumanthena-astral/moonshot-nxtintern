import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAllOpportunities } from "@/lib/live-opps";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { ChevronDown, ListChecks, X } from "lucide-react";
import { toast } from "sonner";
import { createPortal } from "react-dom";
import { type Opportunity } from "@/lib/data";
import { DeadlineText, OrgAvatar } from "@/components/OpportunityCard";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { actions, useStore, type AppStatus } from "@/lib/store";
import { cn } from "@/lib/utils";

const STEPS: { v: AppStatus; l: string }[] = [
  { v: "applied", l: "Applied" }, { v: "shortlisted", l: "Shortlisted" }, { v: "interview", l: "Interview" }, { v: "offer", l: "Offer" },
];
type View = "all" | "todo" | "applied";
const answered = (s?: AppStatus) => !!s && s !== "not-yet";

function Row({ o, boxed, change }: { o: Opportunity; boxed?: boolean; change: (id: string, s: AppStatus | null, msg: string) => void }) {
  const { appStatus } = useStore();
            const st = appStatus[o.id];
            const done = answered(st);
            const idx = STEPS.findIndex((s) => s.v === st);
            const label = st === "rejected" ? "Not selected" : STEPS[idx]?.l ?? "";
            const badge = st === "offer" ? "bg-gold text-gold-foreground" : st === "rejected" ? "bg-muted text-muted-foreground" : "bg-accent text-teal-deep";
            return (
              <div className={cn("py-3", boxed && "rounded-2xl border bg-card p-4 shadow-soft")}>
                <div className="flex items-start gap-2.5">
                  <OrgAvatar name={o.company} />
                  <div className="min-w-0 flex-1">
                    <Link to="/opportunities/$id" params={{ id: o.id }} className="line-clamp-2 text-sm font-semibold leading-snug hover:text-teal-deep">{o.title}</Link>
                    <p className="truncate text-xs text-muted-foreground">{o.company}</p>
                  </div>
                  {done && (
                    <DropdownMenu>
                      <DropdownMenuTrigger className={cn("flex h-6 shrink-0 items-center gap-0.5 rounded-full px-2 text-[11px] font-semibold", badge)}>{label}<ChevronDown className="h-3 w-3" /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {STEPS.map((s) => <DropdownMenuItem key={s.v} onSelect={() => change(o.id, s.v, `Marked as ${s.l.toLowerCase()}`)} className={cn(s.v === st && "font-semibold text-teal-deep")}>{s.l}</DropdownMenuItem>)}
                        <DropdownMenuItem onSelect={() => change(o.id, "rejected", "Marked as not selected")}>Not selected</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => change(o.id, null, "Status cleared")} className="text-muted-foreground">Clear status</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                  {!done && <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">To answer</span>}
                </div>
                <DeadlineText o={o} className="mt-2 text-xs" />
                {done ? st !== "rejected" && (
                  <div className="mt-2.5" aria-label={`Progress: ${label}`}>
                    <div className="flex items-center">
                      {STEPS.map((s, k) => (
                        <div key={s.v} className={cn("flex items-center", k > 0 && "flex-1")}>
                          {k > 0 && <span className={cn("h-0.5 flex-1 rounded-full", k <= idx ? "bg-teal-deep" : "bg-border")} />}
                          <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", k < idx ? "bg-teal-deep" : k === idx ? (st === "offer" ? "bg-gold ring-4 ring-gold/25" : "bg-teal-deep ring-4 ring-teal-deep/20") : "bg-border")} />
                        </div>
                      ))}
                    </div>
                    <div className="mt-1 flex justify-between text-[10px] font-medium text-muted-foreground">{STEPS.map((s, k) => <span key={s.v} className={cn(k === idx && "text-foreground")}>{s.l}</span>)}</div>
                  </div>
                ) : (
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <button onClick={() => change(o.id, "applied", "Marked as applied")} className="h-8 rounded-full bg-teal-deep text-xs font-semibold text-primary-foreground">Applied</button>
                    <button disabled={st === "not-yet"} onClick={() => change(o.id, "not-yet", "We'll remind you before it closes")} className="h-8 rounded-full border text-xs font-semibold disabled:opacity-50">{st === "not-yet" ? "Reminding you" : "Not yet"}</button>
                  </div>
                )}
              </div>
            );
}

/** Follow-ups for cards saved or answered in the last 7 days. */
export function FollowUps({ compact, className }: { compact?: boolean; className?: string }) {
  const { saved, savedAt, appStatus } = useStore();
  const [view, setView] = useState<View>("all");
  const search = useSearch({ strict: false }) as { followups?: string };
  const navigate = useNavigate();
  const [lg, setLg] = useState(false);
  useEffect(() => { const m = matchMedia("(min-width: 1024px)"); const f = () => setLg(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  // Desktop and phone panels are both mounted; only the visible one owns the full view.
  const full = search.followups === "1" && !!compact !== lg;
  const setFull = (on: boolean) => navigate({ to: ".", search: (p: Record<string, unknown>) => { const n = { ...p }; if (on) n["followups"] = "1"; else delete n["followups"]; return n; }, resetScroll: false } as never);
  const cutoff = Date.now() - 7 * 86400000;
  const dl = (o: Opportunity) => (o.deadline ? +new Date(o.deadline) : Infinity);
  const items = useAllOpportunities().filter((o) => (saved.includes(o.id) && +new Date(savedAt[o.id] ?? 0) >= cutoff) || answered(appStatus[o.id]))
    .sort((a, b) => Number(answered(appStatus[a.id])) - Number(answered(appStatus[b.id])) || dl(a) - dl(b));
  const counts = { all: items.length, todo: items.filter((o) => !answered(appStatus[o.id])).length, applied: items.filter((o) => answered(appStatus[o.id])).length };
  const filtered = items.filter((o) => view === "all" || (view === "applied" ? answered(appStatus[o.id]) : !answered(appStatus[o.id])));
  const max = compact ? 2 : 4;
  const shown = filtered.slice(0, max);
  const change = (id: string, s: AppStatus | null, msg: string) => {
    const prev = appStatus[id] ?? null;
    actions.setStatus([id], s);
    toast.success(msg, { action: { label: "Undo", onClick: () => actions.setStatus([id], prev) } });
  };
  const todo = shown.filter((o) => !answered(appStatus[o.id]));
  const prog = shown.filter((o) => answered(appStatus[o.id]));
  const Tabs = (
    <div role="tablist" className="flex gap-1 rounded-full bg-muted p-1">
      {([["all", "All"], ["todo", "To answer"], ["applied", "Applied"]] as const).map(([k, l]) => (
        <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)}
          className={cn("h-7 flex-1 whitespace-nowrap rounded-full px-1.5 text-xs font-semibold transition", view === k ? "bg-card text-foreground shadow-soft" : "text-muted-foreground")}>{l} <span className="tabular opacity-70">{counts[k]}</span></button>
      ))}
    </div>
  );
  const Group = ({ title, list }: { title: string; list: Opportunity[] }) => list.length ? (
    <div>
      <p className="pt-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
      <div className="divide-y">{list.map((o) => <Row key={o.id} o={o} change={change} />)}</div>
    </div>
  ) : null;
  return (
    <section aria-label="Follow ups" className={cn("shimmer-border flex flex-col rounded-[20px] border-2 border-teal-deep/25 bg-card p-4 shadow-lift", className)}>
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent"><ListChecks className="h-5 w-5 text-teal-deep" /></span>
        <div className="min-w-0"><h2 className="font-display text-lg font-bold leading-tight">Follow ups</h2><p className="text-xs text-muted-foreground tabular">{saved.length} saved · {counts.applied} applied</p></div>
        {counts.todo > 0 && <span className="ml-auto shrink-0 rounded-full bg-coral px-2.5 py-1 text-xs font-bold text-coral-foreground tabular">{counts.todo} to answer</span>}
      </div>
      {counts.todo > 0 && <p className="mt-2 text-sm text-muted-foreground">Your answers personalise every other card for you.</p>}
      <div className="mt-3">{Tabs}</div>
      {shown.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">{items.length ? "Nothing here." : "Nothing to follow up. Save a card to track it here."}</p> : (
        <div className="divide-y"><Group title="To answer" list={todo} /><Group title="In progress" list={prog} /></div>
      )}
      {filtered.length > max && <button onClick={() => setFull(true)} className="mt-2 h-10 rounded-full bg-accent text-sm font-semibold text-teal-deep">See all {filtered.length} follow ups</button>}
      {full && createPortal(<FullView tabs={Tabs} list={filtered} change={change} onClose={() => setFull(false)} />, document.body)}
    </section>
  );
}

function FullView({ tabs, list, change, onClose }: { tabs: ReactNode; list: Opportunity[]; change: (id: string, s: AppStatus | null, msg: string) => void; onClose: () => void }) {
  const xRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    xRef.current?.focus();
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", esc); };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="All follow ups" className="fixed inset-0 z-50 overflow-y-auto bg-background">
      <div className="sticky top-0 z-10 flex h-16 items-center gap-3 bg-hero px-4 text-primary-foreground shadow-soft sm:px-6">
        <h2 className="font-display text-xl font-bold">Follow ups</h2>
        <button ref={xRef} aria-label="Close" onClick={onClose} className="ml-auto grid h-10 w-10 place-items-center rounded-full hover:bg-primary-foreground/20"><X className="h-5 w-5" /></button>
      </div>
      <div className="mx-auto max-w-[1600px] space-y-4 p-4 pb-28 sm:p-6">
        <div className="max-w-md">{tabs}</div>
        {list.length === 0 ? <p className="text-sm text-muted-foreground">Nothing here.</p> :
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{list.map((o) => <Row key={o.id} o={o} boxed change={change} />)}</div>}
      </div>
    </div>
  );
}
