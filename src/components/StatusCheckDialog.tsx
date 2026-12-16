import { useEffect, useMemo, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { OrgAvatar } from "@/components/OpportunityCard";
import { useAllOpportunities } from "@/lib/live-opps";
import { actions, getState, useStore, type AppStatus } from "@/lib/store";
import { homeBuild } from "@/lib/home-build";
import { STATUS_CHECK_LOCK_SECS, canDismiss, statusCheckItems } from "@/lib/status-check";
import { cn } from "@/lib/utils";
import { deadlineLabel } from "@/lib/data";
import { Check, ListChecks } from "lucide-react";

const TONE: Record<string, { dot: string; on: string }> = {
  applied: { dot: "bg-teal-deep", on: "border-teal-deep bg-teal-deep text-primary-foreground" },
  "not-yet": { dot: "bg-border", on: "border-navy bg-secondary text-navy" },
  shortlisted: { dot: "bg-navy", on: "border-navy bg-navy text-primary-foreground" },
  interview: { dot: "bg-navy", on: "border-navy bg-navy text-primary-foreground" },
  offer: { dot: "bg-gold", on: "border-gold bg-gold text-gold-foreground" },
  rejected: { dot: "bg-col-grey", on: "border-col-grey bg-col-grey text-primary-foreground" },
};

const CHOICES: { v: AppStatus; l: string }[] = [
  { v: "applied", l: "Applied" }, { v: "not-yet", l: "Not yet" }, { v: "shortlisted", l: "Shortlisted" },
  { v: "interview", l: "Interview" }, { v: "offer", l: "Offer" }, { v: "rejected", l: "Not selected" },
];

/** Opens once after each sign-in (after the Home build-up) asking for status updates; can't be closed for 5 seconds. */
export function StatusCheckDialog({ delayMs }: { delayMs: number }) {
  const { appStatus } = useStore();
  const all = useAllOpportunities();
  const allRef = useRef(all); allRef.current = all;
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [items, setItems] = useState<string[]>([]);
  const [answered, setAnswered] = useState<Record<string, AppStatus>>({});
  const [editing, setEditing] = useState<string | null>(null);

  useEffect(() => {
    if (!homeBuild.checkDue()) return;
    const t = setTimeout(() => {
      homeBuild.checkDone();
      const st = getState(); const list = statusCheckItems(allRef.current, st.saved, st.savedAt, st.appStatus);
      if (!list.length) return;
      setItems(list.map((o) => o.id)); setOpenedAt(Date.now()); setNow(Date.now()); setOpen(true);
    }, delayMs);
    return () => clearTimeout(t);
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (!open) return; const i = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(i); }, [open]);

  const byId = useMemo(() => new Map(all.map((o) => [o.id, o])), [all]);
  const dismissable = canDismiss(openedAt, now);
  const left = Math.max(0, Math.ceil(STATUS_CHECK_LOCK_SECS - (now - openedAt) / 1000));
  const pick = (id: string, v: AppStatus) => {
    actions.setStatus([id], v);
    const next = { ...answered, [id]: v }; setAnswered(next); setEditing(null);
    if (items.every((x) => next[x])) setTimeout(() => setOpen(false), 600);
  };
  const done = items.filter((x) => answered[x]).length;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && dismissable) setOpen(false); }}>
      <DialogContent className={cn("max-h-[90vh] w-[calc(100vw-1.5rem)] grid-cols-[minmax(0,1fr)] gap-0 overflow-y-auto overflow-x-hidden p-0 sm:max-w-lg [&>button:last-child]:text-primary-foreground", !dismissable && "[&>button:last-child]:hidden")}
        onEscapeKeyDown={(e) => !dismissable && e.preventDefault()} onPointerDownOutside={(e) => !dismissable && e.preventDefault()} onInteractOutside={(e) => !dismissable && e.preventDefault()}>
        <div className="bg-hero px-6 pb-5 pt-6 text-primary-foreground">
          <span className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-primary-foreground/15 ring-1 ring-primary-foreground/25"><ListChecks className="h-6 w-6" /></span>
          <DialogTitle className="font-display text-2xl leading-tight">Quick check: where are these?</DialogTitle>
          <DialogDescription className="mt-1.5 text-[15px] text-primary-foreground/85">
            <span className="font-semibold text-primary-foreground">Updating your status is the most important step.</span> It's how we personalise every card and recommendation for you.
          </DialogDescription>
          <div className="mt-4 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-primary-foreground/20"><div className="h-full rounded-full bg-teal-bright transition-all duration-500" style={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }} /></div>
            <span className="shrink-0 text-sm font-semibold tabular">{done} of {items.length} updated</span>
          </div>
        </div>
        <ul className="space-y-3 p-5">
          {items.map((id) => { const o = byId.get(id); if (!o) return null; const cur = answered[id] ?? appStatus[id]; const d = deadlineLabel(o);
            const compact = answered[id] && editing !== id;
            return (
              <li key={id} className={cn("rounded-2xl border bg-card p-3.5 shadow-soft transition", answered[id] && "border-teal-deep/40")}>
                <div className="flex items-center gap-3">
                  <OrgAvatar name={o.company} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">{o.title}</p>
                    <p className={cn("truncate text-sm", compact ? "text-muted-foreground" : d.urgency === "now" ? "font-semibold text-coral-deep" : "text-muted-foreground")}>{compact ? o.company : `${o.company} · ${d.text}`}</p>
                  </div>
                  {compact && <>
                    <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-sm font-semibold text-teal-deep"><Check className="h-4 w-4" />{CHOICES.find((c) => c.v === answered[id])?.l}</span>
                    <button onClick={() => setEditing(id)} className="h-9 shrink-0 px-1 text-sm font-semibold text-teal-deep underline-offset-2 hover:underline">Change</button>
                  </>}
                </div>
                {!compact && <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{CHOICES.map((c) => { const on = cur === c.v;
                  return (
                    <button key={c.v} onClick={() => pick(id, c.v)} className={cn("flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 text-sm font-semibold transition", on ? TONE[c.v]!.on : "bg-card hover:border-navy/40 hover:bg-secondary/60")}>
                      <span className={cn("h-2 w-2 shrink-0 rounded-full", on ? "bg-primary-foreground/80" : TONE[c.v]!.dot, on && c.v === "offer" && "bg-gold-foreground/70", on && c.v === "not-yet" && "bg-navy")} />
                      <span className="truncate">{c.l}</span>
                    </button>
                  ); })}</div>}
              </li>
            ); })}
        </ul>
        <div className="flex min-h-[72px] items-center justify-between gap-3 border-t px-5 py-4">
          <p className="text-sm text-muted-foreground">Takes under a minute.</p>
          {dismissable
            ? <Button onClick={() => setOpen(false)} className="h-11 rounded-full px-6">Go to Home</Button>
            : <span className="flex h-11 items-center gap-2 text-sm text-muted-foreground" aria-live="polite"><span className="relative grid h-8 w-8 place-items-center rounded-full text-xs font-bold tabular" style={{ background: `conic-gradient(var(--color-primary) ${(1 - left / STATUS_CHECK_LOCK_SECS) * 360}deg, var(--color-secondary) 0)` }}><span className="grid h-6 w-6 place-items-center rounded-full bg-card">{left}</span></span>You can close in {left}s</span>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
