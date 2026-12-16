import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Bot, Code2, Plus, Rss } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageTitle, Panel } from "@/components/PortalShell";
import { adminAudit, enginesStore, sourcesStore, uid } from "@/lib/demo-stores";
import type { Engine, EngineKind } from "@/lib/seed";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/engines")({
  head: () => pageHead("Scraper engines", "Set up Perplexity, Gemini, other AI models or Python scrapers once, then pick one per source."),
  component: Engines,
});

const KIND: Record<EngineKind, { l: string; icon: typeof Bot }> = { "ai-search": { l: "AI search model", icon: Bot }, python: { l: "Python scraper", icon: Code2 }, feed: { l: "RSS / API feed", icon: Rss } };
const PROVIDERS = ["Perplexity", "Google Gemini", "OpenAI", "Anthropic", "Other model"];
const blank: Engine = { id: "", name: "", kind: "ai-search", provider: "Perplexity", models: [], defaultModel: "", keyStatus: "not-added", dailyLimit: 500, timeoutSec: 60, enabled: true, notes: "" };

function Engines() {
  const list = enginesStore.use(); const sources = sourcesStore.use();
  const [edit, setEdit] = useState<Engine | null>(null);
  return (
    <>
      <PageTitle title="Scraper engines" desc="Plug in any engine here. Sources and schedules then pick one. API keys are stored on the server once the backend is connected, never in the browser.">
        <Button onClick={() => setEdit(blank)}><Plus className="mr-1 h-4 w-4" />Add engine</Button>
      </PageTitle>
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((e) => { const K = KIND[e.kind]; const used = sources.filter((s) => s.engineId === e.id).length; return (
          <Panel key={e.id}>
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground"><K.icon className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{e.name}</h3><Badge variant="secondary">{K.l}</Badge>{e.kind === "ai-search" && <Badge variant={e.keyStatus === "added" ? "default" : "outline"}>{e.keyStatus === "added" ? "Key added" : "Key not added"}</Badge>}</div>
                <p className="text-sm text-muted-foreground">{e.provider}{e.models.length ? ` · ${e.models.join(", ")}` : ""}</p>
                <p className="mt-1 text-sm">{e.notes}</p>
                <p className="mt-2 text-xs text-muted-foreground">Used by {used} source{used === 1 ? "" : "s"} · {e.dailyLimit.toLocaleString("en-IN")} requests/day · {e.timeoutSec}s timeout</p>
              </div>
              <Switch aria-label={`${e.name} on`} checked={e.enabled} onCheckedChange={(v) => { enginesStore.set((s) => s.map((x) => x.id === e.id ? { ...x, enabled: v } : x)); adminAudit(v ? "Enabled engine" : "Disabled engine", e.name); }} />
            </div>
            <div className="mt-3 flex gap-2"><Button size="sm" variant="outline" onClick={() => setEdit(e)}>Edit</Button>
              <Button size="sm" variant="ghost" onClick={() => toast.info(e.keyStatus === "added" || e.kind !== "ai-search" ? `${e.name}: connection looks fine (demo)` : `${e.name}: add the API key on the server first`)}>Test connection</Button></div>
          </Panel>
        ); })}
      </div>
      {edit && <EngineDialog value={edit} onClose={() => setEdit(null)} />}
    </>
  );
}

function EngineDialog({ value, onClose }: { value: Engine; onClose: () => void }) {
  const [v, setV] = useState(value); const [models, setModels] = useState(value.models.join(", "));
  const save = () => {
    if (!v.name.trim()) { toast.error("Give the engine a name"); return; }
    const ms = models.split(",").map((m) => m.trim()).filter(Boolean);
    const next = { ...v, models: ms, defaultModel: ms.includes(v.defaultModel) ? v.defaultModel : ms[0] ?? "" };
    if (v.id) enginesStore.set((s) => s.map((x) => x.id === v.id ? next : x)); else enginesStore.set((s) => [...s, { ...next, id: uid() }]);
    adminAudit(v.id ? "Edited engine" : "Added engine", v.name); toast.success("Engine saved"); onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{v.id ? "Edit engine" : "Add engine"}</DialogTitle></DialogHeader>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2"><Label>Name</Label><Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="Perplexity search" /></div>
        <div className="space-y-1.5"><Label>Kind</Label><Select value={v.kind} onValueChange={(k) => setV({ ...v, kind: k as EngineKind })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{(Object.keys(KIND) as EngineKind[]).map((k) => <SelectItem key={k} value={k}>{KIND[k].l}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label>Provider</Label>{v.kind === "ai-search" ? <Select value={v.provider} onValueChange={(p) => setV({ ...v, provider: p })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{PROVIDERS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select> : <Input value={v.provider} onChange={(e) => setV({ ...v, provider: e.target.value })} />}</div>
        {v.kind === "ai-search" && <>
          <div className="space-y-1.5 sm:col-span-2"><Label>Models (comma separated)</Label><Input value={models} onChange={(e) => setModels(e.target.value)} placeholder="sonar, sonar-pro" /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>API key</Label><div className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">Keys are added on the server when the backend is connected. Status: <span className="font-medium text-foreground">{v.keyStatus === "added" ? "Key added" : "Key not added"}</span></div></div>
        </>}
        <div className="space-y-1.5"><Label>Daily request limit</Label><Input type="number" value={v.dailyLimit} onChange={(e) => setV({ ...v, dailyLimit: Number(e.target.value) })} /></div>
        <div className="space-y-1.5"><Label>Timeout (seconds)</Label><Input type="number" value={v.timeoutSec} onChange={(e) => setV({ ...v, timeoutSec: Number(e.target.value) })} /></div>
        <div className="space-y-1.5 sm:col-span-2"><Label>Notes</Label><Textarea rows={2} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} /></div>
      </div>
      <DialogFooter><Button onClick={save}>Save engine</Button></DialogFooter></DialogContent></Dialog>
  );
}
