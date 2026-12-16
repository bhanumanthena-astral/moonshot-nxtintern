import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle, Panel, fmtTime } from "@/components/PortalShell";
import { DEPTS } from "@/lib/seed";
import { programmeYears, validProgrammeYear } from "@/lib/institution";
import { downloadXlsx, useInstRows } from "@/lib/institution-data";
import { useAllOpportunities } from "@/lib/live-opps";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/institution/clicks")({
  head: () => pageHead("Apply clicks log", "Every Apply click by SRM University students, searchable and exportable to Excel."),
  component: Clicks,
});

function Clicks() {
  const rows = useInstRows(); const opps = useAllOpportunities();
  const [q, setQ] = useState(""); const [dept, setDept] = useState("all"); const [year, setYear] = useState("all");
  const byId = useMemo(() => new Map(opps.map((o) => [o.id, o])), [opps]);
  const log = useMemo(() => rows.flatMap((r) => r.clicks.map((c, i) => { const o = byId.get(c.oppId); return { key: `${r.id}-${i}`, r, at: c.at, oppId: c.oppId, title: o?.title ?? c.oppId, company: o?.company ?? "" }; }))
    .filter((c) => (dept === "all" || c.r.dept === dept) && (year === "all" || c.r.year === Number(year)) && `${c.r.name} ${c.r.rollNo} ${c.title} ${c.company}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => +new Date(b.at) - +new Date(a.at)), [rows, byId, q, dept, year]);
  const exp = () => void downloadXlsx("srmap-apply-clicks.xlsx", { "Apply clicks": log.map((c) => ({ Student: c.r.name, "Roll no": c.r.rollNo, Email: c.r.email, Department: c.r.dept, Year: c.r.year, Company: c.company, Opportunity: c.title, When: c.at })) }).then(() => toast.success(`Exported ${log.length} clicks`));
  return (
    <>
      <PageTitle title="Apply clicks" desc="Every click-through to an application page by your students"><Button onClick={exp}><Download className="mr-1 h-4 w-4" />Export to Excel</Button></PageTitle>
      <Panel>
        <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search student or opportunity" className="pl-8" /></div>
          <Select value={dept} onValueChange={(v) => { setDept(v); setYear(validProgrammeYear(v, year)); }}><SelectTrigger className="sm:w-48" aria-label="Department"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All departments</SelectItem>{DEPTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select>
          <Select value={year} onValueChange={setYear}><SelectTrigger className="sm:w-32" aria-label="Year"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All years</SelectItem>{programmeYears(dept).map((y) => <SelectItem key={y} value={String(y)}>Year {y}</SelectItem>)}</SelectContent></Select>
        </div>
        <div className="max-h-[32rem] overflow-auto">
          <Table><TableHeader><TableRow><TableHead>Student</TableHead><TableHead className="hidden md:table-cell">Department</TableHead><TableHead>Year</TableHead><TableHead>Opportunity</TableHead><TableHead className="text-right">When</TableHead></TableRow></TableHeader>
            <TableBody>{log.slice(0, 300).map((c) => (
              <TableRow key={c.key}><TableCell><Link to="/institution/students/$id" params={{ id: c.r.id }} className="font-medium hover:text-primary">{c.r.name}</Link></TableCell><TableCell className="hidden md:table-cell">{c.r.dept}</TableCell><TableCell>{c.r.year}</TableCell>
                <TableCell><Link to="/opportunities/$id" params={{ id: c.oppId }} className="hover:text-primary">{c.title}</Link><div className="text-xs text-muted-foreground">{c.company}</div></TableCell><TableCell className="text-right text-xs text-muted-foreground">{fmtTime(c.at)}</TableCell></TableRow>
            ))}</TableBody></Table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{log.length} clicks{log.length > 300 ? " (showing latest 300; export includes all)" : ""}</p>
      </Panel>
    </>
  );
}
