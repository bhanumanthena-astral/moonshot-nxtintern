import { createFileRoute, redirect } from "@tanstack/react-router";

// Alerts now live inside the Profile tab (design book: four tabs, never a fifth).
export const Route = createFileRoute("/digest")({
  beforeLoad: () => { throw redirect({ to: "/account", hash: "alerts" }); },
  head: () => ({ meta: [{ title: "Alerts · NextIntern" }, { name: "robots", content: "noindex" }] }),
});
