import { Navigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useHydrated, useStore } from "@/lib/store";
import { CardSkeleton } from "@/components/OpportunityCard";

export function RequireStudent({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const { student } = useStore();
  if (!hydrated) return (
    <div aria-busy="true" aria-label="Loading" className="mx-auto max-w-6xl space-y-4 px-4 py-6">
      <div className="h-8 w-48 animate-pulse rounded bg-secondary" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <CardSkeleton key={i} />)}</div>
    </div>
  );
  if (!student) return <Navigate to="/" search={{ auth: "signup" }} />;
  return <>{children}</>;
}
