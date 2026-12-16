import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { SaveButton, applyAndLog } from "@/components/OpportunityCard";
import { deadlineLabel, initials, isPrize, type Placed, type Section } from "@/lib/data";
import { cn } from "@/lib/utils";
import { AlertTriangle, CircleCheck, Clock, Info, Users, X } from "lucide-react";
import { createPortal } from "react-dom";

export type ColKey = "picks" | "today" | "week" | "nextWeek" | "later";
const COLS: { k: ColKey; label: string; short: string; cls: string; dot: string }[] = [
  { k: "picks", label: "Recommended", short: "For you", cls: "bg-col-picks", dot: "bg-teal-deep" },
  { k: "today", label: "Closes today", short: "Today", cls: "bg-col-today", dot: "bg-coral-deep" },
  { k: "week", label: "This week", short: "This week", cls: "bg-col-week", dot: "bg-navy" },
  { k: "nextWeek", label: "Next week", short: "Next week", cls: "bg-col-next", dot: "bg-col-blue" },
  { k: "later", label: "Later", short: "Later", cls: "bg-col-later", dot: "bg-col-grey" },
];

/** Maps dashboard sections onto five time-frame columns; each item still appears once. */
export function toColumns(s: Record<Section, Placed[]>, now = Date.now()): Record<ColKey, Placed[]> {
  // New listings sit with the column their deadline belongs to, so "Next week" never holds a January deadline.
  const soon = (p: Placed) => !!p.o.deadline && +new Date(p.o.deadline) - now <= 14 * 86400000;
  return { picks: s.picks, today: s.today, week: s.week, nextWeek: [...s.new.filter(soon), ...s.nextWeek], later: [...s.new.filter((p) => !soon(p)), ...s.later, ...s.soon, ...s.always] };
}

function MiniCard({ p, soon }: { p: Placed; soon?: boolean }) {
  const o = p.o;
  const d = deadlineLabel(o);
  const closed = d.urgency === "closed";
  const [main, sub] = d.text.split(/ · |, /);
  return (
    <article className="group relative flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-start gap-2.5">
        <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-secondary font-display text-xs font-bold text-navy">{initials(o.company)}</span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{o.category}</p>
          <p className="truncate text-[13px] font-medium text-foreground/80">{o.company}</p>
        </div>
        <SaveButton o={o} className="-mr-2 -mt-2 h-9 w-9 shrink-0" />
      </div>
      <Link to="/opportunities/$id" params={{ id: o.id }} className="after:absolute after:inset-0">
        <h3 className="line-clamp-2 min-h-[2lh] text-[15px] font-semibold leading-snug">{o.title}</h3>
      </Link>
      <div className="flex min-w-0 flex-wrap gap-1.5 text-xs">
        {o.stipend && <span className={cn("max-w-full truncate rounded-full px-2.5 py-1 font-semibold", isPrize(o) ? "bg-gold text-gold-foreground" : "bg-secondary text-foreground")}>{o.stipend}</span>}
        <span className="rounded-full bg-secondary px-2.5 py-1 font-medium text-muted-foreground">{o.mode}</span>
      </div>
      {p.reason && <p className="-mt-1 truncate text-xs font-medium text-teal-deep">{p.reason}</p>}
      {!!(p.fit?.label || (soon && p.fit?.minutes) || p.seniors) && (
        <div className="-mt-1 space-y-1 text-xs">
          {p.fit?.label && (
            <p className={cn("flex items-center gap-1 font-medium", p.fit.qualify === "no" ? "text-coral-deep" : p.fit.qualify === "yes" ? "text-teal-deep" : "text-muted-foreground")}>
              {p.fit.qualify === "no" ? <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> : p.fit.qualify === "yes" ? <CircleCheck className="h-3.5 w-3.5 shrink-0" /> : <Info className="h-3.5 w-3.5 shrink-0" />}
              <span className="truncate">{p.fit.label}</span>
            </p>
          )}
          {soon && p.fit?.minutes && <p className="flex items-center gap-1 text-muted-foreground"><Clock className="h-3.5 w-3.5 shrink-0" /><span className="truncate">About {p.fit.minutes} min · {p.fit.ready} of {p.fit.total} answers ready</span></p>}
          {!!p.seniors && <p className="flex items-center gap-1 text-muted-foreground"><Users className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{p.seniors} senior{p.seniors > 1 ? "s" : ""} from your college got in</span></p>}
        </div>
      )}
      <div className="mt-auto flex items-end justify-between gap-2 border-t pt-3">
        <div className="min-w-0 leading-tight tabular">
          <p className={cn("flex items-center gap-1.5 text-sm font-semibold", d.urgency === "now" ? "text-coral-deep" : closed ? "text-muted-foreground" : "text-foreground")}>
            <span aria-hidden className={cn("h-2 w-2 shrink-0 rounded-full", d.urgency === "now" || d.urgency === "soon" ? "bg-coral" : "bg-teal-deep/50")} />
            <span className="truncate">{main === "Closes tomorrow" ? "Tomorrow" : main}</span>
          </p>
          {sub && <p className="mt-0.5 pl-3.5 text-xs text-muted-foreground">{sub}</p>}
        </div>
        {!closed && o.status !== "Opening soon" && (
          <a href={o.applyUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => applyAndLog(o, e)} className="relative z-10 inline-flex h-8 shrink-0 items-center rounded-lg bg-coral-deep px-3.5 text-xs font-semibold text-coral-foreground transition hover:brightness-110">Apply</a>
        )}
      </div>
    </article>
  );
}

export const isColKey = (v: unknown): v is ColKey => COLS.some((c) => c.k === v);

/** Animate the column header growing into the full view where the browser supports it. */
export function withTransition(fn: () => unknown) {
  const d = document as Document & { startViewTransition?: (cb: () => unknown) => unknown };
  if (d.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) d.startViewTransition(fn);
  else fn();
}

function Head({ c, n, onOpen, named }: { c: (typeof COLS)[number]; n: number; onOpen?: () => void; named?: boolean }) {
  return (
    <button type="button" onClick={onOpen} style={named ? { viewTransitionName: `col-${c.k}` } : undefined} className={cn("flex h-10 w-full shrink-0 items-center gap-2 rounded-xl px-3 text-left text-sm font-semibold text-primary-foreground shadow-soft", c.cls)}>
      <span className="truncate">{c.label}</span>
      <span className="ml-auto rounded-full bg-primary-foreground/20 px-2 text-xs tabular">{n}</span>
    </button>
  );
}

const MAX = 6;
const SOON: ColKey[] = ["today", "week"];
function ColList({ k, items, hidden = [], onOpen, c = 0 }: { k: ColKey; items: Placed[]; hidden?: Placed[] | undefined; onOpen: () => void; c?: number }) {
  const [showHidden, setShowHidden] = useState(false);
  const soon = SOON.includes(k);
  const more = hidden.length > 0 && (
    <div className="space-y-3">
      <button onClick={() => setShowHidden(!showHidden)} className="w-full rounded-xl border border-dashed px-3 py-2 text-left text-xs font-medium text-muted-foreground hover:text-foreground">
        {showHidden ? "Hide" : "Show"} {hidden.length} you don't qualify for
      </button>
      {showHidden && hidden.map((p) => <div key={p.o.id} className="opacity-70"><MiniCard p={p} soon={soon} /></div>)}
    </div>
  );
  if (items.length === 0) return <><p style={{ "--c": c, "--i": 1 } as React.CSSProperties} className="build-item rounded-xl border border-dashed p-4 text-sm text-muted-foreground">{k === "today" ? "Nothing closes today." : "Nothing here yet."}</p>{more}</>;
  return (
    <>
      {items.slice(0, MAX).map((p, i) => <div key={p.o.id} className="build-item" style={{ "--c": c, "--i": i + 1 } as React.CSSProperties}><MiniCard p={p} soon={soon} /></div>)}
      {items.length > MAX && <button onClick={onOpen} style={{ "--c": c, "--i": MAX + 1 } as React.CSSProperties} className="build-item h-10 rounded-full bg-accent text-sm font-semibold text-teal-deep">See all {items.length}</button>}
      {more}
    </>
  );
}

function ColumnFullView({ k, items, onClose }: { k: ColKey; items: Placed[]; onClose: () => void }) {
  const c = COLS.find((x) => x.k === k)!;
  const xRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    xRef.current?.focus();
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", esc); };
  }, [onClose]);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={c.label} className="fixed inset-0 z-[60] overflow-y-auto bg-background">
      <div style={{ viewTransitionName: `col-${k}` }} className={cn("sticky top-0 z-10 text-primary-foreground shadow-soft", c.cls)}>
        <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-3 px-4 sm:px-6">
        <h2 className="font-display text-xl font-bold">{c.label}</h2>
        <span className="rounded-full bg-primary-foreground/20 px-2.5 text-sm tabular">{items.length}</span>
        <button ref={xRef} aria-label="Close" onClick={onClose} className="ml-auto grid h-10 w-10 place-items-center rounded-full hover:bg-primary-foreground/20"><X className="h-5 w-5" /></button>
        </div>
      </div>
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-4 p-4 pb-28 sm:grid-cols-2 sm:p-6 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((p) => <MiniCard key={p.o.id} p={p} soon={SOON.includes(k)} />)}
      </div>
    </div>,
    document.body,
  );
}

export function TimeframeBoard({ cols, hidden = {}, open, onOpen }: { cols: Record<ColKey, Placed[]>; hidden?: Partial<Record<ColKey, Placed[]>>; open?: ColKey | undefined; onOpen: (k?: ColKey) => void }) {
  const [tab, setTab] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [hintSeen, setHintSeen] = useState(true);
  useEffect(() => { setHintSeen(localStorage.getItem("ni-swipe-hint") === "1"); }, []);
  const seen = () => { if (!hintSeen) { setHintSeen(true); localStorage.setItem("ni-swipe-hint", "1"); } };
  const go = (k: number) => { const el = ref.current; if (el) el.scrollTo({ left: k * (el.clientWidth - 44), behavior: "smooth" }); };
  return (
    <>
      {/* Laptop/tablet: page scrolls; each column shows a few cards with Show more */}
      <div className="hidden gap-4 overflow-x-auto pb-1 sm:flex">
        {COLS.map((c, ci) => (
          <section key={c.k} aria-label={c.label} className="flex min-w-[220px] flex-1 basis-0 flex-col gap-3">
            <div className="build-item" style={{ "--c": ci, "--i": 0 } as React.CSSProperties}><Head c={c} n={cols[c.k].length} named={open !== c.k} onOpen={() => onOpen(c.k)} /></div>
            <ColList k={c.k} c={ci} items={cols[c.k]} hidden={hidden[c.k]} onOpen={() => onOpen(c.k)} />
          </section>
        ))}
      </div>
      {/* Phone: gradient tabs + peeking columns that swipe sideways */}
      <div className="space-y-3 sm:hidden">
        <div ref={tabsRef} role="tablist" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          {COLS.map((c, k) => (
            <button key={c.k} role="tab" aria-selected={tab === k} onClick={() => go(k)} style={{ "--c": k, "--i": 0 } as React.CSSProperties}
              className={cn("build-item flex h-11 shrink-0 items-center gap-2 rounded-2xl px-4 text-sm font-semibold text-primary-foreground transition-all", c.cls, tab === k ? "shadow-lift" : "opacity-45 saturate-50")}>
              {c.short}<span className="rounded-full bg-primary-foreground/20 px-1.5 text-xs tabular">{cols[c.k].length}</span>
            </button>
          ))}
        </div>
        <div className="flex h-5 items-center justify-between gap-2">
        {!hintSeen && tab < COLS.length - 1 && (
          <p className="flex min-w-0 truncate items-center gap-1.5 text-xs font-medium text-muted-foreground"><span className="inline-block animate-pulse">←</span> Swipe for {COLS[tab + 1]!.label.toLowerCase()} <span className="inline-block animate-pulse">→</span></p>
        )}
        <div className="flex gap-1.5">{COLS.map((c, k) => <button key={c.k} aria-label={c.label} onClick={() => go(k)} className={cn("h-1.5 rounded-full transition-all", k === tab ? "w-5 bg-teal-deep" : "w-1.5 bg-navy/20")} />)}</div>
        </div>
        <div ref={ref} onScroll={(e) => { const el = e.currentTarget; const k = Math.round(el.scrollLeft / (el.clientWidth - 44)); if (k !== tab) { setTab(k); seen(); tabsRef.current?.children[k]?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); } }}
          className="-mx-4 flex items-start snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 [scrollbar-width:none]">
          {COLS.map((c) => (
            <section key={c.k} aria-label={c.label} className="w-[calc(100%-24px)] shrink-0 snap-start space-y-3">
              <ColList k={c.k} items={cols[c.k]} hidden={hidden[c.k]} onOpen={() => onOpen(c.k)} />
            </section>
          ))}
        </div>
      </div>
      {open && <ColumnFullView k={open} items={cols[open]} onClose={() => onOpen(undefined)} />}
    </>
  );
}
