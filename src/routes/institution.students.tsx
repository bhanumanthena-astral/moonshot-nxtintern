import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Download, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle, Panel, ago } from "@/components/PortalShell";
import { DEPTS } from "@/lib/seed";
import { EMPTY_FILTER, filterRows, programmeYears, validProgrammeYear, sortRows, summary, type Activity, type SortKey, type StudentFilter } from "@/lib/institution";
import { exportStudents, useInstRows } from "@/lib/institution-data";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/institution/students")({
  head: () => pageHead("Students", "Search, filter and sort SRM University students, see each student's application metrics and export to Excel."),
  component: Students,
});

const TONE: Record<Activity, "default" | "secondary" | "outline"> = { Active: "default", "At risk": "secondary", Inactive: "outline" };
const COLS: [SortKey, string, string?][] = [["name", "Student"], ["dept", "Department", "hidden lg:table-cell"], ["year", "Year", "hidden md:table-cell"], ["saved", "Saved"], ["applied", "Applied"], ["shortlisted", "Shortlist", "hidden md:table-cell"], ["interviews", "Interview", "hidden md:table-cell"], ["offers", "Offers"], ["clicks", "Clicks", "hidden lg:table-cell"], ["responseRate", "Response", "hidden xl:table-cell"], ["profile", "Profile", "hidden xl:table-cell"], ["lastActive", "Last active", "hidden sm:table-cell"]];
const PAGE = 25;

function Students() {
  const all = useInstRows();
  const [f, setF] = useState<StudentFilter>(EMPTY_FILTER);
  const [sort, setSort] = useState<{ k: SortKey; d: "asc" | "desc" }>({ k: "applied", d: "desc" });
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const rows = useMemo(() => sortRows(filterRows(all, f), sort.k, sort.d), [all, f, sort]);
  const s = summary(all);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const view = rows.slice(page * PAGE, page * PAGE + PAGE);
  const upd = (p: Partial<StudentFilter>) => { const next = { ...f, ...p }; setF({ ...next, year: validProgrammeYear(next.dept, next.year) }); setPage(0); };
  const toggleSort = (k: SortKey) => setSort((x) => ({ k, d: x.k === k && x.d === "desc" ? "asc" : "desc" }));
  const allOnPage = view.length > 0 && view.every((r) => sel.has(r.id));
  const dirty = JSON.stringify(f) !== JSON.stringify(EMPTY_FILTER);
  const tiles: [string, number, Partial<StudentFilter>][] = [["All students", s.students, EMPTY_FILTER], ["Active", s.active, { ...EMPTY_FILTER, activity: "Active" }], ["At risk", s.atRisk, { ...EMPTY_FILTER, activity: "At risk" }], ["Inactive", s.inactive, { ...EMPTY_FILTER, activity: "Inactive" }], ["No applications", all.filter((r) => r.m.applied === 0).length, { ...EMPTY_FILTER, flag: "noApps" }], ["With an offer", all.filter((r) => r.m.offers > 0).length, { ...EMPTY_FILTER, flag: "offer" }]];

  return (
    <>
      <PageTitle title="Students" desc="Every SRM student on NextIntern with their saves, applications and results">
        {sel.size > 0 && <Button variant="outline" onClick={() => exportStudents(all.filter((r) => sel.has(r.id)), "selected")}><Download className="mr-1 h-4 w-4" />Export {sel.size} selected</Button>}
        <Button onClick={() => exportStudents(rows, dirty ? "filtered" : "all")}><Download className="mr-1 h-4 w-4" />Export {rows.length} to Excel</Button>
      </PageTitle>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {tiles.map(([l, n, p]) => { const on = f.activity === (p.activity ?? "all") && f.flag === (p.flag ?? "all");
          return <button key={l} onClick={() => upd({ activity: p.activity ?? "all", flag: p.flag ?? "all" })} className={`rounded-xl border p-3 text-left shadow-soft transition-colors ${on ? "border-primary bg-primary/10" : "bg-card hover:bg-secondary"}`}><div className="text-xs text-muted-foreground">{l}</div><div className="font-display text-2xl font-bold tabular">{n}</div></button>; })}
      </div>

      <Panel>
        <div className="mb-3 grid gap-2 md:grid-cols-[1fr_auto_auto_auto_auto]">
          <div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={f.q} onChange={(e) => upd({ q: e.target.value })} placeholder="Search name, email or roll no" className="pl-8" aria-label="Search students" /></div>
          <Select value={f.dept} onValueChange={(v) => upd({ dept: v })}><SelectTrigger className="md:w-44" aria-label="Department"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All departments</SelectItem>{DEPTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select>
          <Select value={f.year} onValueChange={(v) => upd({ year: v })}><SelectTrigger className="md:w-28" aria-label="Year"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All years</SelectItem>{programmeYears(f.dept).map((y) => <SelectItem key={y} value={String(y)}>Year {y}</SelectItem>)}</SelectContent></Select>
          <Select value={f.via} onValueChange={(v) => upd({ via: v })}><SelectTrigger className="md:w-40" aria-label="Joined via"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Any way joined</SelectItem>{["Email list", "Sign-up code", "Email domain"].map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select>
          <Select value={f.flag} onValueChange={(v) => upd({ flag: v as StudentFilter["flag"] })}><SelectTrigger className="md:w-40" aria-label="Results"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Any results</SelectItem><SelectItem value="interview">Has interview</SelectItem><SelectItem value="offer">Has offer</SelectItem><SelectItem value="noApps">No applications</SelectItem></SelectContent></Select>
        </div>
        {dirty && <button onClick={() => upd(EMPTY_FILTER)} className="mb-3 inline-flex items-center gap-1 text-sm text-primary"><X className="h-3.5 w-3.5" />Clear filters</button>}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead className="w-8"><Checkbox aria-label="Select page" checked={allOnPage} onCheckedChange={(v) => setSel((p) => { const n = new Set(p); view.forEach((r) => v ? n.add(r.id) : n.delete(r.id)); return n; })} /></TableHead>
              {COLS.map(([k, l, cls]) => <TableHead key={k} className={`${cls ?? ""} ${k === "name" || k === "dept" ? "" : "text-right"}`}>
                <button onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 hover:text-foreground">{l}{sort.k === k && (sort.d === "desc" ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}</button></TableHead>)}
            </TableRow></TableHeader>
            <TableBody>
              {view.map((r) => (
                <TableRow key={r.id}>
                  <TableCell><Checkbox aria-label={`Select ${r.name}`} checked={sel.has(r.id)} onCheckedChange={(v) => setSel((p) => { const n = new Set(p); v ? n.add(r.id) : n.delete(r.id); return n; })} /></TableCell>
                  <TableCell><Link to="/institution/students/$id" params={{ id: r.id }} className="font-medium hover:text-primary">{r.name}</Link>{r.live && <Badge className="ml-2" variant="secondary">This browser</Badge>}
                    <div className="text-xs text-muted-foreground">{r.rollNo} · <Badge variant={TONE[r.m.activity]} className="px-1.5 py-0 text-[10px]">{r.m.activity}</Badge></div></TableCell>
                  <TableCell className="hidden lg:table-cell">{r.dept}</TableCell>
                  <TableCell className="hidden text-right md:table-cell">{r.year}</TableCell>
                  <TableCell className="text-right tabular">{r.m.saved}</TableCell>
                  <TableCell className="text-right font-semibold tabular">{r.m.applied}</TableCell>
                  <TableCell className="hidden text-right tabular md:table-cell">{r.m.shortlisted}</TableCell>
                  <TableCell className="hidden text-right tabular md:table-cell">{r.m.interviews}</TableCell>
                  <TableCell className={`text-right tabular ${r.m.offers ? "font-semibold text-success" : ""}`}>{r.m.offers}</TableCell>
                  <TableCell className="hidden text-right tabular lg:table-cell">{r.m.clicks}</TableCell>
                  <TableCell className="hidden text-right tabular xl:table-cell">{r.m.applied ? `${r.m.responseRate}%` : "—"}</TableCell>
                  <TableCell className="hidden text-right tabular xl:table-cell">{r.profile}%</TableCell>
                  <TableCell className="hidden text-right text-xs text-muted-foreground sm:table-cell">{ago(r.lastActive)}</TableCell>
                </TableRow>
              ))}
              {!view.length && <TableRow><TableCell colSpan={13} className="py-8 text-center text-sm text-muted-foreground">No students match these filters.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <span>{rows.length} students{sel.size ? ` · ${sel.size} selected` : ""}</span>
          <div className="flex items-center gap-2"><Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page + 1} of {pages}</span><Button size="sm" variant="outline" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</Button></div>
        </div>
      </Panel>
    </>
  );
}
