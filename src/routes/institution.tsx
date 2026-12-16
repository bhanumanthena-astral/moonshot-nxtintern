import { createFileRoute, Outlet } from "@tanstack/react-router";
import { BarChart3, Megaphone, MousePointerClick, Settings2, Target, Users, GraduationCap } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { accountsStore } from "@/lib/demo-stores";
import { INST_COLLEGE_NAME } from "@/lib/institution";

export const Route = createFileRoute("/institution")({ component: Layout });

function Layout() {
  const admin = accountsStore.use().find((a) => a.role === "Institution admin" && a.college === INST_COLLEGE_NAME && a.active);
  return (
    <PortalShell title="Institution Admin" subtitle={`${INST_COLLEGE_NAME}${admin ? ` · ${admin.name}` : ""}`} nav={[
      { to: "/institution", label: "Overview", icon: BarChart3, exact: true },
      { to: "/institution/students", label: "Students", icon: Users },
      { to: "/institution/credits", label: "Internship credits", icon: GraduationCap },
      { to: "/institution/opportunities", label: "Opportunities", icon: Target },
      { to: "/institution/clicks", label: "Apply clicks", icon: MousePointerClick },
      { to: "/institution/notices", label: "Notices", icon: Megaphone },
      { to: "/institution/setup", label: "Setup", icon: Settings2 },
    ]}>
      <Outlet />
    </PortalShell>
  );
}
