import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { PageTitle, Stat, ago, fmtTime } from "@/components/PortalShell";
import { adminAudit, queueStore, enginesStore, runLogsStore, simulateRun, sourcesStore, uid } from "@/lib/demo-stores";
import { SOURCE_ISSUE_REASONS, type DetailKind, type QueueItem, type RunLog, type Source } from "@/lib/seed";
import { DENYLIST, buildAgentRequest } from "@/lib/extraction";
import { detailCounts } from "@/lib/details";
import { CATEGORIES } from "@/lib/data";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/sources")({
  head: () => pageHead("Source bank & run logs", "Websites and searches the scrapers cover, which engine reads each one, and every run's result."),
  component: Sources,
});

const blank = (engineId: string): Source => ({ id: "", name: "", url: "https://", category: "Mixed", frequencyHrs: 4, active: true, lastRun: new Date().toISOString(), lastStatus: "success", itemsLast: 0, engineId, trust: "queue", dedupe: "title+org", config: {} });
const DETAIL_KINDS: [DetailKind, string][] = [["eligibility", "Eligibility rules"], ["skills", "Skills"], ["questions", "Application form questions"], ["rounds", "Rounds and prep (other sites)"]];
const split = (v?: string) => (v ?? "").split(",").map((x) => x.trim()).filter(Boolean);
/** Share of checked details validators kept exactly as the scraper found them. */
function detailAccuracy(items: QueueItem[]) {
  let kept = 0, checked = 0;
  for (const q of items) { const n = detailCounts(q.parsed.details); kept += n.confirmed; checked += n.confirmed + n.edited + n.removed; }
  return checked ? { pct: Math.round((kept / checked) * 100), checked } : null;
}
const statusBadge = (s: string) => <Badge variant={s === "failed" ? "destructive" : s === "partial" ? "outline" : "secondary"} className="capitalize">{s}</Badge>;

function Sources() {
  const list = sourcesStore.use(); const engines = enginesStore.use(); const runs = runLogsStore.use();
  const [edit, setEdit] = useState<Source | null>(null);
  const [f, setF] = useState({ status: "all", source: "all", engine: "all", days: "1" });
  const [detail, setDetail] = useState<RunLog | null>(null);
  const engineOf = (s: Source) => engines.find((e) => e.id === s.engineId);
  const runNow = (s: Source) => { const e = engineOf(s); if (!e?.enabled) { toast.error(`${e?.name ?? "Engine"} is switched off in Scraper engines`); return; } const l = simulateRun(s, e.name); toast.success(`${s.name}: ${l.found} found, ${l.new} sent to the validator queue`); };
  const queue = queueStore.use();
  const sentBack = queue.filter((q) => q.status === "rejected" && SOURCE_ISSUE_REASONS.includes(q.reason ?? ""));
  const since = Date.now() - Number(f.days) * 864e5;
  const day = runs.filter((r) => +new Date(r.startedAt) >= Date.now() - 864e5);
  const shown = runs.filter((r) => (f.status === "all" || r.status === f.status) && (f.source === "all" || r.source === f.source) && (f.engine === "all" || r.engine === f.engine) && +new Date(r.startedAt) >= since);
  return (
    <>
      <PageTitle title="Sources & run logs" desc="Each source picks a scraper engine. Every new item goes to the validator queue; students only see it after a validator approves and posts it.">
        <Button variant="outline" asChild><Link to="/admin/engines">Scraper engines</Link></Button>
        <Button onClick={() => setEdit(blank(engines[0]?.id ?? ""))}><Plus className="mr-1 h-4 w-4" />Add source</Button>
      </PageTitle>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Active sources" value={list.filter((s) => s.active).length} /><Stat label="Runs (24h)" value={day.length} />
        <Stat label="Failed runs (24h)" value={day.filter((r) => r.status === "failed").length} tone="danger" /><Stat label="New items (24h)" value={day.reduce((s, r) => s + r.new, 0)} />
      </div>
      <Tabs defaultValue="bank">
        <TabsList><TabsTrigger value="bank">Source bank</TabsTrigger><TabsTrigger value="runs">Run logs</TabsTrigger><TabsTrigger value="back">Source issues ({sentBack.length})</TabsTrigger></TabsList>
        <TabsContent value="back" className="overflow-x-auto rounded-xl border bg-card"><Table>
          <TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Source</TableHead><TableHead>Reason</TableHead><TableHead className="hidden md:table-cell">By</TableHead><TableHead className="text-right">When</TableHead></TableRow></TableHeader>
          <TableBody>{sentBack.length === 0 && <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">No source or link problems flagged by validators.</TableCell></TableRow>}
            {sentBack.map((q) => <TableRow key={q.id}><TableCell><Link to="/validator/$id" params={{ id: q.id }} className="font-medium hover:text-primary">{q.parsed.title}</Link>{q.note && <div className="text-xs text-muted-foreground">{q.note}</div>}</TableCell><TableCell>{q.sourceName}</TableCell><TableCell>{q.reason}</TableCell><TableCell className="hidden md:table-cell">{q.reviewer}</TableCell><TableCell className="text-right text-muted-foreground">{q.reviewedAt ? ago(q.reviewedAt) : "—"}</TableCell></TableRow>)}
          </TableBody></Table></TabsContent>
        <TabsContent value="bank" className="overflow-x-auto rounded-xl border bg-card"><Table>
          <TableHeader><TableRow><TableHead>Source</TableHead><TableHead>Engine</TableHead><TableHead className="hidden md:table-cell">Category</TableHead><TableHead className="hidden lg:table-cell">Details kept as found</TableHead><TableHead>Last run</TableHead><TableHead>Active</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{list.map((s) => { const e = engineOf(s); return (
            <TableRow key={s.id} className={s.active ? "" : "opacity-60"}><TableCell><div className="font-medium">{s.name}</div><div className="font-mono text-xs text-muted-foreground">{s.url}</div></TableCell>
              <TableCell><div className="text-sm">{e?.name ?? "—"}</div>{e?.kind === "ai-search" && <div className="text-xs text-muted-foreground">{s.config?.model ?? e.defaultModel}</div>}{e && e.keyStatus === "not-added" && <Badge variant="outline" className="mt-0.5 text-[10px]">Key not added</Badge>}</TableCell>
              <TableCell className="hidden md:table-cell">{s.category}</TableCell>
              <TableCell className="hidden lg:table-cell text-sm">{(() => { const a = detailAccuracy(queue.filter((q) => q.sourceName === s.name)); return a ? <span title={`Out of ${a.checked} details validators checked`}>{a.pct}% <span className="text-xs text-muted-foreground">of {a.checked}</span></span> : <span className="text-muted-foreground" title="No details checked yet for this source">—</span>; })()}</TableCell>
              <TableCell><div className="flex items-center gap-2">{statusBadge(s.lastStatus)}<span className="text-xs text-muted-foreground">{ago(s.lastRun)} · {s.itemsLast}</span></div></TableCell>
              <TableCell><Switch aria-label={`${s.name} active`} checked={s.active} onCheckedChange={(v) => { sourcesStore.set((x) => x.map((y) => y.id === s.id ? { ...y, active: v } : y)); adminAudit(v ? "Enabled source" : "Retired source", s.name); }} /></TableCell>
              <TableCell className="whitespace-nowrap text-right"><Button size="sm" variant="ghost" aria-label={`Run ${s.name} now`} disabled={!s.active} onClick={() => runNow(s)}><Play className="h-4 w-4" /></Button><Button size="sm" variant="ghost" onClick={() => setEdit(s)}>Edit</Button></TableCell></TableRow>
          ); })}</TableBody></Table></TabsContent>
        <TabsContent value="runs" className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Select value={f.days} onValueChange={(v) => setF({ ...f, days: v })}><SelectTrigger className="w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="1">Last 24 hours</SelectItem><SelectItem value="7">Last 7 days</SelectItem><SelectItem value="30">Last 30 days</SelectItem></SelectContent></Select>
            <Select value={f.source} onValueChange={(v) => setF({ ...f, source: v })}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All sources</SelectItem>{list.map((s) => <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>)}</SelectContent></Select>
            <Select value={f.engine} onValueChange={(v) => setF({ ...f, engine: v })}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All engines</SelectItem>{engines.map((e) => <SelectItem key={e.id} value={e.name}>{e.name}</SelectItem>)}</SelectContent></Select>
            <Select value={f.status} onValueChange={(v) => setF({ ...f, status: v })}><SelectTrigger className="w-36"><SelectValue /></SelectTrigger><SelectContent>{["all", "success", "partial", "failed"].map((x) => <SelectItem key={x} value={x} className="capitalize">{x === "all" ? "Any status" : x}</SelectItem>)}</SelectContent></Select>
          </div>
          <div className="overflow-x-auto rounded-xl border bg-card"><Table>
            <TableHeader><TableRow><TableHead>Started</TableHead><TableHead>Source</TableHead><TableHead className="hidden md:table-cell">Engine</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Found</TableHead><TableHead className="hidden text-right sm:table-cell">New / upd. / dup.</TableHead></TableRow></TableHeader>
            <TableBody>{shown.map((r) => (
              <TableRow key={r.id} className="cursor-pointer" onClick={() => setDetail(r)}><TableCell className="text-xs">{fmtTime(r.startedAt)}<div className="text-muted-foreground">{r.durationSec}s · {r.trigger ?? "Schedule"}</div></TableCell><TableCell>{r.source}</TableCell><TableCell className="hidden text-sm md:table-cell">{r.engine}</TableCell><TableCell>{statusBadge(r.status)}</TableCell>
                <TableCell className="text-right">{r.found}</TableCell><TableCell className="hidden text-right sm:table-cell">{r.new} / {r.updated} / {r.duplicates ?? 0}</TableCell></TableRow>
            ))}</TableBody></Table>{!shown.length && <p className="p-4 text-sm text-muted-foreground">No runs match these filters.</p>}</div>
        </TabsContent>
      </Tabs>
      <Sheet open={!!detail} onOpenChange={(o) => !o && setDetail(null)}><SheetContent><SheetHeader><SheetTitle>{detail?.source} run</SheetTitle></SheetHeader>
        {detail && <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">{([["Started", fmtTime(detail.startedAt)], ["Duration", `${detail.durationSec}s`], ["Engine", detail.engine ?? "—"], ["Triggered by", detail.trigger ?? "Schedule"], ["Status", detail.status], ["Found", detail.found], ["New", detail.new], ["Updated", detail.updated], ["Duplicates", detail.duplicates ?? 0]] as const).map(([k, v]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-medium capitalize">{v}</dd></div>)}
          {detail.error && <div className="col-span-2 rounded-md bg-destructive/10 p-3 text-destructive">{detail.error}</div>}
          {detail.new > 0 && <Link to="/validator" className="col-span-2 text-sm font-medium text-primary">Review new items in the Validator queue →</Link>}</dl>}
      </SheetContent></Sheet>
      {edit && <SourceDialog value={edit} onClose={() => setEdit(null)} />}
    </>
  );
}

function SourceDialog({ value, onClose }: { value: Source; onClose: () => void }) {
  const engines = enginesStore.use();
  const [v, setV] = useState<Source>(value);
  const e = engines.find((x) => x.id === v.engineId);
  const cfg = v.config ?? {}; const setC = (k: keyof NonNullable<Source["config"]>, val: unknown) => setV({ ...v, config: { ...cfg, [k]: val } });
  const save = () => {
    if (!v.name.trim() || !/^https?:\/\//.test(v.url)) { toast.error("Add a name and a full URL"); return; }
    if (v.id) sourcesStore.set((s) => s.map((x) => x.id === v.id ? v : x)); else sourcesStore.set((s) => [...s, { ...v, id: uid() }]);
    adminAudit(v.id ? "Edited source" : "Added source", `${v.name} (${e?.name})`); toast.success("Source saved"); onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>{v.id ? "Edit source" : "Add source"}</DialogTitle></DialogHeader>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><Label>Name</Label><Input value={v.name} onChange={(x) => setV({ ...v, name: x.target.value })} /></div>
        <div className="space-y-1.5"><Label>Website or domain</Label><Input value={v.url} onChange={(x) => setV({ ...v, url: x.target.value })} /></div>
        <div className="space-y-1.5"><Label>Scraper engine</Label><Select value={v.engineId ?? ""} onValueChange={(x) => setV({ ...v, engineId: x })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{engines.map((x) => <SelectItem key={x.id} value={x.id}>{x.name}{x.enabled ? "" : " (off)"}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label>Default category</Label><Select value={v.category} onValueChange={(x) => setV({ ...v, category: x as Source["category"] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Mixed", ...CATEGORIES].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
        {e?.kind === "ai-search" && <>
          <div className="space-y-1.5"><Label>Model</Label><Select value={cfg.model ?? e.defaultModel} onValueChange={(x) => setC("model", x)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{e.models.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label>Look back</Label><Select value={cfg.recency ?? "week"} onValueChange={(x) => setC("recency", x)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="day">Past day</SelectItem><SelectItem value="week">Past week</SelectItem><SelectItem value="month">Past month</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Search prompt</Label><Textarea rows={3} value={cfg.prompt ?? ""} onChange={(x) => setC("prompt", x.target.value)} placeholder="What to find and which fields to return" /></div>
          <div className="space-y-2 rounded-lg border p-3 sm:col-span-2">
            <Label>Listing details to fetch</Label>
            <p className="text-xs text-muted-foreground">After a listing is found, a second search reads the employer's own page for these. Rounds also use a third search of other sites, marked “reported by past candidates”. Everything goes to the validator first.</p>
            <div className="grid gap-2 sm:grid-cols-2">{DETAIL_KINDS.map(([k, l]) => { const on = (cfg.details ?? []).includes(k); return (
              <label key={k} className="flex items-center gap-2 text-sm"><Switch checked={on} onCheckedChange={(x) => setC("details", x ? [...(cfg.details ?? []), k] : (cfg.details ?? []).filter((y) => y !== k))} />{l}</label>); })}</div>
            {!!cfg.details?.length && <div className="grid gap-3 pt-1 sm:grid-cols-2">
              <div className="space-y-1.5"><Label className="text-xs">Official sites (comma separated)</Label><Input className="font-mono text-xs" value={cfg.officialDomains ?? ""} onChange={(x) => setC("officialDomains", x.target.value)} placeholder="Default: the apply link's site" /></div>
              <div className="space-y-1.5"><Label className="text-xs">Never use these sites (comma separated)</Label><Input className="font-mono text-xs" value={cfg.untrusted ?? ""} onChange={(x) => setC("untrusted", x.target.value)} placeholder={DENYLIST.map((d) => d.slice(1)).join(", ")} /></div>
              <details className="sm:col-span-2"><summary className="cursor-pointer text-sm font-medium">See what the server sends</summary>
                <p className="mt-1 text-xs text-muted-foreground">The API key stays on the server and never reaches the browser. These are the two requests for a sample listing from this source.</p>
                {(["details", ...(cfg.details.includes("rounds") ? ["prep"] as const : [])] as const).map((pass) => (
                  <pre key={pass} className="mt-2 max-h-56 overflow-auto rounded-md bg-secondary p-2 font-mono text-[11px] leading-snug">{`POST https://api.perplexity.ai/v1/agent  (${pass === "details" ? "pass 2: official page" : "pass 3: other sites"})\n`}{JSON.stringify(buildAgentRequest(pass, { title: "Sample listing", company: v.name || "Employer", applyUrl: v.url }, { model: cfg.model ?? e.defaultModel, officialDomains: split(cfg.officialDomains), untrusted: split(cfg.untrusted), recency: "year" }), null, 2)}</pre>))}
              </details>
            </div>}
          </div>
        </>}
        {e?.kind === "python" && <>
          <div className="space-y-1.5"><Label>Listing selector</Label><Input className="font-mono" value={cfg.selectors ?? ""} onChange={(x) => setC("selectors", x.target.value)} placeholder=".listing-card" /></div>
          <div className="space-y-1.5"><Label>Item link pattern</Label><Input className="font-mono" value={cfg.linkPattern ?? ""} onChange={(x) => setC("linkPattern", x.target.value)} placeholder="/internships/" /></div>
          <div className="space-y-1.5"><Label>Max pages</Label><Input type="number" min={1} value={cfg.maxPages ?? 5} onChange={(x) => setC("maxPages", Number(x.target.value))} /></div>
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><Switch checked={!!cfg.renderJs} onCheckedChange={(x) => setC("renderJs", x)} />Page needs JavaScript</label>
        </>}
        {e?.kind === "feed" && <div className="space-y-1.5 sm:col-span-2"><Label>Feed URL</Label><Input className="font-mono" value={cfg.feedUrl ?? ""} onChange={(x) => setC("feedUrl", x.target.value)} placeholder="https://site.com/feed.xml" /></div>}
        <div className="space-y-1.5"><Label>New items go to</Label><p className="rounded-md border bg-secondary/40 px-3 py-2 text-sm">Validator queue — reviewed before students see it</p></div>
        <div className="space-y-1.5"><Label>Treat as duplicate when</Label><Select value={v.dedupe ?? "title+org"} onValueChange={(x) => setV({ ...v, dedupe: x as Source["dedupe"] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="url">Same apply link</SelectItem><SelectItem value="title+org">Same title and organiser</SelectItem></SelectContent></Select></div>
        <div className="space-y-1.5 sm:col-span-2"><Label>Default tags</Label><Input value={cfg.tags ?? ""} onChange={(x) => setC("tags", x.target.value)} placeholder="AI, Web, Design" /></div>
        <p className="text-xs text-muted-foreground sm:col-span-2">How often it runs is set in Scheduler.</p>
      </div>
      <DialogFooter><Button onClick={save}>Save source</Button></DialogFooter></DialogContent></Dialog>
  );
}
