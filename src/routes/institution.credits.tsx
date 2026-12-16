import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AlertTriangle, BellRing, Check, CheckCheck, Download, FileText, Printer, Search, Settings2, ShieldCheck, UserCheck, X } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { PageTitle, Panel } from "@/components/PortalShell";
import {
  DOC_LABEL, STATUS_LABEL, STATUS_ORDER, byDepartment, daysLeft, fmtDay, forCredit, internHours, mentorCovers, modeSplit, passesAll, recordChecks,
  ruleFor, statusCounts, topOrgs, type CohortRecord, type CreditRule, type CreditStatus, type DocKind,
} from "@/lib/credits";
import { approve, approveMany, askChanges, decideNoc, liveFile, useCohort } from "@/lib/credits-data";
import { openPrintable, summaryHtml } from "@/lib/credit-docs";
import { audit, creditRulesStore } from "@/lib/demo-stores";
import { downloadXlsx } from "@/lib/institution-data";
import { INST_COLLEGE_NAME } from "@/lib/institution";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/institution/credits")({
  head: () => pageHead("Internship credits", "Review internship credit submissions, issue NOCs and track every department's progress against the deadline."),
  component: Credits,
});

const TONE: Record<CreditStatus, string> = {
  approved: "bg-teal-deep text-primary-foreground", submitted: "bg-gold/30 text-foreground", changes: "bg-coral/15 text-coral-deep", ready: "bg-accent text-teal-deep",
  logging: "bg-navy/10 text-navy", planned: "bg-secondary text-foreground", "not-started": "bg-destructive/10 text-destructive",
};
const BAR: Record<CreditStatus, string> = { approved: "bg-teal-deep", submitted: "bg-gold", changes: "bg-coral", ready: "bg-teal-deep/50", logging: "bg-navy/60", planned: "bg-navy/25", "not-started": "bg-destructive/50" };
const ago = (iso?: string) => { if (!iso) return ""; const d = Math.floor((Date.now() - +new Date(iso)) / 864e5); return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`; };
const programmeOf = (dept: string) => (dept === "BBA" || dept === "MBA" ? dept : `B.Tech ${dept}`);
const PAGE = 25;

function Credits() {
  const { records, rules } = useCohort();
  const [status, setStatus] = useState<CreditStatus | "all">("all");
  const [dept, setDept] = useState("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [queue, setQueue] = useState<"pass" | "look" | "noc">("pass");
  const [shown, setShown] = useState(10);
  const [open, setOpen] = useState<CohortRecord | null>(null);
  const [bulk, setBulk] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  const counts = statusCounts(records);
  const ruleOf = (r: CohortRecord) => ruleFor(rules, r.dept, r.year)!;
  const waiting = records.filter((r) => r.status === "submitted").sort((a, b) => Number(!!b.live) - Number(!!a.live) || (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""));
  const pass = waiting.filter((r) => passesAll(r, ruleOf(r)));
  const look = waiting.filter((r) => !passesAll(r, ruleOf(r)));
  const nocs = records.filter((r) => r.nocRequested).sort((a, b) => Number(!!b.live) - Number(!!a.live));
  const none = records.filter((r) => r.status === "not-started");
  const depts = byDepartment(records);
  const worst = [...depts].sort((a, b) => b["not-started"] - a["not-started"])[0];
  const deadline = rules.map((r) => r.deadline).sort()[0] ?? "";
  const dl = daysLeft(deadline);
  const mix = modeSplit(records);
  const orgs = topOrgs(records, 8);
  const loggingNoMentor = records.filter((r) => (r.status === "logging" || r.status === "ready") && !r.mentorOk).length;

  const list = useMemo(() => records.filter((r) => (status === "all" || r.status === status) && (dept === "all" || r.dept === dept) && (!q.trim() || `${r.name} ${r.rollNo} ${r.org ?? ""}`.toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => Number(!!b.live) - Number(!!a.live) || STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || a.name.localeCompare(b.name)), [records, status, dept, q]);
  const view = list.slice(page * PAGE, page * PAGE + PAGE);
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const queueList = queue === "pass" ? pass : queue === "look" ? look : nocs;

  const tiles: [string, number, CreditStatus | "all", string?][] = [
    ["In this year's cohort", records.length, "all"], ["Credits approved", counts.approved, "approved", "text-success"], ["Waiting for you", counts.submitted, "submitted"],
    ["Changes asked", counts.changes, "changes"], ["Logging hours", counts.logging + counts.ready + counts.planned, "logging"], ["No internship yet", counts["not-started"], "not-started", "text-destructive"],
  ];
  const exportAll = () => {
    const byProg = depts.map((d) => ({ Programme: programmeOf(d.dept), "Students in cohort": d.total, "Students who did an internship": d.total - d["not-started"] - d.planned, "Share (%)": d.total ? Math.round(((d.total - d["not-started"] - d.planned) / d.total) * 100) : 0, "Credits approved": d.approved }));
    void downloadXlsx(`srmap-internship-credits-${new Date().toISOString().slice(0, 10)}.xlsx`, {
      Students: list.map((r) => ({ "Roll no": r.rollNo, Name: r.name, Programme: programmeOf(r.dept), Year: r.year, Status: STATUS_LABEL[r.status], Organisation: r.org ?? "", Role: r.role ?? "", Where: r.mode ?? "", Hours: r.hours, "Hours required": r.target, "Credits approved": r.status === "approved" ? r.credits : 0, Submitted: r.submittedAt?.slice(0, 10) ?? "", Reviewed: r.reviewedAt?.slice(0, 10) ?? "" })),
      "By programme": byProg,
    }).then(() => { toast.success(`Exported ${list.length} students to Excel`); audit("Institution admin", "Institution admin", "Exported internship credits", `${list.length} rows`); });
  };

  return (
    <>
      <PageTitle title="Internship credits" desc={`${rules.map((r) => `${r.label} Year ${r.year}`).join(" · ")} · submissions close ${fmtDay(deadline)} (${dl < 0 ? "closed" : `${dl} days left`})`}>
        <Button variant="outline" onClick={() => setRulesOpen(true)}><Settings2 className="mr-1 h-4 w-4" />Credit rules</Button>
        <Button onClick={exportAll}><Download className="mr-1 h-4 w-4" />Export to Excel</Button>
      </PageTitle>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {tiles.map(([l, n, s, tone]) => (
          <button key={l} onClick={() => { setStatus(s); setPage(0); document.getElementById("cohort")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className={cn("rounded-xl border p-3 text-left shadow-soft transition-colors", status === s ? "border-primary bg-primary/10" : "bg-card hover:bg-secondary")}>
            <div className="text-xs text-muted-foreground">{l}</div><div className={cn("font-display text-2xl font-bold tabular", tone)}>{n.toLocaleString("en-IN")}</div>
            {s !== "all" && records.length > 0 && <div className="text-[11px] text-muted-foreground">{Math.round((n / records.length) * 100)}% of cohort</div>}
          </button>
        ))}
      </div>

      <Panel title="What needs you now" desc="Ordered by what unblocks the most students">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <Act icon={CheckCheck} tone="ok" n={pass.length} title="submissions pass every check" body="Hours, documents and the mentor's confirmation are all in." action={pass.length ? <Button size="sm" onClick={() => setBulk(true)}>Approve all {pass.length}</Button> : null} />
          <Act icon={AlertTriangle} tone="warn" n={look.length} title="need a closer look" body="Something is missing: hours, a document or the mentor's confirmation." action={look.length ? <Button size="sm" variant="outline" onClick={() => { setQueue("look"); setShown(10); document.getElementById("queue")?.scrollIntoView({ behavior: "smooth" }); }}>Review them</Button> : null} />
          <Act icon={ShieldCheck} tone="info" n={nocs.length} title="NOC requests" body="Students waiting for a No Objection Certificate before they start." action={nocs.length ? <Button size="sm" variant="outline" onClick={() => { setQueue("noc"); setShown(10); document.getElementById("queue")?.scrollIntoView({ behavior: "smooth" }); }}>See requests</Button> : null} />
          <Act icon={BellRing} tone="bad" n={none.length} title="have no internship yet" body={`${dl >= 0 ? `${dl} days before the deadline. ` : ""}${worst && worst["not-started"] ? `Most are in ${worst.dept} (${worst["not-started"]}).` : ""}`} action={none.length ? <Button size="sm" variant="outline" onClick={() => { audit("Institution admin", "Institution admin", "Reminded students without an internship", `${none.length} students`); toast.success(`Reminder sent to ${none.length} students on WhatsApp and email (demo)`); }}>Remind them</Button> : null} />
        </div>
        {loggingNoMentor > 0 && <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground"><UserCheck className="h-4 w-4 shrink-0" /><span>{loggingNoMentor} students are logging hours without a mentor's confirmation yet.</span><button className="whitespace-nowrap font-semibold text-primary" onClick={() => { audit("Institution admin", "Institution admin", "Reminded mentors", `${loggingNoMentor} students`); toast.success(`Mentors of ${loggingNoMentor} students reminded by email (demo)`); }}>Remind their mentors</button></p>}
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Panel title="Review queue" desc="Oldest first. The student sees your decision straight away." className="scroll-mt-24">
          <div id="queue" className="mb-3 flex flex-wrap gap-1.5">
            {([["pass", `Pass every check · ${pass.length}`], ["look", `Need a closer look · ${look.length}`], ["noc", `NOC requests · ${nocs.length}`]] as const).map(([k, l]) => (
              <button key={k} onClick={() => { setQueue(k); setShown(10); }} className={cn("rounded-full border px-3 py-1.5 text-sm", queue === k ? "border-primary bg-primary/10 font-semibold text-primary" : "hover:bg-secondary")}>{l}</button>
            ))}
          </div>
          {queue !== "noc" && queueList.length > 0 && <p className="mb-2 text-xs text-muted-foreground">Checks: H hours · O offer letter · C certificate · R report · M mentor's confirmation</p>}
          {queueList.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Nothing waiting here.</p> : (
            <ul className="divide-y rounded-xl border">
              {queueList.slice(0, shown).map((r) => queue === "noc" ? (
                <li key={r.studentId} className="flex flex-wrap items-center gap-3 px-3 py-3">
                  <Who r={r} />
                  <div className="min-w-0 flex-1 text-sm"><p className="font-medium">{r.nocRequested!.role}, {r.nocRequested!.org}</p><p className="text-xs text-muted-foreground">Asked {ago(r.nocRequested!.at)}</p></div>
                  <div className="flex gap-1.5">
                    <Button size="sm" onClick={() => { decideNoc(r, true); toast.success(`NOC issued to ${r.name}`); }}>Issue NOC</Button>
                    <Button size="sm" variant="ghost" onClick={() => { decideNoc(r, false, "Please speak to the placement cell first."); toast(`Declined. ${r.name} will see why.`); }}>Decline</Button>
                  </div>
                </li>
              ) : (
                <li key={r.studentId} className="flex flex-wrap items-center gap-3 px-3 py-3">
                  <Who r={r} />
                  <div className="min-w-0 flex-1 text-sm"><p className="truncate font-medium">{r.org}</p><p className="text-xs text-muted-foreground">{r.hours}/{r.target} h · sent {ago(r.submittedAt)}</p></div>
                  <Checks r={r} rule={ruleOf(r)} />
                  <Button size="sm" variant={queue === "pass" ? "outline" : "default"} onClick={() => setOpen(r)}>Review</Button>
                </li>
              ))}
            </ul>
          )}
          {queueList.length > shown && <button onClick={() => setShown(shown + 20)} className="mt-2 text-sm font-semibold text-primary">Show more ({queueList.length - shown} left)</button>}
        </Panel>

        <div className="space-y-6">
          <Panel title="By department" desc="Share of each department's cohort at each stage">
            <ul className="space-y-3">
              {depts.map((d) => (
                <li key={d.dept}>
                  <div className="flex items-baseline justify-between text-sm"><button onClick={() => { setDept(d.dept); setStatus("all"); setPage(0); document.getElementById("cohort")?.scrollIntoView({ behavior: "smooth" }); }} className="font-medium hover:text-primary">{d.dept}</button><span className="text-xs text-muted-foreground tabular">{d.approvedPct}% approved · {d["not-started"]} with none · {d.total}</span></div>
                  <div className="mt-1 flex h-2.5 overflow-hidden rounded-full bg-secondary">{STATUS_ORDER.map((s) => d[s] > 0 && <span key={s} className={BAR[s]} style={{ width: `${(d[s] / d.total) * 100}%` }} title={`${STATUS_LABEL[s]}: ${d[s]}`} />)}</div>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">{STATUS_ORDER.map((s) => <span key={s} className="flex items-center gap-1"><span className={cn("h-2 w-2 rounded-full", BAR[s])} />{STATUS_LABEL[s]}</span>)}</div>
          </Panel>
          <Panel title="Where students interned" desc={`${mix.total.toLocaleString("en-IN")} students with an internship`}>
            <div className="mb-4 grid grid-cols-3 gap-2 text-center text-sm">
              {[["On campus", mix.onCampus], ["Companies", mix.company], ["Remote", mix.remote]].map(([l, n]) => <div key={l} className="rounded-lg bg-secondary p-2"><div className="font-display text-lg font-bold tabular">{mix.total ? Math.round(((n as number) / mix.total) * 100) : 0}%</div><div className="text-xs text-muted-foreground">{l}</div></div>)}
            </div>
            <ol className="space-y-1.5">{orgs.map((o, idx) => <li key={o.org} className="flex items-center gap-2 text-sm"><span className="w-4 text-xs text-muted-foreground tabular">{idx + 1}</span><span className="min-w-0 flex-1 truncate">{o.org}</span><span className="font-semibold tabular">{o.count}</span></li>)}</ol>
            <p className="mt-3 text-xs text-muted-foreground">{mix.total ? Math.round((mix.viaNxtintern / mix.total) * 100) : 0}% of internships outside the campus were found on Nxtintern.</p>
          </Panel>
        </div>
      </div>

      <Panel title="Every student in the cohort" desc="Search, filter and open any student's file" className="scroll-mt-24">
        <div id="cohort" className="mb-3 grid gap-2 md:grid-cols-[1fr_auto_auto]">
          <div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="Search name, roll no or organisation" className="pl-8" aria-label="Search students" /></div>
          <Select value={dept} onValueChange={(v) => { setDept(v); setPage(0); }}><SelectTrigger className="md:w-48" aria-label="Department"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All departments</SelectItem>{depts.map((d) => <SelectItem key={d.dept} value={d.dept}>{d.dept}</SelectItem>)}</SelectContent></Select>
          <Select value={status} onValueChange={(v) => { setStatus(v as CreditStatus | "all"); setPage(0); }}><SelectTrigger className="md:w-48" aria-label="Status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Every status</SelectItem>{STATUS_ORDER.map((s) => <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>)}</SelectContent></Select>
        </div>
        {(status !== "all" || dept !== "all" || q) && <button onClick={() => { setStatus("all"); setDept("all"); setQ(""); setPage(0); }} className="mb-3 inline-flex items-center gap-1 text-sm text-primary"><X className="h-3.5 w-3.5" />Clear filters</button>}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Student</TableHead><TableHead className="hidden md:table-cell">Department</TableHead><TableHead>Status</TableHead><TableHead className="hidden lg:table-cell">Organisation</TableHead><TableHead className="text-right">Hours</TableHead><TableHead className="hidden text-right sm:table-cell">Updated</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {view.map((r) => (
                <TableRow key={r.studentId}>
                  <TableCell><div className="font-medium">{r.name}{r.live && <Badge className="ml-2" variant="secondary">This browser</Badge>}</div><div className="text-xs text-muted-foreground">{r.rollNo}</div></TableCell>
                  <TableCell className="hidden md:table-cell">{r.dept}</TableCell>
                  <TableCell><span className={cn("whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold", TONE[r.status])}>{STATUS_LABEL[r.status]}</span></TableCell>
                  <TableCell className="hidden max-w-[220px] truncate lg:table-cell">{r.org ?? "—"}</TableCell>
                  <TableCell className="text-right tabular">{r.hours}/{r.target}</TableCell>
                  <TableCell className="hidden text-right text-xs text-muted-foreground sm:table-cell">{ago(r.reviewedAt ?? r.submittedAt) || "—"}</TableCell>
                  <TableCell className="text-right">{r.status !== "not-started" && <Button size="sm" variant="ghost" onClick={() => setOpen(r)}>Open</Button>}</TableCell>
                </TableRow>
              ))}
              {!view.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">No students match these filters.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
          <span>{list.length.toLocaleString("en-IN")} students</span>
          <div className="flex items-center gap-2"><Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button><span className="tabular">{page + 1} / {pages}</span><Button size="sm" variant="outline" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</Button></div>
        </div>
      </Panel>

      {open && <ReviewDialog r={records.find((x) => x.studentId === open.studentId) ?? open} rule={ruleOf(open)} onClose={() => setOpen(null)} />}
      <AlertDialog open={bulk} onOpenChange={setBulk}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Approve {pass.length} submissions?</AlertDialogTitle><AlertDialogDescription>Each one has the required hours, every document and the mentor's confirmation. Students see the approval straight away.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => approveMany(pass)}>Approve {pass.length}</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <RulesDialog open={rulesOpen} onOpenChange={setRulesOpen} />
    </>
  );
}

function Act({ icon: Icon, tone, n, title, body, action }: { icon: typeof Check; tone: "ok" | "warn" | "info" | "bad"; n: number; title: string; body: string; action: React.ReactNode }) {
  const c = { ok: "text-success", warn: "text-gold-foreground", info: "text-primary", bad: "text-destructive" }[tone];
  return (
    <div className="flex flex-col gap-2 rounded-xl border p-4">
      <p className="flex items-center gap-2"><Icon className={cn("h-5 w-5", c)} /><span className={cn("font-display text-2xl font-bold tabular", c)}>{n.toLocaleString("en-IN")}</span></p>
      <p className="text-sm font-semibold leading-snug">{title}</p>
      <p className="flex-1 text-xs text-muted-foreground">{body}</p>
      {action && <div>{action}</div>}
    </div>
  );
}
function Who({ r }: { r: CohortRecord }) {
  return <div className="w-44 min-w-0"><div className="truncate text-sm font-semibold">{r.name}{r.live && <Badge className="ml-1.5 px-1.5 py-0 text-[10px]" variant="secondary">This browser</Badge>}</div><p className="truncate text-xs text-muted-foreground">{r.rollNo} · {r.dept}</p></div>;
}
function Checks({ r, rule }: { r: CohortRecord; rule: CreditRule }) {
  return <div className="flex gap-1">{recordChecks(r, rule).map((c) => <span key={c.k} title={c.label} className={cn("grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold", c.done ? "bg-accent text-teal-deep" : "bg-coral/15 text-coral-deep")}>{c.k === "hours" ? "H" : c.k === "mentor" ? "M" : (c.k.slice(4, 5).toUpperCase())}</span>)}</div>;
}

function ReviewDialog({ r, rule, onClose }: { r: CohortRecord; rule: CreditRule; onClose: () => void }) {
  const [note, setNote] = useState("");
  const checks = recordChecks(r, rule);
  const f = r.live ? liveFile() : null;
  const canDecide = r.status === "submitted" || r.status === "ready" || r.status === "changes";
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{r.name} · {STATUS_LABEL[r.status]}</DialogTitle>
          <DialogDescription>{r.rollNo} · {programmeOf(r.dept)}, Year {r.year}{r.submittedAt ? ` · sent ${ago(r.submittedAt)}` : ""}</DialogDescription>
        </DialogHeader>
        <ul className="grid gap-2 sm:grid-cols-2">
          {checks.map((c) => <li key={c.k} className={cn("flex items-center gap-2 rounded-lg px-3 py-2 text-sm", c.done ? "bg-accent text-teal-deep" : "bg-coral/10 text-coral-deep")}>{c.done ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}{c.label}</li>)}
        </ul>
        {f ? forCredit(f).map((i) => (
          <div key={i.id} className="space-y-2 rounded-xl border p-3 text-sm">
            <p className="font-semibold">{i.role}, {i.org} <span className="font-normal text-muted-foreground">· {i.mode} · {fmtDay(i.start)} to {fmtDay(i.end)}</span></p>
            <p className="text-muted-foreground">Mentor: {i.mentor} ({i.mentorEmail}) · {mentorCovers(i) ? `confirmed ${i.mentorOk!.hours} hours on ${fmtDay(i.mentorOk!.at)}` : "not confirmed"}</p>
            <p className="flex flex-wrap gap-2">{rule.docs.map((d: DocKind) => <span key={d} className={cn("flex items-center gap-1 rounded-full px-2 py-0.5 text-xs", i.docs[d] ? "bg-secondary" : "bg-coral/10 text-coral-deep")}><FileText className="h-3 w-3" />{i.docs[d]?.name ?? `${DOC_LABEL[d]} missing`}</span>)}</p>
            {i.learned && <p><span className="font-medium">What they learned:</span> {i.learned}</p>}
            <details><summary className="cursor-pointer font-medium text-primary">Weekly log · {i.entries.length} entries, {internHours(i)} hours</summary>
              <ul className="mt-2 divide-y rounded-lg border">{[...i.entries].sort((a, b) => a.date.localeCompare(b.date)).map((e) => <li key={e.id} className="flex gap-3 px-2 py-1.5"><span className="w-24 shrink-0 text-muted-foreground">{fmtDay(e.date)}</span><span className="w-10 shrink-0 font-semibold tabular">{e.hours} h</span><span>{e.note}</span></li>)}</ul>
            </details>
          </div>
        )) : (
          <div className="rounded-xl border p-3 text-sm">
            <p className="font-semibold">{r.role}, {r.org} <span className="font-normal text-muted-foreground">· {r.mode}</span></p>
            <p className="text-muted-foreground">{r.hours} hours logged · documents: {r.docs.map((d) => DOC_LABEL[d]).join(", ") || "none"}</p>
          </div>
        )}
        {r.note && <p className="rounded-lg bg-coral/10 p-3 text-sm text-coral-deep"><b>Your earlier note:</b> {r.note}</p>}
        {canDecide && <div className="space-y-1"><Label htmlFor="rv-note">Note to the student (needed to ask for changes)</Label><Textarea id="rv-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. The certificate doesn't show the dates. Upload a version that does." /></div>}
        <DialogFooter className="gap-2 sm:justify-between">
          {f ? <Button variant="ghost" onClick={() => { if (!openPrintable(summaryHtml({ name: r.name, rollNo: r.rollNo, programme: programmeOf(r.dept), year: r.year, college: INST_COLLEGE_NAME }, f, rule))) toast("Allow pop-ups to open the summary"); }}><Printer className="mr-1 h-4 w-4" />Print summary</Button> : <span />}
          {canDecide && <div className="flex gap-2">
            <Button variant="outline" onClick={() => { if (!note.trim()) { toast.error("Add a note so the student knows what to fix"); return; } askChanges(r, note.trim()); toast(`${r.name} will see your note`); onClose(); }}>Ask for changes</Button>
            <Button disabled={!checks.every((c) => c.done)} title={checks.every((c) => c.done) ? undefined : "Every check must pass first"} onClick={() => { approve(r); toast.success(`${rule.credits} credits approved for ${r.name}`); onClose(); }}>Approve {rule.credits} credits</Button>
          </div>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RulesDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const rules = creditRulesStore.use();
  const [draft, setDraft] = useState<CreditRule[]>(rules);
  const upd = (id: string, p: Partial<CreditRule>) => setDraft((d) => d.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const save = () => {
    if (draft.some((r) => !(r.hours > 0 && r.credits > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(r.deadline))) { toast.error("Every rule needs hours, credits and a deadline"); return; }
    creditRulesStore.set(() => draft); audit("Institution admin", "Institution admin", "Changed internship credit rules", draft.map((r) => `${r.label}: ${r.hours} h / ${r.credits} credits`).join("; "));
    toast.success("Rules saved. Students see them straight away."); onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={(v) => { if (v) setDraft(rules); onOpenChange(v); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>Internship credit rules</DialogTitle><DialogDescription>What each programme must submit. Students see these on their Internship credits tab.</DialogDescription></DialogHeader>
        <div className="space-y-4">
          {draft.map((r) => (
            <fieldset key={r.id} className="space-y-3 rounded-xl border p-4">
              <legend className="px-1 font-semibold">{r.label} · Year {r.year}</legend>
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="space-y-1"><Label className="text-xs">Hours</Label><Input type="number" min={1} value={r.hours} onChange={(e) => upd(r.id, { hours: Number(e.target.value) })} /></div>
                <div className="space-y-1"><Label className="text-xs">Credits</Label><Input type="number" min={1} value={r.credits} onChange={(e) => upd(r.id, { credits: Number(e.target.value) })} /></div>
                <div className="space-y-1"><Label className="text-xs">After semester</Label><Input type="number" min={1} max={8} value={r.afterSemester} onChange={(e) => upd(r.id, { afterSemester: Number(e.target.value) })} /></div>
                <div className="space-y-1"><Label className="text-xs">Submit by</Label><Input type="date" value={r.deadline} onChange={(e) => upd(r.id, { deadline: e.target.value })} /></div>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {(Object.keys(DOC_LABEL) as DocKind[]).map((d) => <label key={d} className="flex items-center gap-2"><Switch checked={r.docs.includes(d)} onCheckedChange={(v) => upd(r.id, { docs: v ? [...r.docs, d] : r.docs.filter((x) => x !== d) })} />{DOC_LABEL[d]}</label>)}
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                <label className="flex items-center gap-2"><Switch checked={r.mentorConfirm} onCheckedChange={(v) => upd(r.id, { mentorConfirm: v })} />Mentor confirms hours</label>
                <label className="flex items-center gap-2"><Switch checked={r.combine} onCheckedChange={(v) => upd(r.id, { combine: v })} />Hours from several internships add up</label>
                <label className="flex items-center gap-2"><Switch checked={r.noc} onCheckedChange={(v) => upd(r.id, { noc: v })} />NOC needed for outside internships</label>
              </div>
            </fieldset>
          ))}
        </div>
        <DialogFooter><Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={save}>Save rules</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
