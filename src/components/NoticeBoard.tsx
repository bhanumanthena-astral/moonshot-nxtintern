import { Link } from "@tanstack/react-router";
import { useStudentNotices } from "@/lib/notices";
import { useEffect, useRef, useState } from "react";
import { effectiveMode, nextIndex, prevIndex, SLIDE_MS, type CarouselMode } from "@/lib/notice-carousel";
import { Bell, Briefcase, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Megaphone, Minus, Siren, X } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { noticesStore, type Notice, type NoticeKind } from "@/lib/demo-stores";
import { actions, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const KINDS: { k: NoticeKind; icon: typeof Bell }[] = [
  { k: "Urgent", icon: Siren }, { k: "Internships", icon: Briefcase }, { k: "Events", icon: CalendarDays }, { k: "General", icon: Megaphone },
];
const ago = (iso: string) => {
  const h = Math.round((Date.now() - +new Date(iso)) / 3600000);
  return h < 1 ? "Just now" : h < 24 ? `${h} hour${h > 1 ? "s" : ""} ago` : `${Math.round(h / 24)} day${Math.round(h / 24) > 1 ? "s" : ""} ago`;
};
const sorted = (l: Notice[]) => [...l].sort((a, b) => Number(!!b.pinned || b.kind === "Urgent") - Number(!!a.pinned || a.kind === "Urgent") || +new Date(b.at) - +new Date(a.at));

function NoticeList({ kind, setKind }: { kind: NoticeKind | "All"; setKind: (k: NoticeKind | "All") => void }) {
  const notices = useStudentNotices();
  const { noticeRead } = useStore();
  const list = sorted(notices.filter((n) => kind === "All" || n.kind === kind));
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap gap-1.5 px-4 pb-3">
        {(["All", ...KINDS.map((x) => x.k)] as const).map((k) => (
          <button key={k} onClick={() => setKind(k)} className={cn("h-8 rounded-full border px-3 text-xs font-medium", kind === k ? "border-teal-deep bg-accent text-accent-foreground" : "text-muted-foreground")}>{k}</button>
        ))}
      </div>
      <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 pb-4">
        {list.length === 0 && <li className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">No notices here yet.</li>}
        {list.map((n) => {
          const unread = !noticeRead.includes(n.id);
          return (
            <li key={n.id} onClick={() => actions.readNotice(n.id)} className={cn("relative rounded-xl border bg-card p-3 shadow-soft", n.kind === "Urgent" && "border-coral-deep/40")}>
              <div className="flex items-center gap-2 text-xs">
                <span className={cn("rounded-full px-2 py-0.5 font-semibold", n.kind === "Urgent" ? "bg-coral-deep/10 text-coral-deep" : "bg-secondary text-muted-foreground")}>{n.kind}</span>
                <span className="text-muted-foreground">{ago(n.at)}</span>
                {unread && <span className="ml-auto h-2 w-2 rounded-full bg-teal-deep" aria-label="Unread" />}
              </div>
              <p className="mt-1.5 text-sm font-semibold leading-snug">{n.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>
              {n.opportunityId && <Link to="/opportunities/$id" params={{ id: n.opportunityId }} className="mt-1.5 inline-flex items-center gap-0.5 text-sm font-medium text-teal-deep">View opportunity <ChevronRight className="h-4 w-4" /></Link>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function useUnread() {
  const notices = useStudentNotices();
  const { noticeRead } = useStore();
  const u = notices.filter((n) => !noticeRead.includes(n.id));
  return { total: u.length, by: (k: NoticeKind) => u.filter((n) => n.kind === k).length };
}

const MODE_KEY = "ni-notice-carousel";
const KIND_ICON = Object.fromEntries(KINDS.map((x) => [x.k, x.icon])) as Record<NoticeKind, typeof Bell>;

/** Rolling notice carousel on Home: 5s per notice, loops, dots to jump, minimise or close. */
export function NoticeCarousel() {
  const list = sorted(useStudentNotices());
  const n = list.length;
  const newest = [...list].sort((a, b) => +new Date(b.at) - +new Date(a.at))[0]?.id ?? null;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [state, setState] = useState<{ mode: CarouselMode; at: string | null }>({ mode: "open", at: null });
  const [reduced, setReduced] = useState(false);
  const touchX = useRef<number | null>(null);
  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem(MODE_KEY) || "null"); if (v?.mode) setState(v); } catch { /* ignore */ }
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const vis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, []);
  const save = (mode: CarouselMode) => { const v = { mode, at: newest }; setState(v); localStorage.setItem(MODE_KEY, JSON.stringify(v)); };
  const mode = effectiveMode(state.mode, state.at, newest);
  const idx = n ? i % n : 0;
  const cur = list[idx];
  useEffect(() => { if (cur && mode === "open") actions.readNotice(cur.id); }, [cur?.id, mode]);
  useEffect(() => {
    if (mode !== "open" || paused || reduced || n < 2) return;
    const t = setTimeout(() => setI((x) => nextIndex(x % n, n)), SLIDE_MS);
    return () => clearTimeout(t);
  }, [idx, mode, paused, reduced, n]);
  if (!n || !cur) return null;
  if (mode === "closed") return (
    <button onClick={() => save("open")} className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-deep"><Megaphone className="h-4 w-4" /> Show notices ({n})</button>
  );
  if (mode === "min") return (
    <div className="flex items-center gap-3 rounded-full border bg-card/80 px-3 py-1.5 shadow-soft">
      <Megaphone className="h-4 w-4 shrink-0 text-teal-deep" />
      <p className="min-w-0 flex-1 truncate text-sm"><span className="font-semibold">{n} notice{n > 1 ? "s" : ""}</span><span className="text-muted-foreground"> · Latest: {list.find((x) => x.id === newest)?.title}</span></p>
      <button aria-label="Expand notices" onClick={() => save("open")} className="grid h-8 w-8 place-items-center rounded-full hover:bg-secondary"><ChevronDown className="h-4 w-4" /></button>
      <button aria-label="Close notices" onClick={() => save("closed")} className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-secondary"><X className="h-4 w-4" /></button>
    </div>
  );
  const Icon = KIND_ICON[cur.kind];
  const urgent = cur.kind === "Urgent";
  const fill = urgent ? "bg-coral-deep" : "bg-teal-deep";
  const iconBtn = "grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";
  const dots = n > 1 && (
    <div className="flex shrink-0 items-center gap-1">
      <button aria-label="Previous notice" onClick={() => setI(prevIndex(idx, n))} className={cn(iconBtn, "hidden sm:grid")}><ChevronLeft className="h-4 w-4" /></button>
      {list.map((x, k) => {
        const active = k === idx;
        return (
          <button key={x.id} aria-label={`Go to notice ${k + 1}`} aria-current={active} onClick={() => setI(k)}
            className={cn("grid h-6 place-items-center rounded-full transition-all", active ? "w-7" : "w-3.5")}>
            {active ? (
              <span className="relative block h-1.5 w-6 overflow-hidden rounded-full bg-muted-foreground/20">
                {reduced
                  ? <span className={cn("absolute inset-y-0 left-0 w-full rounded-full", fill)} />
                  : <span key={`${cur.id}-${paused}`} className={cn("absolute inset-y-0 left-0 rounded-full", fill)}
                      style={{ animation: `notice-fill ${SLIDE_MS}ms linear forwards`, animationPlayState: paused ? "paused" : "running" }} />}
              </span>
            ) : (
              <span className="block h-1.5 w-1.5 rounded-full bg-muted-foreground/30 transition-colors hover:bg-muted-foreground/60" />
            )}
          </button>
        );
      })}
      <button aria-label="Next notice" onClick={() => setI(nextIndex(idx, n))} className={cn(iconBtn, "hidden sm:grid")}><ChevronRight className="h-4 w-4" /></button>
      <span className="ml-1 text-xs font-semibold tabular-nums text-muted-foreground">{idx + 1}/{n}</span>
    </div>
  );
  return (
    <section aria-roledescription="carousel" aria-label="Notices"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => { touchX.current = (e.touches[0]?.clientX ?? 0); setPaused(true); }}
      onTouchEnd={(e) => { const s = touchX.current; touchX.current = null; setPaused(false); if (s == null) return; const d = (e.changedTouches[0]?.clientX ?? s) - s; if (Math.abs(d) > 40) setI(d < 0 ? nextIndex(idx, n) : prevIndex(idx, n)); }}
      className={cn("relative overflow-hidden rounded-xl border shadow-soft", urgent ? "border-coral-deep/30 bg-coral-deep/5" : "bg-card/85")}>
      <div key={cur.id} className="animate-in fade-in slide-in-from-right-2 duration-300">
        <div className="flex items-center gap-2.5 px-3.5 pt-2.5">
          <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full", urgent ? "bg-coral-deep/10 text-coral-deep" : "bg-accent text-teal-deep")}><Icon className="h-4 w-4" /></span>
          <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold", urgent ? "bg-coral-deep/10 text-coral-deep" : "bg-secondary text-muted-foreground")}>{cur.kind}</span>
          <p className="min-w-0 flex-1 truncate text-sm font-semibold">{cur.title}</p>
          <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">{ago(cur.at)}</span>
          <div className="flex shrink-0">
            <button aria-label="Minimise notices" onClick={() => save("min")} className={iconBtn}><Minus className="h-4 w-4" /></button>
            <button aria-label="Close notices" onClick={() => save("closed")} className={iconBtn}><X className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="flex items-center gap-3 px-3.5 pb-2.5 pt-1 pl-[3.75rem]">
          {cur.opportunityId
            ? <Link to="/opportunities/$id" params={{ id: cur.opportunityId }} className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{cur.body} <span className="font-medium text-teal-deep">View ›</span></Link>
            : <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{cur.body}</p>}
          {dots}
        </div>
      </div>
      <style>{"@keyframes notice-fill{from{width:0}to{width:100%}}"}</style>
    </section>
  );
}

/** Header bell: right drawer on laptop, bottom sheet on phone. */
export function NoticeBell() {
  const [kind, setKind] = useState<NoticeKind | "All">("All");
  const unread = useUnread();
  const mobile = useIsMobile();
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button aria-label="Notice board" className="relative grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-secondary">
          <Bell className="h-5 w-5" />
          {unread.total > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-navy px-1 text-[11px] font-bold text-primary-foreground">{unread.total}</span>}
        </button>
      </SheetTrigger>
      <SheetContent side={mobile ? "bottom" : "right"} className={cn("flex flex-col px-0", mobile ? "h-[80vh] rounded-t-2xl" : "w-[380px] sm:max-w-[380px]")}>
        <SheetHeader className="px-4"><SheetTitle className="font-display">Notice board</SheetTitle></SheetHeader>
        <NoticeList kind={kind} setKind={setKind} />
      </SheetContent>
    </Sheet>
  );
}
