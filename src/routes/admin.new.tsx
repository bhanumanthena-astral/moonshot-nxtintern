import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle, Panel, fmtTime } from "@/components/PortalShell";
import { adminAudit, collegesStore, manualStore, uid } from "@/lib/demo-stores";
import { audienceLabel } from "@/lib/live-opps";
import { validate } from "@/lib/validation";
import { BRANCHES, CATEGORIES, MODES, STAGES, stageLabel } from "@/lib/data";
import type { Parsed } from "@/lib/seed";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/new")({
  head: () => pageHead("Manual opportunity entry", "Add an opportunity by hand when it isn't covered by a scraper."),
  component: NewOpp,
});

const ist = (iso: string) => { const d = new Date(+new Date(iso) + 5.5 * 3600000).toISOString(); return { d: d.slice(0, 10), t: d.slice(11, 16) }; };
const fromIst = (d: string, t: string) => new Date(`${d}T${t}:00+05:30`).toISOString();
const blank = (): Parsed => ({ title: "", company: "", category: "Internship", mode: "Remote", location: "", international: false, years: [], branches: [], stipend: "", deadline: new Date(Date.now() + 7 * 864e5).toISOString(), applyUrl: "https://", eligibility: "" });

function NewOpp() {
  const [p, setP] = useState<Parsed>(blank);
  const [tried, setTried] = useState(false);
  const list = manualStore.use();
  const colleges = collegesStore.use();
  const set = <K extends keyof Parsed>(k: K, v: Parsed[K]) => setP({ ...p, [k]: v });
  const errors = validate(p).filter((i) => i.level === "error");
  return (
    <>
      <PageTitle title="Manual entry" desc="Posts straight to the Student Portal (Home and Explore). Use for partner or offline opportunities." />
      <Panel>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); setTried(true); if (errors.length) return;
          manualStore.set((s) => [{ ...p, id: uid(), createdAt: new Date().toISOString() }, ...s]); adminAudit("Created opportunity manually", p.title); toast.success("Opportunity posted"); setP(blank()); setTried(false); }}>
          <div className="space-y-1.5 sm:col-span-2"><Label>Title</Label><Input value={p.title} onChange={(e) => set("title", e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Organisation</Label><Input value={p.company} onChange={(e) => set("company", e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Category</Label><Select value={p.category} onValueChange={(v) => set("category", v as Parsed["category"])}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label>Mode</Label><Select value={p.mode} onValueChange={(v) => set("mode", v as Parsed["mode"])}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{MODES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label>Location</Label><Input value={p.location} onChange={(e) => set("location", e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Deadline (IST)</Label><div className="flex gap-2"><Input type="date" value={ist(p.deadline).d} onChange={(e) => e.target.value && set("deadline", fromIst(e.target.value, ist(p.deadline).t))} /><Input type="time" className="w-32" value={ist(p.deadline).t} onChange={(e) => e.target.value && set("deadline", fromIst(ist(p.deadline).d, e.target.value))} /></div></div>
          <div className="space-y-1.5"><Label>Stipend / prize</Label><Input value={p.stipend} onChange={(e) => set("stipend", e.target.value)} /></div>
          <div className="flex items-center gap-2 sm:col-span-2"><Switch id="intl" checked={p.international} onCheckedChange={(v) => set("international", v)} /><Label htmlFor="intl">International</Label></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Eligible stages (none = anytime)</Label><div className="flex gap-4">{STAGES.map((y) => <label key={y} className="flex items-center gap-1.5 text-sm"><Checkbox checked={p.years.includes(y)} onCheckedChange={(c) => set("years", c ? [...p.years, y] : p.years.filter((x) => x !== y))} />{stageLabel(y)}</label>)}</div></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Eligible branches (none = all)</Label><div className="grid grid-cols-2 gap-1.5 md:grid-cols-4">{BRANCHES.map((b) => <label key={b} className="flex items-center gap-1.5 text-sm"><Checkbox checked={p.branches.includes(b)} onCheckedChange={(c) => set("branches", c ? [...p.branches, b] : p.branches.filter((x) => x !== b))} />{b}</label>)}</div></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Eligibility & how to apply</Label><Textarea rows={3} value={p.eligibility} onChange={(e) => set("eligibility", e.target.value)} /></div>
          <div className="space-y-2 rounded-xl border bg-secondary/40 p-3 sm:col-span-2">
            <Label>Who sees this</Label>
            <Select value={p.audience?.college ?? "__all"} onValueChange={(v) => set("audience", v === "__all" ? undefined : { college: v, batches: [] })}>
              <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="__all">All students</SelectItem>{colleges.filter((c) => c.active).map((c) => <SelectItem key={c.id} value={c.name}>Only {c.name}</SelectItem>)}</SelectContent>
            </Select>
            {p.audience && (() => { const bs = colleges.find((c) => c.name === p.audience!.college)?.batches ?? []; const a = p.audience!; return bs.length ? (
              <div className="space-y-1.5"><p className="text-sm text-muted-foreground">Batches (none picked = whole college)</p>
                <div className="flex flex-wrap gap-3">{bs.map((b) => <label key={b} className="flex items-center gap-1.5 text-sm"><Checkbox checked={a.batches.includes(b)} onCheckedChange={(c) => set("audience", { ...a, batches: c ? [...a.batches, b] : a.batches.filter((x) => x !== b) })} />{b}</label>)}</div></div>
            ) : <p className="text-sm text-muted-foreground">This college has no batches yet. Add them on the college page.</p>; })()}
          </div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Apply link</Label><Input value={p.applyUrl} onChange={(e) => set("applyUrl", e.target.value)} /></div>
          {tried && errors.length > 0 && <ul className="text-sm text-destructive sm:col-span-2">{errors.map((e) => <li key={e.msg}>• {e.msg}</li>)}</ul>}
          <div className="sm:col-span-2"><Button type="submit">Post opportunity</Button></div>
        </form>
      </Panel>
      <Panel title="Student preview" desc="How the card reads on Home and Explore">
        <div className="max-w-sm rounded-2xl border bg-card p-4 shadow-soft">
          <p className="text-xs font-semibold text-muted-foreground">{p.company || "Organisation"} · {p.category}</p>
          <p className="mt-1 font-display text-lg font-bold">{p.title || "Opportunity title"}</p>
          <p className="mt-1 text-sm">{p.mode}{p.location ? ` · ${p.location}` : ""}{p.stipend ? ` · ${p.stipend}` : ""}</p>
          <p className="mt-2 text-sm font-semibold text-coral-deep">Closes {new Date(p.deadline).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} IST</p>
          <p className="mt-1 text-xs font-semibold text-teal-deep">{audienceLabel(p.audience)}</p>
          <p className="mt-1 text-xs text-muted-foreground">{p.years.length ? `Year ${p.years.join(", ")}` : "All years"} · {p.branches.length ? p.branches.join(", ") : "All branches"}</p>
        </div>
      </Panel>
      {list.length > 0 && <Panel title="Manually posted">
        <Table><TableHeader><TableRow><TableHead>Title</TableHead><TableHead>Category</TableHead><TableHead className="text-right">Posted</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{list.map((o) => <TableRow key={o.id}><TableCell>{o.title}<div className="text-xs text-muted-foreground">{o.company}</div><span className="mt-1 inline-block rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">{audienceLabel(o.audience)}</span></TableCell><TableCell>{o.category}</TableCell><TableCell className="text-right text-xs">{fmtTime(o.createdAt)}</TableCell><TableCell className="text-right"><div className="flex items-center justify-end gap-3"><Link to="/opportunities/$id" params={{ id: `m-${o.id}` }} className="text-sm font-medium text-primary">View as student</Link><Button size="sm" variant="ghost" className="text-destructive" onClick={() => { if (!confirm(`Unpublish "${o.title}"? Students will no longer see it.`)) return; manualStore.set((s) => s.filter((x) => x.id !== o.id)); adminAudit("Unpublished manual opportunity", o.title); toast.success("Opportunity unpublished"); }}>Unpublish</Button></div></TableCell></TableRow>)}</TableBody></Table>
      </Panel>}
    </>
  );
}
