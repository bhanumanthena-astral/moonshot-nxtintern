import { BadgeCheck, Check, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { KIND_LABEL, materialsFor, type Material, type MaterialMatch } from "@/lib/materials";
import { materialsStore, skillsStore } from "@/lib/demo-stores";
import type { Opportunity } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { MaterialCover } from "./MaterialViewer";

/** Materials that fit a listing, from the Super Admin's library. */
export function usePrepMaterials(o: Opportunity): MaterialMatch[] {
  const all = materialsStore.use();
  const library = skillsStore.use();
  return materialsFor(o, all, library);
}

const DAY = 86400000;
const when = (iso: string) => { const d = Math.floor((Date.now() - +new Date(iso)) / DAY); return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`; };

export function PrepMaterials({ matches, open }: { matches: MaterialMatch[]; open: (m: Material) => void }) {
  const { matProgress } = useStore();
  const done = matches.filter((x) => matProgress?.[x.m.id]?.done).length;
  if (!matches.length) return null;
  return (
    <section id="materials" className="scroll-mt-32">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-bold">Prep materials</h2>
          <p className="text-sm text-muted-foreground">Interactive lessons and cheat sheets picked by our team. They open right here.</p>
        </div>
        <span className="flex items-center gap-2 text-sm font-semibold"><span className="h-2 w-24 overflow-hidden rounded-full bg-secondary"><span className="block h-full rounded-full bg-teal-deep transition-all" style={{ width: `${(done / matches.length) * 100}%` }} /></span>{done} of {matches.length} done</span>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {matches.map(({ m, why, pinned }) => {
          const p = matProgress?.[m.id];
          const fresh = Date.now() - +new Date(m.addedAt) < 7 * DAY;
          return (
            <li key={m.id}>
              <article className={cn("group flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift", p?.done && "border-teal-deep/40")}>
                <button onClick={() => open(m)} className="text-left" aria-label={`Open ${m.title}`}><MaterialCover m={m} className="h-28" /></button>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                    {p?.done ? <span className="flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-teal-deep"><Check className="h-3.5 w-3.5" />Done</span>
                      : p?.opened ? <span className="flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-muted-foreground"><Clock className="h-3.5 w-3.5" />Opened {when(p.opened)}</span>
                      : fresh ? <span className="rounded-full bg-gold/25 px-2 py-0.5">New</span> : null}
                    <span className={cn("flex items-center gap-1 rounded-full px-2 py-0.5", pinned ? "bg-navy/10 text-navy" : "bg-secondary text-muted-foreground")}>{pinned && <BadgeCheck className="h-3.5 w-3.5" />}{why}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold leading-snug">{m.title}</h3>
                  <p className="line-clamp-3 text-sm text-muted-foreground">{m.summary}</p>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                    <span className="text-xs text-muted-foreground">{KIND_LABEL[m.kind]} · {m.minutes} min</span>
                    <Button size="sm" className={cn("rounded-full", p?.done ? "" : "bg-teal-deep")} variant={p?.done ? "outline" : "default"} onClick={() => open(m)}>{p?.done ? "Open again" : p?.opened ? "Continue" : "Open"}</Button>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
