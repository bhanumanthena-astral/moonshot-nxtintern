import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, ExternalLink, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle, Panel, Stat, ago, fmtTime } from "@/components/PortalShell";
import { exportStudents, useInstRows } from "@/lib/institution-data";
import { useAllOpportunities } from "@/lib/live-opps";
import { useStore } from "@/lib/store";
import { statusLabel } from "@/lib/status";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/institution/students_/$id")({
  head: () => pageHead("Student details", "One SRM University student's applications, results and activity."),
  component: StudentPage,
});

function StudentPage() {
  const { id } = Route.useParams();
  const r = useInstRows().find((x) => x.id === id);
  const opps = useAllOpportunities();
  const { story } = useStore();
  if (!r) return <Panel><p className="text-sm">Student not found. <Link to="/institution/students" className="text-primary underline">Back to students</Link></p></Panel>;
  const opp = (oid: string) => opps.find((o) => o.id === oid);
  const timeline = [...r.apps.map((a) => ({ at: a.at, text: `${statusLabel(a.status)}`, oppId: a.oppId })), ...r.clicks.map((c) => ({ at: c.at, text: "Clicked Apply", oppId: c.oppId }))].sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, 15);
  const savedOnly = r.saved.filter((s) => !r.apps.some((a) => a.oppId === s));
  const mine = r.live && story;
  return (
    <>
      <Link to="/institution/students" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />All students</Link>
      <PageTitle title={r.name} desc={`${r.rollNo} · ${r.dept} · Year ${r.year} · ${r.email}`}>
        <Badge variant={r.m.activity === "Active" ? "default" : "secondary"}>{r.m.activity}</Badge>
        <Button size="sm" variant="outline" onClick={() => exportStudents([r], "one student")}><Download className="mr-1 h-4 w-4" />Export</Button>
        <Button size="sm" asChild><Link to="/institution/notices"><Megaphone className="mr-1 h-4 w-4" />Send notice</Link></Button>
      </PageTitle>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Saved" value={r.m.saved} /><Stat label="Applied" value={r.m.applied} /><Stat label="Shortlisted" value={r.m.shortlisted} />
        <Stat label="Interviews" value={r.m.interviews} /><Stat label="Offers" value={r.m.offers} {...(r.m.offers ? { tone: "success" as const } : {})} /><Stat label="Response rate" value={r.m.applied ? `${r.m.responseRate}%` : "—"} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <Panel title="Profile">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {([["Joined", `${new Date(r.joinedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · ${r.joinedVia}`], ["Last active", ago(r.lastActive)], ["Profile complete", `${r.profile}%`], ["Streak", `${r.streak} days`], ["Apply clicks", String(r.m.clicks)], ["Not selected", String(r.m.rejected)]] as const).map(([k, v]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
          {mine && <div className="mt-4 space-y-1 border-t pt-3 text-sm"><div className="text-xs text-muted-foreground">From My Story</div>
            <p>{story.summary || "No summary yet."}</p>
            {story.skills.length > 0 && <div className="flex flex-wrap gap-1">{story.skills.map((s) => <Badge key={s} variant="outline">{s}</Badge>)}</div>}
            <p className="text-xs text-muted-foreground">{story.documents.length} documents uploaded</p></div>}
        </Panel>
        <Panel title="Applications" desc="Status as the student last updated it">
          <Table><TableHeader><TableRow><TableHead>Opportunity</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Updated</TableHead></TableRow></TableHeader>
            <TableBody>
              {r.apps.map((a) => { const o = opp(a.oppId); return (
                <TableRow key={a.oppId}><TableCell>{o ? <Link to="/opportunities/$id" params={{ id: o.id }} className="font-medium hover:text-primary">{o.title}<span className="block text-xs text-muted-foreground">{o.company} · {o.category}</span></Link> : a.oppId}</TableCell>
                  <TableCell><Badge variant={a.status === "offer" ? "default" : a.status === "rejected" ? "outline" : "secondary"}>{statusLabel(a.status)}</Badge></TableCell><TableCell className="text-right text-xs text-muted-foreground">{ago(a.at)}</TableCell></TableRow>); })}
              {savedOnly.map((sid) => { const o = opp(sid); return o && <TableRow key={sid}><TableCell><Link to="/opportunities/$id" params={{ id: o.id }} className="font-medium hover:text-primary">{o.title}<span className="block text-xs text-muted-foreground">{o.company}</span></Link></TableCell><TableCell><Badge variant="outline">Saved</Badge></TableCell><TableCell /></TableRow>; })}
              {!r.apps.length && !savedOnly.length && <TableRow><TableCell colSpan={3} className="py-6 text-center text-sm text-muted-foreground">Nothing saved or applied yet.</TableCell></TableRow>}
            </TableBody></Table>
        </Panel>
      </div>
      <Panel title="Recent activity">
        <ul className="divide-y text-sm">{timeline.map((t, i) => { const o = opp(t.oppId); return <li key={i} className="flex items-center justify-between gap-2 py-2"><span>{t.text} · {o ? <Link to="/opportunities/$id" params={{ id: o.id }} className="text-primary">{o.title}<ExternalLink className="ml-1 inline h-3 w-3" /></Link> : t.oppId}</span><span className="shrink-0 text-xs text-muted-foreground">{fmtTime(t.at)}</span></li>; })}
          {!timeline.length && <li className="py-2 text-muted-foreground">No activity yet.</li>}</ul>
      </Panel>
    </>
  );
}
