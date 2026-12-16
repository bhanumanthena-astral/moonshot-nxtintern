import { CalendarDays, CircleDot, Clock, Layers, Sprout } from "lucide-react";
import { QUICK_FILTERS, type QuickFilter } from "@/lib/data";
import { cn } from "@/lib/utils";

const ICONS = { open: Layers, sunday: CalendarDays, ten: Clock, beginner: Sprout, new: CircleDot } as const;

export function QuickFilterCards({ counts, value, onChange }: { counts: Record<QuickFilter, number>; value: QuickFilter | null; onChange: (k: QuickFilter | null) => void }) {
  return (
    <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0">
      {QUICK_FILTERS.map(({ k, label }) => {
        const Icon = ICONS[k];
        const on = value === k;
        const urgent = k === "sunday" && counts[k] > 0 && !on;
        return (
          <button key={k} aria-pressed={on} onClick={() => onChange(on ? null : k)}
            className={cn("flex min-h-[88px] gap-2 min-w-[9.5rem] shrink-0 snap-start flex-col items-start justify-between rounded-[14px] border px-4 py-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-w-0",
              on ? "border-navy bg-navy text-primary-foreground shadow-lift" : "bg-card hover:-translate-y-0.5 hover:border-navy/30")}>
            <Icon className={cn("h-[18px] w-[18px]", on ? "text-gold" : urgent ? "text-coral-deep" : "text-teal-deep")} />
            <span className="flex w-full flex-col gap-1">
              <span className={cn("font-display text-[28px] font-bold leading-none tabular", urgent && "text-coral-deep")}>{counts[k]}</span>
              <span className={cn("text-[13px] font-medium leading-none", on ? "text-primary-foreground/90" : "text-muted-foreground")}>{label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
