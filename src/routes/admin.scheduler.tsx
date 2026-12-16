import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageTitle, Panel, ago, fmtTime } from "@/components/PortalShell";
import { adminAudit, autoCloseStore, closedStore, enginesStore, runLogsStore, schedulesStore, simulateRun, sourcesStore, uid } from "@/lib/demo-stores";
import { allOpportunitiesNow } from "@/lib/live-opps";
import { wouldClose } from "@/lib/auto-close";
import type { AutoCloseRule, Schedule } from "@/lib/seed";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/scheduler")({
  head: () => pageHead("Scheduler & auto-close", "When each scraper runs, with which engine, and the rules that close expired opportunities."),
  component: Scheduler,
});

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const HOURS = [1, 2, 3, 4, 6, 8, 12];
const describe = (j: Schedule) => j.kind === "daily" ? `Daily at ${j.at}` : j.kind === "weekly" ? `Every ${j.weekday} at ${j.at}` : `Every ${j.everyHrs}h`;
const cronOf = (j: Schedule) => { const [h, m] = (j.at ?? "06:00").split(":"); return j.kind === "daily" ? `${+m!} ${+h!} * * *` : j.kind === "weekly" ? `${+m!} ${+h!} * * ${DAYS.indexOf(j.weekday ?? "Monday") + 1}` : `0 */${j.everyHrs} * * *`; };
const nextOf = (j: Schedule) => new Date(Date.now() + (j.kind === "hours" ? j.everyHrs : j.kind === "daily" ? 24 : 168) * 3600000 * 0.6).toISOString();
const RULE_PARAM: Record<NonNullable<AutoCloseRule["kind"]>, string> = { deadline: "Grace period (hours after deadline)", "dead-link": "Failed link checks in a row", "closed-text": "Page checks showing 'closed'", stale: "Days with no deadline and not seen again" };

function Scheduler() {
  const jobs = schedulesStore.use(); const rules = autoCloseStore.use(); const sources = sourcesStore.use(); const engines = enginesStore.use(); const logs = runLogsStore.use();
  const [edit, setEdit] = useState<Schedule | null>(null); const [rule, setRule] = useState<AutoCloseRule | null>(null);
  const [preview, setPreview] = useState<{ rule: AutoCloseRule; items: { id: string; title: string; company: string }[] } | null>(null);
  const runJob = (j: Schedule) => {
    const srcs = sources.filter((s) => j.sourceIds?.includes(s.id) && s.active);
    if (!srcs.length) { toast.error("No active sources in this schedule"); return; }
    let n = 0; srcs.forEach((s) => { const e = engines.find((x) => x.id === (j.engineId || s.engineId)); if (e?.enabled) n += simulateRun(s, e.name, `Schedule: ${j.name}`).new; });
    schedulesStore.set((l) => l.map((x) => x.id === j.id ? { ...x, lastRun: new Date().toISOString(), nextRun: nextOf(x) } : x));
    toast.success(`${j.name}: ${srcs.length} sources run, ${n} new items in the validator queue`);
  };
  const runRule = (r: AutoCloseRule) => {
    const items = wouldClose(r, allOpportunitiesNow(), closedStore.get()); const t = new Date().toISOString();
    closedStore.set((c) => ({ ...c, ...Object.fromEntries(items.map((o) => [o.id, r.kind === "deadline" ? o.deadline! : t])) }));
    autoCloseStore.set((l) => l.map((x) => x.id === r.id ? { ...x, lastRun: t, closedLast7d: x.closedLast7d + items.length } : x));
    adminAudit("Ran auto-close rule", `${r.name} — closed ${items.length}`); toast.success(`${r.name}: ${items.length} closed`); setPreview(null);
  };
  return (
    <>
      <PageTitle title="Scheduler & auto-close" desc="When scrapers run over your sources, and how expired items are closed for students.">
        <Button onClick={() => setEdit({ id: "", name: "", cron: "", everyHrs: 4, nextRun: "", enabled: true, sources: 0, sourceIds: [], kind: "hours", at: "06:00", weekday: "Monday", quiet: "", retries: 2, retryWaitMin: 15 })}><Plus className="mr-1 h-4 w-4" />New schedule</Button>
      </PageTitle>
      <Panel title="Scraper schedules" desc="Each schedule runs its sources with their own engine unless you pick one engine for all.">
        <div className="space-y-3">{jobs.map((j) => {
          const srcs = sources.filter((s) => j.sourceIds?.includes(s.id)); const eng = engines.find((e) => e.id === j.engineId);
          const hist = logs.filter((l) => l.trigger === `Schedule: ${j.name}`).slice(0, 3);
          return (
          <div key={j.id} className="rounded-lg border p-3">
            <div className="flex flex-wrap items-center gap-3">
              <Switch aria-label={`${j.name} on`} checked={j.enabled} onCheckedChange={(v) => { schedulesStore.set((s) => s.map((x) => x.id === j.id ? { ...x, enabled: v } : x)); adminAudit(v ? "Resumed schedule" : "Paused schedule", j.name); }} />
              <div className="min-w-0 flex-1"><div className="font-medium">{j.name}</div><div className="text-xs text-muted-foreground">{describe(j)} · <span className="font-mono">{j.cron}</span> · {eng ? eng.name : "Each source's engine"}{j.quiet ? ` · quiet ${j.quiet}` : ""} · {j.retries ?? 0} retries</div></div>
              <div className="w-40 text-sm">{j.enabled ? <>Next <span className="font-medium">{ago(j.nextRun)}</span><div className="text-xs text-muted-foreground">Last {j.lastRun ? ago(j.lastRun) : "never"}</div></> : <span className="text-muted-foreground">Paused</span>}</div>
              <Button size="sm" variant="outline" disabled={!j.enabled} onClick={() => runJob(j)}><Play className="mr-1 h-3.5 w-3.5" />Run now</Button>
              <Button size="icon" variant="ghost" aria-label="Edit schedule" onClick={() => setEdit(j)}><Pencil className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" aria-label="Delete schedule" onClick={() => { schedulesStore.set((s) => s.filter((x) => x.id !== j.id)); adminAudit("Deleted schedule", j.name); }}><Trash2 className="h-4 w-4" /></Button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">{srcs.map((s) => <Badge key={s.id} variant="secondary">{s.name}</Badge>)}{!srcs.length && <span className="text-xs text-destructive">No sources picked</span>}</div>
            {hist.length > 0 && <div className="mt-2 text-xs text-muted-foreground">Recent: {hist.map((h) => `${h.source} ${h.status} (${h.found}) ${fmtTime(h.startedAt)}`).join(" · ")}</div>}
          </div>); })}</div>
        <Link to="/admin/sources" className="mt-3 inline-block text-sm font-medium text-primary">See all run logs →</Link>
      </Panel>
      <Panel title="Auto-close rules" desc="Run hourly on every live opportunity. Closed items show as Closed for students.">
        <div className="space-y-3">{rules.map((r) => (
          <div key={r.id} className="flex flex-wrap items-start gap-3 rounded-lg border p-3">
            <Switch aria-label={`${r.name} on`} checked={r.enabled} onCheckedChange={(v) => { autoCloseStore.set((s) => s.map((x) => x.id === r.id ? { ...x, enabled: v } : x)); adminAudit(v ? "Enabled auto-close rule" : "Disabled auto-close rule", r.name); }} />
            <div className="min-w-0 flex-1"><div className="font-medium">{r.name}</div><div className="text-sm text-muted-foreground">{r.description}</div>{r.kind && <div className="mt-1 text-xs">{RULE_PARAM[r.kind]}: <span className="font-semibold">{r.param}</span>{r.lastRun ? ` · last run ${ago(r.lastRun)}` : ""}</div>}</div>
            <div className="text-right"><div className="font-display text-lg font-bold">{r.closedLast7d}</div><div className="text-xs text-muted-foreground">closed (7d)</div></div>
            <div className="flex w-full justify-end gap-1 sm:w-auto">
              <Button size="sm" variant="ghost" onClick={() => setPreview({ rule: r, items: wouldClose(r, allOpportunitiesNow(), closedStore.get()) })}><Eye className="mr-1 h-4 w-4" />Preview</Button>
              <Button size="sm" variant="outline" disabled={!r.enabled} onClick={() => runRule(r)}><Play className="mr-1 h-3.5 w-3.5" />Run now</Button>
              <Button size="icon" variant="ghost" aria-label="Edit rule" onClick={() => setRule(r)}><Pencil className="h-4 w-4" /></Button>
            </div>
          </div>
        ))}</div>
      </Panel>
      {edit && <ScheduleDialog value={edit} onClose={() => setEdit(null)} />}
      <Dialog open={!!rule} onOpenChange={(o) => !o && setRule(null)}><DialogContent><DialogHeader><DialogTitle>Edit rule</DialogTitle></DialogHeader>
        {rule && <div className="grid gap-3">
          <div className="space-y-1.5"><Label>Name</Label><Input value={rule.name} onChange={(e) => setRule({ ...rule, name: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Description</Label><Input value={rule.description} onChange={(e) => setRule({ ...rule, description: e.target.value })} /></div>
          {rule.kind && <div className="space-y-1.5"><Label>{RULE_PARAM[rule.kind]}</Label><Input type="number" min={0} value={rule.param ?? 0} onChange={(e) => setRule({ ...rule, param: Number(e.target.value) })} /></div>}
        </div>}
        <DialogFooter><Button onClick={() => { if (rule) { autoCloseStore.set((l) => l.map((x) => x.id === rule.id ? rule : x)); adminAudit("Edited auto-close rule", `${rule.name} → ${rule.param}`); toast.success("Rule saved"); } setRule(null); }}>Save rule</Button></DialogFooter></DialogContent></Dialog>
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}><DialogContent><DialogHeader><DialogTitle>{preview?.rule.name}: {preview?.items.length} would close now</DialogTitle></DialogHeader>
        <ul className="max-h-72 divide-y overflow-y-auto text-sm">{preview?.items.map((o) => <li key={o.id} className="py-2">{o.title} <span className="text-muted-foreground">· {o.company}</span></li>)}{!preview?.items.length && <li className="py-2 text-muted-foreground">Nothing to close right now.</li>}</ul>
        <DialogFooter><Button disabled={!preview?.items.length || !preview?.rule.enabled} onClick={() => preview && runRule(preview.rule)}>Close {preview?.items.length} now</Button></DialogFooter></DialogContent></Dialog>
    </>
  );
}

function ScheduleDialog({ value, onClose }: { value: Schedule; onClose: () => void }) {
  const sources = sourcesStore.use(); const engines = enginesStore.use();
  const [v, setV] = useState(value);
  const ids = v.sourceIds ?? [];
  const save = () => {
    if (!v.name.trim()) { toast.error("Name the schedule"); return; }
    if (!ids.length) { toast.error("Pick at least one source"); return; }
    const next = { ...v, cron: cronOf(v), sources: ids.length, nextRun: v.nextRun || nextOf(v) };
    if (v.id) schedulesStore.set((s) => s.map((x) => x.id === v.id ? next : x)); else schedulesStore.set((s) => [...s, { ...next, id: uid() }]);
    adminAudit(v.id ? "Edited schedule" : "Created schedule", `${v.name} — ${describe(v)}`); toast.success("Schedule saved"); onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg"><DialogHeader><DialogTitle>{v.id ? "Edit schedule" : "New schedule"}</DialogTitle></DialogHeader>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2"><Label>Name</Label><Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></div>
        <div className="space-y-1.5"><Label>Runs</Label><Select value={v.kind ?? "hours"} onValueChange={(k) => setV({ ...v, kind: k as Schedule["kind"] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="hours">Every few hours</SelectItem><SelectItem value="daily">Daily</SelectItem><SelectItem value="weekly">Weekly</SelectItem></SelectContent></Select></div>
        {v.kind === "hours" || !v.kind ? <div className="space-y-1.5"><Label>Every</Label><Select value={String(v.everyHrs)} onValueChange={(h) => setV({ ...v, everyHrs: Number(h) })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{HOURS.map((h) => <SelectItem key={h} value={String(h)}>{h} hours</SelectItem>)}</SelectContent></Select></div>
          : <div className="space-y-1.5"><Label>At (IST)</Label><Input type="time" value={v.at ?? "06:00"} onChange={(e) => setV({ ...v, at: e.target.value })} /></div>}
        {v.kind === "weekly" && <div className="space-y-1.5"><Label>On</Label><Select value={v.weekday ?? "Monday"} onValueChange={(d) => setV({ ...v, weekday: d })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{DAYS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select></div>}
        <div className="space-y-1.5"><Label>Engine</Label><Select value={v.engineId || "each"} onValueChange={(e) => setV({ ...v, engineId: e === "each" ? undefined : e })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="each">Each source's own engine</SelectItem>{engines.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label>Quiet hours (no runs)</Label><Input value={v.quiet ?? ""} onChange={(e) => setV({ ...v, quiet: e.target.value })} placeholder="00:00-05:00" /></div>
        <div className="space-y-1.5"><Label>Retries if a run fails</Label><Input type="number" min={0} max={5} value={v.retries ?? 0} onChange={(e) => setV({ ...v, retries: Number(e.target.value) })} /></div>
        <div className="space-y-1.5"><Label>Wait between retries (min)</Label><Input type="number" min={1} value={v.retryWaitMin ?? 15} onChange={(e) => setV({ ...v, retryWaitMin: Number(e.target.value) })} /></div>
        <div className="space-y-1.5 sm:col-span-2"><Label>Sources</Label><div className="grid grid-cols-2 gap-1.5">{sources.map((s) => <label key={s.id} className="flex items-center gap-1.5 text-sm"><Checkbox checked={ids.includes(s.id)} onCheckedChange={(c) => setV({ ...v, sourceIds: c ? [...ids, s.id] : ids.filter((x) => x !== s.id) })} />{s.name}{!s.active && <span className="text-xs text-muted-foreground">(off)</span>}</label>)}</div></div>
        <p className="font-mono text-xs text-muted-foreground sm:col-span-2">cron: {cronOf(v)}</p>
      </div>
      <DialogFooter><Button onClick={save}>Save schedule</Button></DialogFooter></DialogContent></Dialog>
  );
}
