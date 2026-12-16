import { getState } from "@/lib/store";
import { basicsMissing, demoStory } from "@/lib/story";
import { applyGate } from "@/lib/apply-gate";
import { Link } from "@tanstack/react-router";
import { Bookmark, GraduationCap, Target } from "lucide-react";
import { fitsCredit } from "@/lib/credits";
import { useCreditTarget } from "@/lib/credit-fit";
import { toast } from "sonner";
import { deadlineLabel, eligibilityLabel, initials, isNew, isPrize, type Opportunity } from "@/lib/data";
import { actions, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function StatusTag({ status }: { status: Opportunity["status"] }) {
  const cls = status === "Open now" ? "bg-accent text-accent-foreground" : status === "Opening soon" ? "bg-secondary text-foreground" : "bg-muted text-muted-foreground";
  return <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", cls)}>{status}</span>;
}

export function OrgAvatar({ name, size = "sm" }: { name: string; size?: "sm" | "lg" }) {
  return <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-md bg-secondary font-display font-bold text-navy", size === "sm" ? "h-7 w-7 text-[11px]" : "h-12 w-12 text-base")}>{initials(name)}</span>;
}

export function PrizeChip({ children }: { children: string }) {
  return <span className="rounded-md bg-gold px-1.5 py-0.5 font-semibold text-gold-foreground">{children}</span>;
}

export function DeadlineText({ o, className }: { o: Opportunity; className?: string }) {
  const d = deadlineLabel(o);
  return (
    <span className={cn("tabular inline-flex items-center gap-1.5 text-sm font-semibold", d.urgency === "now" ? "text-coral-deep" : d.urgency === "closed" ? "text-muted-foreground" : "text-foreground", className)}>
      {(d.urgency === "now" || d.urgency === "soon") && <span aria-hidden className="h-2 w-2 rounded-full bg-coral" />}
      {d.text}
    </span>
  );
}

export function SaveButton({ o, className }: { o: Opportunity; className?: string }) {
  const { saved } = useStore();
  const isSaved = saved.includes(o.id);
  return (
    <button aria-label={isSaved ? "Remove from saved" : "Save"} aria-pressed={isSaved}
      onClick={() => {
        actions.toggleSave(o.id);
        if (isSaved) toast("Removed from Saved", { action: { label: "Undo", onClick: () => actions.toggleSave(o.id) } });
        else toast.success("Saved");
      }}
      className={cn("relative z-10 -m-2 grid h-12 w-12 place-items-center rounded-full text-muted-foreground transition-colors hover:text-teal-deep", className)}>
      <Bookmark className={cn("h-5 w-5", isSaved && "fill-primary text-primary")} />
    </button>
  );
}

/** Logs an Apply click, or blocks it with the "finish your basics" dialog when My Story lacks basics. */
export function applyAndLog(o: Opportunity, e?: { preventDefault: () => void }) {
  const st = getState();
  if (st.student) {
    const missing = basicsMissing(st.story ?? demoStory(st.student), st.student);
    if (missing.length) { e?.preventDefault(); applyGate.show(missing); return; }
  }
  actions.logApply(o.id);
}

/** Six-row card from the design book: type/new/save · org · title · money/mode · eligibility · deadline + action. */
export function OpportunityCard({ o, reason, muted }: { o: Opportunity; reason?: string | undefined; muted?: boolean }) {
  const d = deadlineLabel(o);
  const closed = d.urgency === "closed";
  const soon = o.status === "Opening soon";
  const target = useCreditTarget();
  const credit = !!target && fitsCredit(o, target);
  return (
    <article className={cn("group relative flex h-full flex-col gap-2 rounded-xl border bg-card p-4 shadow-soft transition hover:shadow-lift", (muted || closed) && "opacity-60 grayscale")}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="rounded-full border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">{o.category}</span>
          <StatusChip id={o.id} />
          {isNew(o) && !closed && <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">New</span>}
        </div>
        <SaveButton o={o} />
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground"><OrgAvatar name={o.company} /><span className="truncate">{o.company}</span></div>
      <Link to="/opportunities/$id" params={{ id: o.id }} className="after:absolute after:inset-0 focus-visible:outline-none">
        <h3 className="line-clamp-2 text-[17px] font-semibold leading-snug">{o.title}</h3>
      </Link>
      <div className="flex flex-wrap items-center gap-1.5 text-sm">
        {o.stipend && (isPrize(o) ? <PrizeChip>{o.stipend}</PrizeChip> : <span className="font-semibold">{o.stipend}</span>)}
        {o.stipend && <span className="text-muted-foreground">·</span>}
        <span className="text-muted-foreground">{o.mode === "Remote" ? "Remote" : o.location}</span>
      </div>
      <div className="text-sm text-muted-foreground">{eligibilityLabel(o)}</div>
      {credit && <div title={`Long enough for your college's ${target!.hours}-hour internship credit`} className="flex w-fit items-center gap-1.5 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-teal-deep"><GraduationCap className="h-3.5 w-3.5" />Counts for credit</div>}
      {reason && <div className="flex items-center gap-1.5 text-sm font-medium text-teal-deep"><Target className="h-4 w-4" />{reason}</div>}
      <div className="mt-auto flex items-center justify-between gap-3 border-t pt-3">
        <DeadlineText o={o} />
        {!closed && !soon && (
          <a href={o.applyUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => applyAndLog(o, e)}
            className="relative z-10 inline-flex h-9 shrink-0 items-center rounded-lg bg-coral-deep px-4 text-sm font-semibold text-coral-foreground transition hover:bg-coral-deep/90">
            Apply
          </a>
        )}
      </div>
    </article>
  );
}

export function CardSkeleton() {
  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      {[40, 55, 85, 50, 60].map((w, i) => <div key={i} className="h-3.5 animate-pulse rounded bg-secondary" style={{ width: `${w}%` }} />)}
      <div className="h-9 animate-pulse rounded bg-secondary" />
    </div>
  );
}

function StatusChip({ id }: { id: string }) {
  const st = useStore().appStatus?.[id];
  if (!st) return null;
  return st === "applied"
    ? <span className="rounded-full bg-teal-deep px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">Applied</span>
    : <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">Not applied yet</span>;
}
