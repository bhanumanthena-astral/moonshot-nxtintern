import { createFileRoute, Outlet } from "@tanstack/react-router";
import { BarChart3, BookOpen, Cpu, Building2, CalendarClock, Globe, Library, Mail, Megaphone, PlusSquare, ScrollText, Users } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";

export const Route = createFileRoute("/admin")({ component: Layout });

function Layout() {
  return (
    <PortalShell title="Super Admin" subtitle="Platform control" nav={[
      { to: "/admin", label: "Platform analytics", icon: BarChart3, exact: true },
      { to: "/admin/colleges", label: "Colleges", icon: Building2 },
      { to: "/admin/accounts", label: "Accounts", icon: Users },
      { to: "/admin/sources", label: "Sources & run logs", icon: Globe },
      { to: "/admin/engines", label: "Scraper engines", icon: Cpu },
      { to: "/admin/scheduler", label: "Scheduler & auto-close", icon: CalendarClock },
      { to: "/admin/resources", label: "Skills & resources", icon: BookOpen },
      { to: "/admin/materials", label: "Materials library", icon: Library },
      { to: "/admin/new", label: "Manual entry", icon: PlusSquare },
      { to: "/admin/notices", label: "Notice board", icon: Megaphone },
      { to: "/admin/digests", label: "Digests", icon: Mail },
      { to: "/admin/audit", label: "Audit log", icon: ScrollText },
    ]}>
      <Outlet />
    </PortalShell>
  );
}
