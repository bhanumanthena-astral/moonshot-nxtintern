/**
 * Skills to add and Missed, but coming back. Taken off Home on 14 Dec 2026 to work on later;
 * nothing renders these yet. Their logic lives in src/lib/skill-gaps.ts and src/lib/missed.ts.
 */
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BookOpen, CalendarClock, Check, ChevronDown, ExternalLink, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { OrgAvatar } from "@/components/OpportunityCard";
import { useStudentFacts } from "@/components/OpportunityDetails";
import { EMPTY_FILTERS, matches, type Opportunity } from "@/lib/data";
import { skillsStore } from "@/lib/demo-stores";
import { closedAgo, missedForStudent } from "@/lib/missed";
import { gapLine, skillGaps } from "@/lib/skill-gaps";
import { actions, getState, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const CARD = "rounded-2xl border bg-card p-4 shadow-soft";

/** Skills that would complete the most listings open to the student, each with one free resource. */
export function SkillGapCard({ all, className }: { all: Opportunity[]; className?: string }) {
  const sf = useStudentFacts();
  const { saved, appStatus } = useStore();
  const library = skillsStore.use();
  const [open, setOpen] = useState<string | null>(null);
  const gaps = useMemo(() => {
    if (!sf) return [];
    const mine = all.filter((o) => matches(o, { ...EMPTY_FILTERS, year: sf.student.year, branch: sf.student.branch }));
    return skillGaps(mine, sf.facts, { saved, appStatus, library }).slice(0, 3);
  }, [all, sf, saved, appStatus, library]);
  if (!sf || !gaps.length) return null;
  const know = (skill: string) => {
    const before = getState().story?.skills ?? [];
    actions.addSkill(skill);
    toast.success(`Added ${skill} to My Story`, { action: { label: "Undo", onClick: () => { const st = getState().story; if (st) actions.setStory({ ...st, skills: before }); } } });
  };
  return (
    <section aria-labelledby="gaps-h" className={cn(CARD, className)}>
      <h2 id="gaps-h" className="flex items-center gap-2 font-display text-base font-bold"><Lightbulb className="h-4 w-4 text-teal-deep" />Skills to add</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">From the skills listings open to you ask for.</p>
      <ul className="mt-3 space-y-3">
        {gaps.map((g) => (
          <li key={g.skill} className="rounded-xl border p-3">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-semibold">{g.skill}</p>
              {g.completes.length > 0 && <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-teal-deep tabular">+{g.completes.length}</span>}
            </div>
            <button onClick={() => setOpen(open === g.skill ? null : g.skill)} className="mt-0.5 flex items-center gap-1 text-left text-sm text-muted-foreground hover:text-foreground" aria-expanded={open === g.skill}>
              {gapLine(g)}<ChevronDown className={cn("h-3.5 w-3.5 shrink-0 transition", open === g.skill && "rotate-180")} />
            </button>
            {open === g.skill && (
              <ul className="mt-1.5 space-y-1 border-l-2 border-accent pl-2.5">
                {(g.completes.length ? g.completes : g.neededBy).map((o) => <li key={o.id}><Link to="/opportunities/$id" params={{ id: o.id }} className="text-[13px] font-medium text-teal-deep hover:underline">{o.title} · {o.company}</Link></li>)}
              </ul>
            )}
            {g.resource && <a href={g.resource.url} target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center gap-1.5 text-[13px] font-medium hover:text-teal-deep"><BookOpen className="h-3.5 w-3.5 shrink-0 text-teal-deep" /><span className="truncate">Free: {g.resource.title}</span><ExternalLink className="h-3 w-3 shrink-0" /></a>}
            <button onClick={() => know(g.skill)} className="mt-2 inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs font-semibold hover:border-teal-deep hover:text-teal-deep"><Check className="h-3.5 w-3.5" />I know this</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Listings that closed before the student applied, and when the repeating ones usually open again. */
export function MissedCard({ all, className }: { all: Opportunity[]; className?: string }) {
  const { student, saved, appStatus, followed } = useStore();
  const [more, setMore] = useState(false);
  const items = useMemo(() => (student ? missedForStudent(all, student, { saved, appStatus }) : []), [all, student, saved, appStatus]);
  if (!items.length) return null;
  const shown = more ? items : items.slice(0, 3);
  return (
    <section aria-labelledby="missed-h" className={cn(CARD, className)}>
      <h2 id="missed-h" className="flex items-center gap-2 font-display text-base font-bold"><CalendarClock className="h-4 w-4 text-teal-deep" />Missed, but coming back</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">Closed before you applied. Get ready for the next round.</p>
      <ul className="mt-3 divide-y">
        {shown.map(({ o, closedDaysAgo, nextLabel, similar }) => {
          const on = followed.includes(o.company);
          return (
            <li key={o.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-start gap-2.5">
                <OrgAvatar name={o.company} />
                <div className="min-w-0 flex-1">
                  <Link to="/opportunities/$id" params={{ id: o.id }} className="line-clamp-2 text-sm font-semibold leading-snug hover:text-teal-deep">{o.title}</Link>
                  <p className="text-xs text-muted-foreground">{closedAgo(closedDaysAgo)}</p>
                </div>
              </div>
              {nextLabel ? (
                <>
                  <p className="mt-2 rounded-lg bg-accent px-2.5 py-1.5 text-[13px] font-medium text-teal-deep">Usually opens again around {nextLabel}</p>
                  <div className="mt-2 flex gap-2">
                    <button onClick={() => { actions.toggleFollow(o.company); toast(on ? `Stopped following ${o.company}` : `Following ${o.company}. We'll tell you when it opens.`); }} className={cn("h-8 flex-1 rounded-full border px-3 text-xs font-semibold", on ? "border-teal-deep bg-accent text-teal-deep" : "hover:border-navy")}>{on ? "Following" : "Remind me"}</button>
                    <Link to="/opportunities/$id" params={{ id: o.id }} hash="eligibility" className="inline-flex h-8 flex-1 items-center justify-center rounded-full bg-navy px-3 text-xs font-semibold text-primary-foreground">Get ready</Link>
                  </div>
                </>
              ) : similar ? (
                <p className="mt-2 text-[13px] text-muted-foreground">Not known to repeat. Similar, open now: <Link to="/opportunities/$id" params={{ id: similar.id }} className="font-semibold text-teal-deep hover:underline">{similar.title}</Link></p>
              ) : <p className="mt-2 text-[13px] text-muted-foreground">Not known to repeat.</p>}
            </li>
          );
        })}
      </ul>
      {items.length > 3 && <button onClick={() => setMore(!more)} className="mt-2 text-sm font-semibold text-teal-deep">{more ? "Show fewer" : `Show ${items.length - 3} more`}</button>}
    </section>
  );
}
