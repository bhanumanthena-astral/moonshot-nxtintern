import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle } from "@/components/PortalShell";
import { EntityDialog } from "@/components/EntityDialog";
import { COLLEGE_FIELDS } from "@/lib/admin-fields";
import { adminAudit, collegesStore, couponsStore, rosterStore, uid } from "@/lib/demo-stores";
import type { College } from "@/lib/seed";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/colleges")({
  head: () => pageHead("College management", "Add colleges, upload student emails and generate sign-up codes."),
  component: Colleges,
});

const blank: College = { id: "", name: "", city: "", state: "", domain: "", plan: "Free", students: 0, active: true };

function Colleges() {
  const list = collegesStore.use(); const roster = rosterStore.use(); const coupons = couponsStore.use();
  const [edit, setEdit] = useState<College | null>(null);
  const [q, setQ] = useState("");
  const rows = list.filter((c) => `${c.name} ${c.city} ${c.domain}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageTitle title="Colleges" desc="Set up each college: details, student email list and sign-up codes. Students pick from active colleges at sign-up."><Button onClick={() => setEdit(blank)}><Plus className="mr-1 h-4 w-4" />Add college</Button></PageTitle>
      <div className="relative max-w-sm"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search colleges" className="pl-8" /></div>
      <div className="overflow-x-auto rounded-xl border bg-card"><Table>
        <TableHeader><TableRow><TableHead>College</TableHead><TableHead className="hidden md:table-cell">Domain</TableHead><TableHead>Plan</TableHead><TableHead className="text-right">Students</TableHead><TableHead className="text-right">Emails listed</TableHead><TableHead className="text-right">Codes</TableHead><TableHead>Active</TableHead><TableHead /></TableRow></TableHeader>
        <TableBody>{rows.map((c) => {
          const r = roster.filter((x) => x.collegeId === c.id); const cp = coupons.filter((x) => x.collegeId === c.id);
          return (
          <TableRow key={c.id}><TableCell><Link to="/admin/colleges/$id" params={{ id: c.id }} className="font-medium hover:underline">{c.name}</Link><div className="text-xs text-muted-foreground">{c.city}, {c.state}</div></TableCell>
            <TableCell className="hidden font-mono text-xs md:table-cell">{c.domain}</TableCell><TableCell><Badge variant={c.plan === "Pilot" ? "default" : "secondary"}>{c.plan}</Badge></TableCell>
            <TableCell className="text-right tabular">{c.students.toLocaleString("en-IN")}</TableCell>
            <TableCell className="text-right tabular">{r.length}<span className="text-xs text-muted-foreground"> · {r.filter((x) => x.joinedAt).length} joined</span></TableCell>
            <TableCell className="text-right tabular">{cp.length}<span className="text-xs text-muted-foreground"> · {cp.reduce((s, x) => s + x.redemptions.length, 0)} used</span></TableCell>
            <TableCell><Switch aria-label={`${c.name} active`} checked={c.active} onCheckedChange={(v) => { collegesStore.set((s) => s.map((x) => x.id === c.id ? { ...x, active: v } : x)); adminAudit(v ? "Activated college" : "Deactivated college", c.name); }} /></TableCell>
            <TableCell className="text-right"><Button size="sm" variant="outline" asChild><Link to="/admin/colleges/$id" params={{ id: c.id }}>Open</Link></Button></TableCell></TableRow>
        ); })}</TableBody></Table></div>
      <EntityDialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.id ? "Edit college" : "Add college"} fields={COLLEGE_FIELDS} value={edit ?? blank}
        onSave={(v) => { const domain = v.domain.trim().toLowerCase().replace(/^@/, ""); if (v.id) collegesStore.set((s) => s.map((x) => x.id === v.id ? { ...v, domain } : x)); else collegesStore.set((s) => [...s, { ...v, domain, students: Number(v.students) || 0, id: uid() }]); adminAudit(v.id ? "Edited college" : "Created college", v.name); }} />
    </>
  );
}
