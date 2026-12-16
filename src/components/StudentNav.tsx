import { DotBackground } from "@/components/DotBackground";
import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BookOpen, BriefcaseBusiness, Compass, GraduationCap, Home } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const STUDENT_TABS = [
  { to: "/", label: "Home", short: "Home", icon: Home, exact: true },
  { to: "/explore", label: "Explore", short: "Explore", icon: Compass, exact: false },
  { to: "/applications", label: "My Applications", short: "My Apps", icon: BriefcaseBusiness, exact: false },
  { to: "/internship", label: "My Internship", short: "Internship", icon: GraduationCap, exact: false },
  { to: "/profile", label: "My Story", short: "My Story", icon: BookOpen, exact: false },
] as const;

export const tabActive = (t: (typeof STUDENT_TABS)[number], path: string) => (t.exact ? path === t.to : path.startsWith(t.to)) || (t.to === "/" && path.startsWith("/opportunities"));

export const isStudentPath = (p: string) => !/^\/(validator|institution|admin|login)/.test(p);

/** Five fixed tabs: bottom bar on phone/tablet, top menu on laptop (in AppHeader). Never a sixth tab. */
export function StudentFrame({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { student, saved, appStatus, credits } = useStore();
  const changesAsked = credits?.review?.decision === "changes" && !(credits.submittedAt && credits.submittedAt > credits.review.at);
  const pending = saved.filter((id) => !appStatus[id] || appStatus[id] === "not-yet").length;
  const on = isStudentPath(path) && !!student;
  if (!on) return <>{children}</>;
  const active = (t: (typeof STUDENT_TABS)[number]) => tabActive(t, path);
  return (
    <div className="relative isolate pb-28 lg:pb-0">
      <DotBackground />
      {children}
      <nav aria-label="Student tabs" className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 flex items-center justify-between gap-1 rounded-[22px] border glass p-1.5 shadow-overlay lg:hidden">
        {STUDENT_TABS.map((t) => {
          const on = active(t);
          return (
            <Link key={t.to} to={t.to} aria-label={t.label} aria-current={on ? "page" : undefined}
              className={cn("relative flex h-12 items-center justify-center gap-2 rounded-2xl text-sm font-semibold transition-all duration-300",
                on ? "flex-[1.8] bg-teal-deep text-primary-foreground shadow-soft" : "flex-1 text-muted-foreground hover:text-foreground")}>
              <t.icon className="h-5 w-5 shrink-0" strokeWidth={on ? 2.4 : 2} />
              {on && <span className="truncate">{t.short}</span>}
              {t.to === "/internship" && changesAsked && !on && <span aria-label="Changes asked" className="absolute right-[calc(50%-14px)] top-2 h-2.5 w-2.5 rounded-full bg-coral" />}
              {t.to === "/applications" && pending > 0 && !on && <span className="absolute right-[calc(50%-18px)] top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-teal-deep px-1 text-[10px] font-bold text-primary-foreground tabular">{pending}</span>}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
