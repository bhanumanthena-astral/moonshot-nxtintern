import { Link } from "@tanstack/react-router";
import { Check, ChevronRight, Circle } from "lucide-react";
import { useStore } from "@/lib/store";
import { demoStory, storyChecks, storyCompleteness, storySections } from "@/lib/story";

function Ring({ pct, size = 64 }: { pct: number; size?: number }) {
  const r = size / 2 - 5, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth={6} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--teal-bright)" strokeWidth={6} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
    </svg>
  );
}

const ord = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;

function useStoryProgress() {
  const st = useStore(); const s = st.student!;
  const story = st.story ?? demoStory(s);
  const pct = storyCompleteness(story, s);
  const next = storyChecks(story, s).find((c) => !c.done);
  return { ...st, s, pct, next, groups: storySections(story, s), alertsOff: !(s.mobile && st.digest.whatsapp) };
}

/** Compact dark navy card: same % and checks as My Story's "Ready for auto-fill" meter. */
export function ProfileCard() {
  const { s, pct, next, groups, alertsOff, saved, appStatus } = useStoryProgress();
  const applied = Object.values(appStatus).filter((v) => v !== "not-yet").length;
  return (
    <section aria-label="Your profile" className="shrink-0 rounded-[20px] bg-hero p-4 text-primary-foreground shadow-lift">
      <div className="flex items-center gap-3">
        <div className="relative shrink-0"><Ring pct={pct} size={52} /><span className="absolute inset-0 grid place-items-center text-xs font-bold">{pct}%</span></div>
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold">Hi {s.name.split(" ")[0]}</p>
          <p className="truncate text-sm text-primary-foreground/70">{ord(s.year)} year · {s.branch}</p>
        </div>
      </div>
      {pct === 100 ? (
        <div className="mt-3 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-primary-foreground/10 p-2"><p className="font-display text-xl font-bold tabular">{saved.length}</p><p className="text-xs text-primary-foreground/70">Saved</p></div>
          <div className="rounded-xl bg-primary-foreground/10 p-2"><p className="font-display text-xl font-bold tabular">{applied}</p><p className="text-xs text-primary-foreground/70">Applied</p></div>
        </div>
      ) : (
        <div className="mt-3 space-y-2.5 border-t border-primary-foreground/15 pt-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-foreground/60">My Story · {pct}% ready for auto-fill</p>
          <ul className="flex flex-wrap gap-1" aria-label="My Story sections">
            {groups.map((g) => { const done = g.done === g.total; return (
              <li key={g.label}><Link to="/profile" hash={g.next?.section ?? ""} className={`flex h-6 items-center gap-1 rounded-full px-2 text-xs font-medium ${done ? "bg-teal-bright/20 text-teal-bright" : "bg-primary-foreground/10 text-primary-foreground/80 hover:bg-primary-foreground/20"}`}>
                {done ? <Check className="h-3 w-3" /> : <Circle className="h-2.5 w-2.5" />}{g.label === "Projects and skills" ? "Projects" : g.label}
              </Link></li>); })}
          </ul>
          {next && <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 text-sm text-primary-foreground/90"><span className="text-primary-foreground/60">Next: </span>{next.text}</p>
            <Link to="/profile" hash={next.section} className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-teal-bright px-4 text-sm font-semibold text-navy">Continue<ChevronRight className="h-4 w-4" /></Link>
          </div>}
        </div>
      )}
      {alertsOff && <Link to="/account" hash="alerts" className="mt-3 block text-sm font-semibold text-teal-bright underline-offset-2 hover:underline">Turn on WhatsApp alerts</Link>}
    </section>
  );
}

/** Phone: short dark strip version. */
export function ProfileStrip() {
  const { s, pct, next } = useStoryProgress();
  return (
    <section aria-label="Your profile" className="flex items-center gap-3 rounded-[18px] bg-hero p-3 pr-4 text-primary-foreground shadow-lift">
      <div className="relative shrink-0"><Ring pct={pct} size={52} /><span className="absolute inset-0 grid place-items-center text-xs font-bold">{pct}%</span></div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-display font-semibold">Hi {s.name.split(" ")[0]}</p>
        <p className="truncate text-sm text-primary-foreground/70">{next ? `Next: ${next.text}` : "My Story complete"}</p>
      </div>
      {next && <Link to="/profile" hash={next.section} className="flex h-10 shrink-0 items-center rounded-full border border-primary-foreground/40 px-4 text-sm font-semibold">Finish</Link>}
    </section>
  );
}
