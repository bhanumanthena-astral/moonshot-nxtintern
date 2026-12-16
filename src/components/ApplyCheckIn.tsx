import { useState } from "react";
import { useAllOpportunities } from "@/lib/live-opps";
import { CircleHelp } from "lucide-react";
import { toast } from "sonner";
import { actions, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const words = ["zero", "one", "two", "three", "four", "five"];

/** "Last week you picked ... Did you apply?" — items saved in the last 7 days without a status. */
export function ApplyCheckIn({ floating }: { floating?: boolean } = {}) {
  const { saved, savedAt, appStatus } = useStore();
  const [pickOne, setPickOne] = useState(false);
  const cutoff = Date.now() - 7 * 86400000;
  const items = useAllOpportunities().filter((o) => saved.includes(o.id) && !appStatus[o.id] && +new Date(savedAt[o.id] ?? 0) >= cutoff).slice(0, 5);
  if (!items.length) return null;
  const ids = items.map((o) => o.id);
  const answer = (applied: string[]) => {
    const rest = ids.filter((i) => !applied.includes(i));
    actions.setStatus(applied, "applied");
    actions.setStatus(rest, "not-yet");
    setPickOne(false);
    toast.success(applied.length ? `Marked ${applied.length} as applied` : "Noted. We'll remind you before they close.", { action: { label: "Undo", onClick: () => actions.setStatus(ids, null) } });
  };
  const many = items.length > 1;
  const names = items.length === 2 ? `${items[0]!.title} and ${items[1]!.title}` : items.map((o) => o.title).join(", ");
  const btn = "h-11 rounded-full border border-navy px-4 text-sm font-semibold transition";
  return (
    <section aria-label="Did you apply?" className={cn("flex gap-3 lg:items-center", floating ? "z-20 rounded-[18px] bg-navy px-4 py-3 text-primary-foreground shadow-lift lg:sticky lg:bottom-6 [&_.text-muted-foreground]:text-primary-foreground/70 [&_button.bg-card]:border-primary-foreground/40 [&_button.bg-card]:bg-transparent [&_button.bg-card]:text-primary-foreground" : "rounded-[14px] border border-checkin-border bg-checkin px-5 py-4")}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-card text-gold-foreground"><CircleHelp className="h-5 w-5" /></span>
      <div className="flex min-w-0 flex-1 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-[15px] font-semibold">Last week you picked {many ? words[items.length] ?? items.length : "one"}. Did you apply?</p>
          <p className="text-[13px] text-muted-foreground">{names}</p>
        </div>
        {pickOne ? (
          <div className="flex shrink-0 flex-wrap gap-2">
            {items.map((o) => <button key={o.id} className={cn(btn, "bg-card hover:bg-secondary")} onClick={() => answer([o.id])}>{o.title}</button>)}
            <button className="h-10 px-3 text-sm font-medium text-muted-foreground" onClick={() => setPickOne(false)}>Back</button>
          </div>
        ) : (
          <div className="flex shrink-0 flex-wrap gap-2">
            <button className={cn(btn, floating ? "border-teal-bright bg-teal-bright text-navy" : "bg-navy text-primary-foreground")} onClick={() => answer(ids)}>{items.length === 2 ? "Applied to both" : many ? "Applied to all" : "Applied"}</button>
            {many && <button className={cn(btn, "bg-card hover:bg-secondary")} onClick={() => setPickOne(true)}>Just one</button>}
            <button className={cn(btn, "bg-card hover:bg-secondary")} onClick={() => answer([])}>Not yet</button>
          </div>
        )}
      </div>
    </section>
  );
}
