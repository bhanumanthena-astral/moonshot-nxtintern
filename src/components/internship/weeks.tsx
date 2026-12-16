import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { entryDateFor, entryProblem, weeksOf, type CreditInternship, type Week } from "@/lib/credits";
import { actions } from "@/lib/store";
import { cn } from "@/lib/utils";

const day = (iso: string) => new Date(`${iso}T00:00:00+05:30`).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
const TONE: Record<Week["state"], string> = {
  logged: "bg-teal-deep",
  missed: "border-2 border-dashed border-coral bg-coral/10",
  current: "border-2 border-dashed border-teal-deep bg-accent",
  future: "bg-secondary",
};
const WORDS: Record<Week["state"], string> = { logged: "logged", missed: "not logged", current: "this week", future: "coming up" };

/** One box per week of the internship: filled when logged, dashed coral when a past week was missed. */
export function WeekStrip({ i, pick, selected, className }: { i: CreditInternship; pick?: ((w: string) => void) | undefined; selected?: string | undefined; className?: string }) {
  const weeks = weeksOf(i);
  return (
    <div className={cn("flex flex-wrap gap-1", className)} role="list" aria-label="Your weeks">
      {weeks.map((w) => {
        const label = `Week ending ${day(w.end)}: ${w.hours ? `${w.hours} hours` : WORDS[w.state]}`;
        const can = !!pick && w.state !== "future";
        const cls = cn("h-5 w-[clamp(14px,4.5vw,22px)] rounded-[5px] transition", TONE[w.state], selected === w.end && "ring-2 ring-navy ring-offset-1", can && "hover:scale-110");
        return can
          ? <button key={w.end} role="listitem" type="button" title={label} aria-label={label} aria-pressed={selected === w.end} onClick={() => pick(w.end)} className={cls} />
          : <span key={w.end} role="listitem" title={label} aria-label={label} className={cls} />;
      })}
    </div>
  );
}

export function WeekLegend() {
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {(["logged", "current", "missed"] as const).map((s) => <span key={s} className="flex items-center gap-1.5"><span className={cn("h-3 w-3 rounded-[3px]", TONE[s])} />{s === "logged" ? "Logged" : s === "current" ? "This week" : "Not logged"}</span>)}
    </p>
  );
}

const IDEAS = ["Built a feature", "Ran experiments", "Wrote the report", "Team review meeting", "Learned a new tool"];

/** Quick weekly log: pick the week, tap the hours, one line on the work. */
export function LogSheet({ i, week, open, onOpenChange }: { i: CreditInternship | undefined; week: string | undefined; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [w, setW] = useState(week);
  const [hours, setHours] = useState<number | null>(null);
  const [other, setOther] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const last = i ? [...i.entries].sort((a, b) => b.date.localeCompare(a.date))[0] : undefined;
  useEffect(() => { if (open) { setW(week); setHours(last?.hours ?? null); setOther(""); setNote(""); setErr(""); } }, [open, week]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!i) return null;
  const already = w ? weeksOf(i).find((x) => x.end === w)?.hours ?? 0 : 0;
  const h = hours ?? (Number(other) || 0);
  const chips = [...new Set([4, 6, 8, 12, ...(last ? [last.hours] : [])])].sort((a, b) => a - b);
  const save = () => {
    if (!w) { setErr("Pick a week first."); return; }
    const e = { date: entryDateFor(i, w), hours: h, note: note.trim() };
    const p = entryProblem(i, e);
    if (p) { setErr(p); return; }
    actions.addCreditEntry(i.id, e);
    toast.success(`Logged ${h} hours for the week ending ${day(w)}`);
    onOpenChange(false);
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-2xl sm:mx-auto sm:max-w-lg sm:rounded-2xl sm:bottom-4">
        <SheetHeader className="text-left">
          <SheetTitle className="font-display text-xl">Log a week</SheetTitle>
          <SheetDescription>{w ? `Week ending ${day(w)}` : "Pick a week"} · {i.org}</SheetDescription>
        </SheetHeader>
        <div className="space-y-5 pt-2">
          <div className="space-y-2">
            <WeekStrip i={i} pick={(x) => { setW(x); setErr(""); }} selected={w} />
            <WeekLegend />
            {already > 0 && <p className="text-xs text-muted-foreground">You've logged {already} hours for this week already. This adds more.</p>}
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Hours</legend>
            <div className="grid grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.5fr)] gap-2">
              {chips.slice(0, 4).map((n) => (
                <button key={n} type="button" aria-pressed={hours === n} onClick={() => { setHours(n); setErr(""); }}
                  className={cn("h-11 rounded-xl border text-sm font-semibold tabular transition-colors", hours === n ? "border-teal-deep bg-accent text-teal-deep ring-1 ring-teal-deep" : "bg-card hover:border-teal-deep")}>{n}</button>
              ))}
              <Input aria-label="Other number of hours" inputMode="numeric" placeholder="Other" value={other} onFocus={() => setHours(null)} onChange={(e) => { setOther(e.target.value.replace(/\D/g, "").slice(0, 2)); setHours(null); setErr(""); }} className={cn("h-11 rounded-xl text-center", hours === null && other && "border-teal-deep ring-1 ring-teal-deep")} />
            </div>
            {last && <p className="text-xs text-muted-foreground">Last week you logged {last.hours} hours.</p>}
          </fieldset>
          <div className="space-y-2">
            <Label htmlFor="log-note" className="text-sm font-semibold">What you did</Label>
            <Textarea id="log-note" rows={2} value={note} onChange={(e) => { setNote(e.target.value); setErr(""); }} placeholder="Final presentation to the lab" />
            <div className="flex flex-wrap gap-1.5">
              {IDEAS.map((t) => <button key={t} type="button" onClick={() => { setNote((n) => (n.trim() ? `${n.trim().replace(/\.$/, "")}; ${t.toLowerCase()}` : t)); setErr(""); }} className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-teal-deep">{t}</button>)}
            </div>
          </div>
          {err && <p role="alert" className="text-sm font-medium text-coral-deep">{err}</p>}
          <Button className="h-11 w-full rounded-xl bg-teal-deep text-base" onClick={save}>{h ? `Save ${h} hours` : "Save hours"}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
