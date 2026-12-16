import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, Copy, Pause, Play, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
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
import { CHART_COLORS, PageTitle, Panel, Stat, fmtTime } from "@/components/PortalShell";
import { EntityDialog } from "@/components/EntityDialog";
import { COLLEGE_FIELDS } from "@/lib/admin-fields";
import { accountsStore, adminAudit, collegesStore, couponsStore, rosterStore, uid } from "@/lib/demo-stores";
import { makeCode, parseEmails } from "@/lib/college-tagging";
import { currentCollegeId } from "@/lib/brand-migration";
import { PRESETS, bucket, pointsIn, rangeFor, total, type RangePreset } from "@/lib/analytics";
import type { Coupon } from "@/lib/seed";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/colleges_/$id")({
  head: () => pageHead("College setup", "Details, student email list, sign-up codes and activity for one college."),
  component: CollegePage,
});

function CollegePage() {
  const { id } = Route.useParams();
  const colleges = collegesStore.use(); const c = colleges.find((x) => x.id === currentCollegeId(id));
  const accounts = accountsStore.use();
  const [edit, setEdit] = useState(false);
  if (!c) return <Panel><p className="text-sm">College not found. <Link to="/admin/colleges" className="text-primary underline">Back to colleges</Link></p></Panel>;
  const admins = accounts.filter((a) => a.role === "Institution admin" && a.college === c.name);
  return (
    <>
      <Link to="/admin/colleges" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />All colleges</Link>
      <PageTitle title={c.name} desc={`${c.city}, ${c.state} · @${c.domain}`}>
        <Badge variant={c.active ? "default" : "secondary"}>{c.active ? "Live" : "Off"}</Badge>
        <Button size="sm" variant="outline" onClick={() => setEdit(true)}>Edit details</Button>
      </PageTitle>
      <Tabs defaultValue="overview">
        <TabsList className="flex-wrap"><TabsTrigger value="overview">Overview</TabsTrigger><TabsTrigger value="emails">Student emails</TabsTrigger><TabsTrigger value="batches">Batches</TabsTrigger><TabsTrigger value="codes">Coupon codes</TabsTrigger><TabsTrigger value="activity">Activity</TabsTrigger></TabsList>
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="Details">
              <dl className="grid grid-cols-2 gap-3 text-sm">
                {([["Plan", c.plan], ["Students on campus", c.students.toLocaleString("en-IN")], ["Email domain", c.domain], ["City", `${c.city}, ${c.state}`]] as const).map(([k, v]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}
              </dl>
              <label className="mt-4 flex items-center gap-2 text-sm"><Switch checked={c.active} onCheckedChange={(v) => { collegesStore.set((s) => s.map((x) => x.id === c.id ? { ...x, active: v } : x)); adminAudit(v ? "Activated college" : "Deactivated college", c.name); }} />Live for students (shows at sign-up, codes work)</label>
            </Panel>
            <Panel title="Institution admins" action={<Link to="/admin/accounts" className="text-sm font-medium text-primary">Manage accounts</Link>}>
              {admins.length ? <ul className="space-y-2 text-sm">{admins.map((a) => <li key={a.id} className="flex justify-between"><span>{a.name}<span className="block text-xs text-muted-foreground">{a.email}</span></span><Badge variant={a.active ? "secondary" : "outline"}>{a.active ? "Active" : "Off"}</Badge></li>)}</ul>
                : <p className="text-sm text-muted-foreground">No admin yet. Add one under Accounts → Institution admins.</p>}
              {c.id === "srmap" && <Link to="/institution" className="mt-3 inline-block text-sm font-medium text-primary">Open their Institution portal →</Link>}
            </Panel>
          </div>
        </TabsContent>
        <TabsContent value="emails"><Emails collegeId={c.id} name={c.name} domain={c.domain} batches={c.batches ?? []} /></TabsContent>
        <TabsContent value="batches"><Batches collegeId={c.id} name={c.name} batches={c.batches ?? []} /></TabsContent>
        <TabsContent value="codes"><Codes collegeId={c.id} name={c.name} /></TabsContent>
        <TabsContent value="activity"><Activity collegeId={c.id} /></TabsContent>
      </Tabs>
      <EntityDialog open={edit} onOpenChange={setEdit} title="Edit college" fields={COLLEGE_FIELDS} value={c}
        onSave={(v) => { collegesStore.set((s) => s.map((x) => x.id === v.id ? { ...v, students: Number(v.students) || 0 } : x)); adminAudit("Edited college", v.name); }} />
    </>
  );
}

function Batches({ collegeId, name, batches }: { collegeId: string; name: string; batches: string[] }) {
  const [v, setV] = useState(""); const roster = rosterStore.use();
  const save = (next: string[]) => collegesStore.set((s) => s.map((x) => x.id === collegeId ? { ...x, batches: next } : x));
  const add = () => { const b = v.trim(); if (!b || batches.includes(b)) return; save([...batches, b]); adminAudit("Added batch", `${name} — ${b}`); setV(""); };
  const rename = (old: string) => { const n = prompt("Rename batch", old)?.trim(); if (!n || n === old || batches.includes(n)) return; save(batches.map((x) => x === old ? n : x)); rosterStore.set((s) => s.map((r) => r.collegeId === collegeId && r.batch === old ? { ...r, batch: n } : r)); adminAudit("Renamed batch", `${old} → ${n}`); };
  const remove = (b: string) => { if (!confirm(`Remove batch "${b}"? Listed students keep their college.`)) return; save(batches.filter((x) => x !== b)); rosterStore.set((s) => s.map((r) => r.collegeId === collegeId && r.batch === b ? { ...r, batch: undefined } : r)); adminAudit("Removed batch", `${name} — ${b}`); };
  return (
    <Panel title="Batches" desc="Named groups inside this college, like CSE-A 2027. Use them to target manual postings and to group student emails.">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}><Input value={v} onChange={(e) => setV(e.target.value)} placeholder="e.g. CSE-A 2027" className="h-10 max-w-xs" /><Button type="submit" disabled={!v.trim()}><Plus className="h-4 w-4" />Add batch</Button></form>
      {batches.length ? <ul className="mt-4 divide-y rounded-xl border">{batches.map((b) => <li key={b} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"><span className="font-medium">{b}<span className="ml-2 text-muted-foreground">{roster.filter((r) => r.collegeId === collegeId && r.batch === b).length} listed emails</span></span><span className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => rename(b)}>Rename</Button><Button size="icon" variant="ghost" aria-label={`Remove ${b}`} onClick={() => remove(b)}><Trash2 className="h-4 w-4" /></Button></span></li>)}</ul>
        : <p className="mt-4 text-sm text-muted-foreground">No batches yet.</p>}
    </Panel>
  );
}

function Emails({ collegeId, name, domain, batches }: { collegeId: string; name: string; domain: string; batches: string[] }) {
  const roster = rosterStore.use(); const mine = roster.filter((r) => r.collegeId === collegeId);
  const [text, setText] = useState(""); const [q, setQ] = useState(""); const [filter, setFilter] = useState("all"); const [batch, setBatch] = useState("__none");
  const parsed = useMemo(() => parseEmails(text), [text]);
  const already = new Set(roster.map((r) => r.email.toLowerCase()));
  const toAdd = parsed.valid.filter((e) => !already.has(e));
  const offDomain = toAdd.filter((e) => !e.endsWith("@" + domain)).length;
  const onFile = async (f: File | undefined) => { if (!f) return; const body = await f.text(); setText((t) => (t ? t + "\n" : "") + body); };
  const importNow = () => {
    rosterStore.set((s) => [...s, ...toAdd.map((email) => ({ id: uid(), collegeId, email, addedAt: new Date().toISOString(), batch: batch === "__none" ? undefined : batch }))]);
    adminAudit("Imported student emails", `${name} — ${toAdd.length}`); toast.success(`${toAdd.length} emails added`); setText("");
  };
  const rows = mine.filter((r) => r.email.includes(q.toLowerCase()) && (filter === "all" || (filter === "joined" ? r.joinedAt : !r.joinedAt)));
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3"><Stat label="Emails listed" value={mine.length} /><Stat label="Joined" value={mine.filter((r) => r.joinedAt).length} tone="success" /><Stat label="Not joined yet" value={mine.filter((r) => !r.joinedAt).length} /></div>
      <Panel title="Add student emails" desc="Students who sign up with a listed email are tagged to this college automatically.">
        <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Paste emails separated by commas or new lines\nname.21@${domain}`} />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm hover:bg-secondary"><Upload className="h-4 w-4" />Upload CSV<input type="file" accept=".csv,.txt" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} /></label>
          {text && <span className="text-sm text-muted-foreground">{toAdd.length} new · {parsed.valid.length - toAdd.length} already listed · {parsed.invalid.length} not valid{parsed.duplicatesInInput ? ` · ${parsed.duplicatesInInput} repeated` : ""}{offDomain ? ` · ${offDomain} not @${domain}` : ""}</span>}
          {batches.length > 0 && <Select value={batch} onValueChange={setBatch}><SelectTrigger className="h-9 w-44" aria-label="Batch for these emails"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="__none">No batch</SelectItem>{batches.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent></Select>}
          <Button className="ml-auto" disabled={!toAdd.length} onClick={importNow}>Import {toAdd.length || ""} emails</Button>
        </div>
        {parsed.invalid.length > 0 && <p className="mt-2 text-xs text-destructive">Skipped: {parsed.invalid.slice(0, 5).join(", ")}{parsed.invalid.length > 5 ? "…" : ""}</p>}
      </Panel>
      <Panel title="Listed emails" action={<div className="flex gap-2"><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="h-9 w-44" /><Select value={filter} onValueChange={setFilter}><SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All</SelectItem><SelectItem value="joined">Joined</SelectItem><SelectItem value="pending">Not joined yet</SelectItem></SelectContent></Select></div>}>
        {rows.length ? <Table><TableHeader><TableRow><TableHead>Email</TableHead><TableHead>Status</TableHead><TableHead className="hidden sm:table-cell">Added</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{rows.map((r) => <TableRow key={r.id}><TableCell className="font-mono text-xs">{r.email}{r.batch && <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 font-sans">{r.batch}</span>}</TableCell><TableCell>{r.joinedAt ? <Badge>Joined</Badge> : <Badge variant="outline">Not joined yet</Badge>}</TableCell><TableCell className="hidden text-xs text-muted-foreground sm:table-cell">{fmtTime(r.addedAt)}</TableCell>
            <TableCell className="text-right"><Button size="icon" variant="ghost" aria-label={`Remove ${r.email}`} onClick={() => { rosterStore.set((s) => s.filter((x) => x.id !== r.id)); adminAudit("Removed student email", r.email); }}><Trash2 className="h-4 w-4" /></Button></TableCell></TableRow>)}</TableBody></Table>
          : <p className="text-sm text-muted-foreground">No emails here yet.</p>}
      </Panel>
    </div>
  );
}

function Codes({ collegeId, name }: { collegeId: string; name: string }) {
  const coupons = couponsStore.use(); const mine = coupons.filter((c) => c.collegeId === collegeId);
  const [open, setOpen] = useState(false); const [show, setShow] = useState<Coupon | null>(null);
  const prefix = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 5) || "NI";
  const [d, setD] = useState({ code: "", label: "", maxUses: "", expiresAt: "", note: "" });
  const start = () => { setD({ code: makeCode(prefix), label: "", maxUses: "", expiresAt: "", note: "" }); setOpen(true); };
  const save = () => {
    const code = d.code.trim().toUpperCase();
    if (!code) { toast.error("Add a code"); return; }
    if (coupons.some((c) => c.code === code)) { toast.error("That code already exists"); return; }
    couponsStore.set((s) => [{ id: uid(), collegeId, code, label: d.label, maxUses: d.maxUses ? Number(d.maxUses) : null, expiresAt: d.expiresAt ? new Date(d.expiresAt + "T23:59:00+05:30").toISOString() : null, paused: false, note: d.note, createdAt: new Date().toISOString(), redemptions: [] }, ...s]);
    adminAudit("Created coupon code", `${code} — ${name}`); toast.success(`Code ${code} created`); setOpen(false);
  };
  const state = (c: Coupon) => c.paused ? "Paused" : c.expiresAt && +new Date(c.expiresAt) < Date.now() ? "Expired" : c.maxUses != null && c.redemptions.length >= c.maxUses ? "Used up" : "Active";
  return (
    <div className="space-y-4">
      <Panel title="Sign-up codes" desc="Students enter a code at sign-up (or later in Profile and settings) to be tagged to this college." action={<Button onClick={start}><Plus className="mr-1 h-4 w-4" />Generate code</Button>}>
        {mine.length ? <Table><TableHeader><TableRow><TableHead>Code</TableHead><TableHead className="hidden md:table-cell">Label</TableHead><TableHead className="text-right">Used</TableHead><TableHead className="hidden sm:table-cell">Expires</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{mine.map((c) => { const st = state(c); return (
            <TableRow key={c.id}><TableCell><button className="font-mono font-semibold hover:underline" onClick={() => setShow(c)}>{c.code}</button></TableCell><TableCell className="hidden md:table-cell">{c.label || "—"}</TableCell>
              <TableCell className="text-right tabular">{c.redemptions.length}{c.maxUses != null ? ` / ${c.maxUses}` : ""}</TableCell><TableCell className="hidden text-xs sm:table-cell">{c.expiresAt ? fmtTime(c.expiresAt) : "Never"}</TableCell>
              <TableCell><Badge variant={st === "Active" ? "default" : "outline"}>{st}</Badge></TableCell>
              <TableCell className="whitespace-nowrap text-right">
                <Button size="icon" variant="ghost" aria-label="Copy code" onClick={() => { navigator.clipboard?.writeText(c.code); toast.success("Copied"); }}><Copy className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" aria-label={c.paused ? "Resume code" : "Pause code"} onClick={() => { couponsStore.set((s) => s.map((x) => x.id === c.id ? { ...x, paused: !x.paused } : x)); adminAudit(c.paused ? "Resumed coupon" : "Paused coupon", c.code); }}>{c.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}</Button>
                <Button size="icon" variant="ghost" aria-label="Delete code" onClick={() => { couponsStore.set((s) => s.filter((x) => x.id !== c.id)); adminAudit("Deleted coupon", c.code); }}><Trash2 className="h-4 w-4" /></Button>
              </TableCell></TableRow>); })}</TableBody></Table>
          : <p className="text-sm text-muted-foreground">No codes yet. Generate one to share with students.</p>}
      </Panel>
      <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>Generate code for {name}</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <div className="space-y-1.5"><Label>Code</Label><div className="flex gap-2"><Input value={d.code} onChange={(e) => setD({ ...d, code: e.target.value.toUpperCase() })} className="font-mono" /><Button variant="outline" onClick={() => setD({ ...d, code: makeCode(prefix) })}>New</Button></div></div>
          <div className="space-y-1.5"><Label>Label (batch, year or department)</Label><Input value={d.label} onChange={(e) => setD({ ...d, label: e.target.value })} placeholder="Batch 2027" /></div>
          <div className="grid grid-cols-2 gap-3"><div className="space-y-1.5"><Label>Usage limit</Label><Input type="number" min={1} value={d.maxUses} onChange={(e) => setD({ ...d, maxUses: e.target.value })} placeholder="No limit" /></div>
            <div className="space-y-1.5"><Label>Expires on</Label><Input type="date" value={d.expiresAt} onChange={(e) => setD({ ...d, expiresAt: e.target.value })} /></div></div>
          <div className="space-y-1.5"><Label>Note</Label><Input value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} /></div>
        </div>
        <DialogFooter><Button onClick={save}>Create code</Button></DialogFooter></DialogContent></Dialog>
      <Dialog open={!!show} onOpenChange={(o) => !o && setShow(null)}><DialogContent><DialogHeader><DialogTitle className="font-mono">{show?.code}</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">{show?.label}{show?.note ? ` · ${show.note}` : ""}</p>
        {show?.redemptions.length ? <ul className="divide-y text-sm">{show.redemptions.map((r) => <li key={r.email + r.at} className="flex justify-between py-2"><span className="font-mono text-xs">{r.email}</span><span className="text-xs text-muted-foreground">{fmtTime(r.at)}</span></li>)}</ul> : <p className="text-sm">Nobody has used this code yet.</p>}
      </DialogContent></Dialog>
    </div>
  );
}

function Activity({ collegeId }: { collegeId: string }) {
  const [preset, setPreset] = useState<RangePreset>("30d");
  const r = rangeFor(preset === "custom" ? "30d" : preset, new Date().toISOString().slice(0, 10));
  const pts = pointsIn(r, collegeId);
  return (
    <div className="space-y-4">
      <Select value={preset} onValueChange={(v) => setPreset(v as RangePreset)}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger><SelectContent>{PRESETS.filter((p) => p.v !== "custom").map((p) => <SelectItem key={p.v} value={p.v}>{p.l}</SelectItem>)}</SelectContent></Select>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label="Sign-ups" value={total(pts, "signups").toLocaleString("en-IN")} /><Stat label="Apply clicks" value={total(pts, "clicks").toLocaleString("en-IN")} tone="success" /><Stat label="Saves" value={total(pts, "saves").toLocaleString("en-IN")} /><Stat label="Avg daily active" value={pts.length ? Math.round(total(pts, "active") / pts.length).toLocaleString("en-IN") : 0} /></div>
      <Panel title="Apply clicks"><ResponsiveContainer width="100%" height={220}><AreaChart data={bucket(pts)}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="label" fontSize={11} minTickGap={24} /><YAxis fontSize={11} /><Tooltip /><Area dataKey="clicks" name="Apply clicks" stroke={CHART_COLORS[1]} fill={CHART_COLORS[1]} fillOpacity={0.2} /></AreaChart></ResponsiveContainer></Panel>
    </div>
  );
}
