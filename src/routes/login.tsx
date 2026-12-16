import { createFileRoute, redirect } from "@tanstack/react-router";

/** Old sign-in address: sign-up and log-in now live in a box on the landing page. */
export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signup" | "login" } => (s["mode"] === "login" || s["mode"] === "signup" ? { mode: s["mode"] } : {}),
  beforeLoad: ({ search }) => { throw redirect({ to: "/", search: { auth: search.mode ?? "signup" } }); },
});
