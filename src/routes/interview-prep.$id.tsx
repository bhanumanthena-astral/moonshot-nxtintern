import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { ArrowLeft, Mic } from "lucide-react";
import { RequireStudent } from "@/components/RequireStudent";
import { OrgAvatar } from "@/components/OpportunityCard";
import { getOpportunity } from "@/lib/data";
import { useAllOpportunities } from "@/lib/live-opps";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/interview-prep/$id")({
  loader: ({ params }) => { const o = getOpportunity(params.id); if (!o && !/^[mv]-/.test(params.id)) throw notFound(); return o ?? null; },
  head: ({ loaderData }) => loaderData ? pageHead(`Interview practice for ${loaderData.title}`, `Practise your ${loaderData.company} interview with the NextIntern interview agent.`) : { meta: [{ title: "Unavailable · NextIntern" }, { name: "robots", content: "noindex" }] },
  notFoundComponent: () => (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <p className="text-lg font-semibold">We could not find this opportunity.</p>
      <Link to="/applications" className="mt-4 inline-block font-semibold text-teal-deep underline">Back to applications</Link>
    </main>
  ),
  component: () => <RequireStudent><Practice /></RequireStudent>,
});

function Practice() {
  const seed = Route.useLoaderData(); const { id } = Route.useParams();
  const o = useAllOpportunities().find((x) => x.id === id) ?? seed;
  if (!o) return <main className="mx-auto max-w-xl px-4 py-16 text-center"><p className="text-lg font-semibold">This opportunity is no longer listed.</p><Link to="/applications" className="mt-4 inline-block font-semibold text-teal-deep underline">Back to applications</Link></main>;
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-8">
      <Link to="/applications" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Back to applications</Link>
      <section className="mt-6 rounded-2xl border bg-card p-6 shadow-soft sm:p-8">
        <div className="flex items-center gap-3">
          <OrgAvatar name={o.company} size="lg" />
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold leading-tight">Interview practice</h1>
            <p className="text-muted-foreground">{o.title}</p><p className="text-sm text-muted-foreground">{o.company}</p>
          </div>
        </div>
        <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl bg-secondary/60 px-6 py-10 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-card text-teal-deep shadow-soft"><Mic className="h-7 w-7" /></span>
          <p className="text-lg font-semibold">Your practice interviewer is coming soon</p>
          <p className="max-w-sm text-[15px] text-muted-foreground">You will be able to run a mock interview for this role and get feedback on your answers.</p>
        </div>
        <Link to="/opportunities/$id" params={{ id: o.id }} hash="about" className="mt-6 inline-flex h-10 items-center rounded-full bg-teal-deep px-4 text-sm font-semibold text-primary-foreground">Open role</Link>
      </section>
    </main>
  );
}
