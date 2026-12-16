import { createFileRoute, redirect } from "@tanstack/react-router";

/** The tab was called "Internship credits" until Dec 2026; old links land on My Internship. */
export const Route = createFileRoute("/credits")({
  beforeLoad: () => { throw redirect({ to: "/internship", replace: true }); },
});
