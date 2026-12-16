import { useRef, useState } from "react";
import { useStudentNotices } from "@/lib/notices";
import { Bell, CalendarClock, Flame, Lightbulb } from "lucide-react";
import { isPrize, type Opportunity } from "@/lib/data";
import { noticesStore } from "@/lib/demo-stores";
import { actions, useStore } from "@/lib/store";
import { streak } from "@/lib/profile";
import { cn } from "@/lib/utils";

const TIPS = [
  "Apply two days before the deadline. Portals slow down on the last night.",
  "Save anything you might do. We'll remind you before it closes.",
  "Hackathons with a prize count as experience on your resume.",
];

/** Soft teal glass card under the profile card: swipeable slides with dots. */
export function InfoSpace({ list, weekCount }: { list: Opportunity[]; weekCount: number }) {
  const { appStatus, visitDays } = useStore();
  const notices = useStudentNotices();
  const [i, setI] = useState(0);
  const x0 = useRef<number | null>(null);
  const applied = Object.values(appStatus).filter((v) => v === "applied").length;
  const prizes = list.filter(isPrize).length;
  const days = streak(visitDays ?? []);
  const latest = [...notices].sort((a, b) => +new Date(b.at) - +new Date(a.at))[0];
  const tip = TIPS[new Date().getDate() % TIPS.length]!;
  const week = Array.from({ length: 7 }, (_, k) => new Date(Date.now() + 19800000 - (6 - k) * 86400000).toISOString().slice(0, 10));

  const slides = [
    { key: "week", icon: CalendarClock, title: "This week for you", body: (
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat n={weekCount} l="Closing" /><Stat n={applied} l="Applied" /><Stat n={prizes} l="Prizes" gold />
      </div>) },
    { key: "streak", icon: Flame, title: days > 1 ? `${days} days in a row` : "Start a streak", body: (
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">Check in daily so nothing closes without you.</p>
        <div className="flex gap-1.5">{week.map((d) => <span key={d} className={cn("h-2.5 flex-1 rounded-full", (visitDays ?? []).includes(d) ? "bg-teal-deep" : "bg-navy/10")} />)}</div>
      </div>) },
    ...(latest ? [{ key: "notice", icon: Bell, title: "Latest notice", body: (
      <div className="space-y-1">
        <p className="text-sm font-semibold">{latest.title}</p>
        <p className="line-clamp-2 text-sm text-muted-foreground">{latest.body}</p>
        <button onClick={() => actions.setNoticeOpen(true)} className="text-sm font-semibold text-teal-deep">Open board</button>
      </div>) }] : []),
    { key: "tip", icon: Lightbulb, title: "Tip of the week", body: <p className="text-sm text-muted-foreground">{tip}</p> },
  ];
  const cur = slides[Math.min(i, slides.length - 1)]!;
  const go = (d: number) => setI((v) => (v + d + slides.length) % slides.length);

  return (
    <section aria-label="For you" className="rounded-[20px] border bg-accent/70 p-5 backdrop-blur-xl"
      onTouchStart={(e) => (x0.current = e.touches[0]!.clientX)}
      onTouchEnd={(e) => { if (x0.current === null) return; const dx = e.changedTouches[0]!.clientX - x0.current; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); x0.current = null; }}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold"><cur.icon className="h-4 w-4 text-teal-deep" />{cur.title}</h2>
        <button aria-label="Next" onClick={() => go(1)} className="grid h-8 w-8 place-items-center rounded-full bg-card text-teal-deep">›</button>
      </div>
      <div className="min-h-[92px]">{cur.body}</div>
      <div className="mt-3 flex justify-center gap-1.5">
        {slides.map((s, k) => <button key={s.key} aria-label={`Slide ${k + 1}`} onClick={() => setI(k)} className={cn("h-1.5 rounded-full transition-all", k === i ? "w-5 bg-teal-deep" : "w-1.5 bg-navy/20")} />)}
      </div>
    </section>
  );
}

function Stat({ n, l, gold }: { n: number; l: string; gold?: boolean }) {
  return <div className="rounded-xl bg-card p-2.5"><p className={cn("font-display text-2xl font-bold tabular", gold && "text-gold-foreground")}>{n}</p><p className={cn("text-xs text-muted-foreground", gold && "font-semibold")}>{l}</p></div>;
}
