import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle, fmtTime } from "@/components/PortalShell";
import { auditStore } from "@/lib/demo-stores";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/audit")({
  head: () => pageHead("Audit log", "Every admin, validator and institution action on the platform."),
  component: Audit,
});

function Audit() {
  const list = auditStore.use();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [days, setDays] = useState("all");
  const rows = list.filter((a) => (role === "all" || a.role === role) && (days === "all" || +new Date(a.at) >= Date.now() - Number(days) * 864e5) && `${a.actor} ${a.action} ${a.target}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageTitle title="Audit log" desc="Actions you take in any portal appear here instantly." />
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search actor, action or target" className="pl-8" /></div>
        <Select value={role} onValueChange={setRole}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger><SelectContent>{["all", "Super Admin", "Validator", "Institution admin", "Student"].map((r) => <SelectItem key={r} value={r}>{r === "all" ? "All roles" : r}</SelectItem>)}</SelectContent></Select>
        <Select value={days} onValueChange={setDays}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Any time</SelectItem><SelectItem value="1">Last 24 hours</SelectItem><SelectItem value="7">Last 7 days</SelectItem><SelectItem value="30">Last 30 days</SelectItem></SelectContent></Select>
      </div>
      <div className="overflow-hidden rounded-xl border bg-card"><Table>
        <TableHeader><TableRow><TableHead>When</TableHead><TableHead>Actor</TableHead><TableHead>Action</TableHead><TableHead className="hidden sm:table-cell">Target</TableHead></TableRow></TableHeader>
        <TableBody>{rows.map((a) => (
          <TableRow key={a.id}><TableCell className="whitespace-nowrap text-xs text-muted-foreground">{fmtTime(a.at)}</TableCell><TableCell><div>{a.actor}</div><Badge variant="outline" className="mt-0.5 text-[10px]">{a.role}</Badge></TableCell>
            <TableCell>{a.action}<div className="text-xs text-muted-foreground sm:hidden">{a.target}</div></TableCell><TableCell className="hidden sm:table-cell">{a.target}</TableCell></TableRow>
        ))}</TableBody></Table></div>
    </>
  );
}
