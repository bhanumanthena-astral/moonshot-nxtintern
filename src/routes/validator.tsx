import { createFileRoute, Outlet } from "@tanstack/react-router";
import { BarChart3, ListChecks } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { CURRENT_VALIDATOR } from "@/lib/demo-stores";

export const Route = createFileRoute("/validator")({ component: Layout });

function Layout() {
  return (
    <PortalShell title="Validator Portal" subtitle={`Signed in as ${CURRENT_VALIDATOR}`} nav={[
      { to: "/validator", label: "Review queue", icon: ListChecks, exact: true },
      { to: "/validator/metrics", label: "Activity & metrics", icon: BarChart3 },
    ]}>
      <Outlet />
    </PortalShell>
  );
}
