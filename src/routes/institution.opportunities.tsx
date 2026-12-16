import { createFileRoute, Link } from "@tanstack/react-router";
import { Flame } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle, Panel } from "@/components/PortalShell";
import { useMemo } from "react";
import { deadlineLabel, inrShort, worthINR } from "@/lib/data";
import { useInstRows } from "@/lib/institution-data";
import { audienceLabel, useEveryOpportunity } from "@/lib/live-opps";
import { INST_COLLEGE_NAME } from "@/lib/institution";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/institution/opportunities")({
  head: () => pageHead("Opportunities for SRM", "Open opportunities your students are missing, and ones that closed with few applications."),
  component: Opps,
});

function Opps() {
  const opps = useEveryOpportunity().filter((o) => !o.audience || o.audience.college === INST_COLLEGE_NAME); const rows = useInstRows();
  // One pass over every student instead of one per listing: there are hundreds of live listings now.
  const counts = useMemo(() => {
    const m = new Map<string, { clicks: number; saves: number; applied: number }>();
    const get = (id: string) => { let v = m.get(id); if (!v) { v = { clicks: 0, saves: 0, applied: 0 }; m.set(id, v); } return v; };
    for (const r of rows) {
      for (const c of r.clicks) get(c.oppId).clicks++;
      for (const id of r.saved) get(id).saves++;
      for (const id of new Set(r.apps.map((a) => a.oppId))) get(id).applied++;
    }
    return m;
  }, [rows]);
  const stat = (id: string) => counts.get(id) ?? { clicks: 0, saves: 0, applied: 0 };
  const now = Date.now();
  const open = opps.filter((o) => !o.deadline || +new Date(o.deadline) > now).map((o) => ({ o, ...stat(o.id) }));
  const soon = open.filter((x) => x.o.deadline).sort((a, b) => +new Date(a.o.deadline!) - +new Date(b.o.deadline!)).slice(0, 12);
  const closed = opps.filter((o) => o.deadline && +new Date(o.deadline) <= now && now - +new Date(o.deadline) < 30 * 864e5).map((o) => ({ o, ...stat(o.id) })).filter((x) => x.clicks <= 3).sort((a, b) => +new Date(b.o.deadline!) - +new Date(a.o.deadline!));
  const lost = closed.reduce((s, x) => s + worthINR(x.o), 0);
  return (
    <>
      <PageTitle title="Opportunities" desc="What's open for your students and how many have acted on it" />
      <Panel title="Closing soon" desc="Share these with students before they close. Each opens the same page students see.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {soon.map(({ o, clicks, saves, applied }) => { const d = deadlineLabel(o); return (
            <Link key={o.id} to="/opportunities/$id" params={{ id: o.id }} className="rounded-lg border p-3 transition-colors hover:bg-secondary">
              <div className="text-xs text-muted-foreground">{o.company} · {o.category}</div><div className="font-medium">{o.title}</div>{o.audience && <span className="mt-0.5 inline-block rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">{audienceLabel(o.audience)}</span>}
              {o.stipend && <div className="mt-1 text-sm font-semibold text-primary">{o.stipend}</div>}
              <div className="mt-2 flex flex-wrap gap-x-3 text-xs text-muted-foreground"><span className={d.urgency === "now" ? "font-semibold text-destructive" : ""}>{d.text}</span><span>{saves} saved</span><span>{applied} applied</span><span>{clicks} clicks</span></div>
            </Link>); })}
        </div>
      </Panel>
      <Panel title="Missed opportunities" desc="Closed recently with 3 or fewer Apply clicks from your students"
        action={<div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-destructive"><Flame className="h-4 w-4" /><span className="text-sm font-semibold">{inrShort(lost)} in stipends and prizes left on the table (30 days)</span></div>}>
        <Table><TableHeader><TableRow><TableHead>Opportunity</TableHead><TableHead className="hidden sm:table-cell">Closed</TableHead><TableHead className="text-right">Clicks</TableHead><TableHead className="text-right">Value</TableHead></TableRow></TableHeader>
          <TableBody>
            {closed.map(({ o, clicks }) => <TableRow key={o.id}><TableCell><Link to="/opportunities/$id" params={{ id: o.id }} className="font-medium hover:text-primary">{o.title}</Link><div className="text-xs text-muted-foreground">{o.company} · {o.category} <Badge variant="outline" className="ml-1">Auto-closed</Badge></div></TableCell>
              <TableCell className="hidden sm:table-cell">{Math.round((now - +new Date(o.deadline!)) / 864e5)}d ago</TableCell><TableCell className={`text-right font-semibold ${clicks === 0 ? "text-destructive" : ""}`}>{clicks}</TableCell><TableCell className="text-right text-sm">{o.stipend ?? "—"}</TableCell></TableRow>)}
          </TableBody></Table>
      </Panel>
    </>
  );
}
