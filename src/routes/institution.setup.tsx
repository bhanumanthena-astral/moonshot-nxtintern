import { createFileRoute, Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle, Panel, Stat } from "@/components/PortalShell";
import { accountsStore, collegesStore, couponsStore, rosterStore } from "@/lib/demo-stores";
import { INST_COLLEGE_ID } from "@/lib/institution";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/institution/setup")({
  head: () => pageHead("Institution setup", "SRM University student email list, sign-up codes and admins, managed by NextIntern."),
  component: Setup,
});

function Setup() {
  const c = collegesStore.use().find((x) => x.id === INST_COLLEGE_ID);
  const roster = rosterStore.use().filter((r) => r.collegeId === INST_COLLEGE_ID);
  const codes = couponsStore.use().filter((x) => x.collegeId === INST_COLLEGE_ID);
  const admins = accountsStore.use().filter((a) => a.role === "Institution admin" && a.college === c?.name);
  return (
    <>
      <PageTitle title="Setup" desc="How students get linked to your college. Changes are made by NextIntern Super Admin.">
        <Link to="/admin/colleges/$id" params={{ id: INST_COLLEGE_ID }} className="text-sm font-medium text-primary">Open in Super Admin →</Link>
      </PageTitle>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Status" value={c?.active ? "Live" : "Off"} hint={`${c?.plan ?? ""} plan`} /><Stat label="Email domain" value={<span className="text-base">@{c?.domain}</span>} />
        <Stat label="Emails on file" value={roster.length} hint={`${roster.filter((r) => r.joinedAt).length} joined`} /><Stat label="Code uses" value={codes.reduce((n, x) => n + x.redemptions.length, 0)} hint={`${codes.length} codes`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Sign-up codes">
          <Table><TableHeader><TableRow><TableHead>Code</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Used</TableHead></TableRow></TableHeader>
            <TableBody>{codes.map((x) => <TableRow key={x.id}><TableCell className="font-mono">{x.code}</TableCell><TableCell><Badge variant={x.paused ? "outline" : "secondary"}>{x.paused ? "Paused" : "Active"}</Badge></TableCell><TableCell className="text-right">{x.redemptions.length}{x.maxUses ? ` / ${x.maxUses}` : ""}</TableCell></TableRow>)}
              {!codes.length && <TableRow><TableCell colSpan={3} className="text-sm text-muted-foreground">No codes yet.</TableCell></TableRow>}</TableBody></Table>
        </Panel>
        <Panel title="Institution admins">
          <ul className="space-y-2 text-sm">{admins.map((a) => <li key={a.id} className="flex justify-between"><span>{a.name}<span className="block text-xs text-muted-foreground">{a.email}</span></span><Badge variant={a.active ? "secondary" : "outline"}>{a.active ? "Active" : "Off"}</Badge></li>)}</ul>
        </Panel>
      </div>
      <Panel title="Student email list" desc="Students on this list are linked to SRM when they sign up">
        <div className="max-h-96 overflow-auto"><Table><TableHeader><TableRow><TableHead>Email</TableHead><TableHead className="text-right">Joined</TableHead></TableRow></TableHeader>
          <TableBody>{roster.map((r) => <TableRow key={r.id}><TableCell>{r.email}</TableCell><TableCell className="text-right">{r.joinedAt ? <Badge variant="secondary">Joined</Badge> : <span className="text-xs text-muted-foreground">Not yet</span>}</TableCell></TableRow>)}</TableBody></Table></div>
      </Panel>
    </>
  );
}
