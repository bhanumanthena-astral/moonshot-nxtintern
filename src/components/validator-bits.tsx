import { useEffect, useState } from "react";
import { deadlineLabel, type Opportunity } from "@/lib/data";
import { SEED_NOW } from "@/lib/seed";
import type { Flag } from "@/lib/review";
import { cn } from "@/lib/utils";

/** Stable "now": the seed hour on the server and first paint, the real clock after mount (avoids hydration mismatches). */
export function useNow() {
  const [now, setNow] = useState(SEED_NOW);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(t); }, []);
  return now;
}

export const hoursLeft = (iso: string, now = Date.now()) => Math.round((new Date(iso).getTime() - now) / 3600000);

export function DeadlineChip({ iso, now }: { iso: string; now: number }) {
  const d = deadlineLabel({ status: "Open now", deadline: iso } as Opportunity, now);
  return (
    <span className={cn("inline-flex max-w-full min-w-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-semibold",
      d.urgency === "now" || d.urgency === "closed" ? "bg-coral/10 text-coral-deep" : d.urgency === "soon" ? "bg-gold/25 text-gold-foreground" : "bg-secondary text-foreground")}>
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", d.urgency === "now" || d.urgency === "closed" ? "bg-coral" : d.urgency === "soon" ? "bg-gold" : "bg-teal-deep")} />
      <span className="truncate">{d.urgency === "closed" ? "Expired" : d.text}</span>
    </span>
  );
}

export function ConfidenceRing({ v, size = 40 }: { v: number; size?: number }) {
  const pct = Math.round(v * 100); const r = size / 2 - 4; const c = 2 * Math.PI * r;
  const tone = v < 0.7 ? "text-coral-deep" : v < 0.85 ? "text-gold-foreground" : "text-teal-deep";
  return (
    <span className={cn("relative inline-grid shrink-0 place-items-center", tone)} style={{ width: size, height: size }} title={`AI confidence ${pct}%`}>
      <svg width={size} height={size} className="-rotate-90"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth="3.5" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} /></svg>
      <span className="absolute text-[11px] font-bold tabular-nums">{pct}</span>
    </span>
  );
}
/** Kept for older screens. */
export function Confidence({ v }: { v: number }) {
  return <span className={cn("text-sm font-semibold tabular-nums", v < 0.7 ? "text-coral-deep" : v < 0.85 ? "text-gold-foreground" : "text-teal-deep")}>{Math.round(v * 100)}%</span>;
}

export function CompletenessBar({ done, total, className }: { done: number; total: number; className?: string }) {
  const pct = (done / total) * 100;
  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex items-baseline justify-between gap-2 text-sm"><span className="text-muted-foreground">Details</span><span className="font-semibold tabular-nums">{done} of {total}</span></div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary"><div className={cn("h-full rounded-full", pct === 100 ? "bg-teal-deep" : pct >= 70 ? "bg-primary" : "bg-gold")} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

const FLAG: Record<Flag, { label: string; cls: string }> = {
  duplicate: { label: "Duplicate?", cls: "bg-gold/25 text-gold-foreground" },
  updated: { label: "Updated listing", cls: "bg-accent text-accent-foreground" },
  "no-pay": { label: "Missing pay", cls: "bg-secondary text-muted-foreground" },
  expired: { label: "Expired", cls: "bg-coral/10 text-coral-deep" },
  "low-confidence": { label: "Low confidence", cls: "bg-secondary text-muted-foreground" },
  urgent: { label: "Closing in 48h", cls: "bg-coral/10 text-coral-deep" },
};
export function FlagChip({ f }: { f: Flag }) {
  return <span className={cn("rounded-full px-2.5 py-0.5 text-sm font-medium", FLAG[f].cls)}>{FLAG[f].label}</span>;
}
