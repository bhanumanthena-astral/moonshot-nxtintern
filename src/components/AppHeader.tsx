import logo from "@/assets/nextintern-logo.png.asset.json";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ChevronDown, GraduationCap, ShieldCheck, Building2, Crown, LogOut, User } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { actions, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { STUDENT_TABS, tabActive } from "@/components/StudentNav";
import { NoticeBell } from "@/components/NoticeBoard";

const PORTALS = [
  { to: "/", label: "Student Portal", short: "Student", icon: GraduationCap, match: (p: string) => !/^\/(validator|institution|admin)/.test(p) },
  { to: "/validator", label: "Validator Portal", short: "Validator", icon: ShieldCheck, match: (p: string) => p.startsWith("/validator") },
  { to: "/institution", label: "Institution Admin Portal", short: "Institution", icon: Building2, match: (p: string) => p.startsWith("/institution") },
  { to: "/admin", label: "Super Admin Portal", short: "Super Admin", icon: Crown, match: (p: string) => p.startsWith("/admin") },
] as const;

export function AppHeader() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const current = PORTALS.find((p) => p.match(path)) ?? PORTALS[0];
  const isStudent = current.to === "/";
  const { student } = useStore();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b glass">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-3 px-4 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Link to="/" className="flex min-w-0 shrink-0 items-center gap-2 justify-self-start font-display text-lg font-bold tracking-tight">
          <img src={logo.url} alt="NextIntern" width={32} height={32} className="h-8 w-8 object-contain" />
          <span className="hidden sm:inline">NextIntern<span className="text-primary">.</span></span>
        </Link>
        {isStudent && student ? (
          <nav aria-label="Student" className="hidden items-center gap-1 rounded-full border bg-card/70 p-1 shadow-sm lg:flex">
            {STUDENT_TABS.map((t) => (
              <Link key={t.to} to={t.to} className={cn("flex h-9 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[15px] font-medium leading-none text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground", tabActive(t, path) && "bg-primary text-primary-foreground shadow-sm hover:bg-primary hover:text-primary-foreground")}>
                <t.icon className="h-4 w-4 shrink-0" /><span>{t.short}</span>
              </Link>
            ))}
          </nav>
        ) : <span className="hidden lg:block" />}

        <div className="ml-auto flex items-center gap-2 justify-self-end lg:ml-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-10 gap-2 rounded-full px-3.5">
                <current.icon className="h-4 w-4 text-primary" />
                <span className="max-w-[9rem] truncate xl:hidden">{current.short}</span><span className="hidden xl:inline">{current.label}</span>
                <ChevronDown className="h-4 w-4 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel>Switch portal</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {PORTALS.map((p) => (
                <DropdownMenuItem key={p.to} onSelect={() => navigate({ to: p.to })} className={cn("gap-2", p === current && "bg-secondary")}>
                  <p.icon className="h-4 w-4" /> {p.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {isStudent && student && <NoticeBell />}
          {isStudent && student && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button aria-label="Account" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy font-semibold text-primary-foreground">
                  {student.name.charAt(0).toUpperCase()}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel className="font-normal">
                  <div className="font-medium">{student.name}</div>
                  <div className="text-xs text-muted-foreground">{student.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate({ to: "/account" })}><User className="mr-2 h-4 w-4" />Profile and settings</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => { actions.logout(); navigate({ to: "/" }); }}><LogOut className="mr-2 h-4 w-4" />Log out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}
