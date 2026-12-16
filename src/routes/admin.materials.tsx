import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState, type DragEvent } from "react";
import { Eye, FileCode2, Library, Pencil, Pin, Plus, Search, ShieldCheck, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { PageTitle, Panel, Stat } from "@/components/PortalShell";
import { MaterialCover, MaterialViewer } from "@/components/materials/MaterialViewer";
import { OrgAvatar } from "@/components/OpportunityCard";
import { KIND_LABEL, fileProblem, fileSize, listingsFor, materialsFor, readHtmlMeta, type Accent, type Material, type MaterialKind } from "@/lib/materials";
import { deleteMaterialFile, putMaterialFile } from "@/lib/material-files";
import { adminAudit, materialsStore, skillsStore } from "@/lib/demo-stores";
import { isClosed, type Opportunity } from "@/lib/data";
import { useEveryOpportunity } from "@/lib/live-opps";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/materials")({
  head: () => pageHead("Materials library · Super Admin", "Interactive lessons and cheat sheets that students open inside the listings they're preparing for."),
  component: Materials,
});

const ACCENTS: Accent[] = ["teal", "navy", "coral", "gold"];
const SWATCH: Record<Accent, string> = { teal: "bg-teal-deep", navy: "bg-navy", coral: "bg-coral", gold: "bg-gold" };
const fmtDay = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });

function Materials() {
  const all = materialsStore.use();
  const library = skillsStore.use();
  const opps = useEveryOpportunity();
  const open = useMemo(() => opps.filter((o) => !isClosed(o)), [opps]);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"all" | MaterialKind>("all");
  const [status, setStatus] = useState<"all" | Material["status"]>("all");
  const [edit, setEdit] = useState<{ m: Material | null; pin?: string } | null>(null);
  const [preview, setPreview] = useState<{ m: Material; draft?: string } | null>(null);
  const [del, setDel] = useState<Material | null>(null);

  const reach = useMemo(() => new Map(all.map((m) => [m.id, listingsFor(m, open, library)])), [all, open, library]);
  const uncovered = useMemo(() => open.filter((o) => o.category === "Internship" && materialsFor(o, all, library).length === 0)
    .sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999")), [open, all, library]);
  const covered = open.filter((o) => materialsFor(o, all, library).length > 0).length;
  const shown = all.filter((m) => (kind === "all" || m.kind === kind) && (status === "all" || m.status === status)
    && (!q.trim() || `${m.title} ${m.summary} ${m.skills.join(" ")} ${m.keywords.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase())));

  const togglePublish = (m: Material) => {
    const next = m.status === "published" ? "draft" : "published";
    materialsStore.set((xs) => xs.map((x) => (x.id === m.id ? { ...x, status: next, updatedAt: new Date().toISOString() } : x)));
    adminAudit(next === "published" ? "Published material" : "Unpublished material", m.title);
    toast.success(next === "published" ? "Published. Students see it on matching listings." : "Moved to drafts. Students no longer see it.");
  };
  const remove = async (m: Material) => {
    materialsStore.set((xs) => xs.filter((x) => x.id !== m.id));
    if (!m.file.url) await deleteMaterialFile(m.id).catch(() => undefined);
    adminAudit("Deleted material", m.title);
    toast("Material deleted");
  };

  return (
    <>
      <PageTitle title="Materials library" desc="Interactive lessons and cheat sheets students open inside the listing they're preparing for. A material shows on listings it's pinned to, and on listings that ask for its skills or topics.">
        <Button onClick={() => setEdit({ m: null })}><Upload className="mr-1 h-4 w-4" />Add material</Button>
      </PageTitle>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Materials" value={all.length} hint={`${all.filter((m) => m.status === "published").length} published · ${all.filter((m) => m.status === "draft").length} drafts`} />
        <Stat label="Open listings with prep" value={`${covered} of ${open.length}`} hint={`${open.length ? Math.round((covered / open.length) * 100) : 0}% of open listings`} />
        <Stat label="Internships with nothing to prepare from" value={uncovered.length} {...(uncovered.length ? { tone: "danger" as const } : {})} hint="See the list below" />
        <Stat label="Student opens" value={all.reduce((n, m) => n + m.opens, 0).toLocaleString("en-IN")} hint="Across every material" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, skill or topic" className="pl-8" aria-label="Search materials" /></div>
        <Select value={kind} onValueChange={(v) => setKind(v as typeof kind)}><SelectTrigger className="w-44" aria-label="Kind"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Every kind</SelectItem>{(Object.keys(KIND_LABEL) as MaterialKind[]).map((k) => <SelectItem key={k} value={k}>{KIND_LABEL[k]}</SelectItem>)}</SelectContent></Select>
        <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}><SelectTrigger className="w-36" aria-label="Status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Any status</SelectItem><SelectItem value="published">Published</SelectItem><SelectItem value="draft">Drafts</SelectItem></SelectContent></Select>
      </div>

      {shown.length === 0 ? (
        <button onClick={() => setEdit({ m: null })} className="w-full rounded-2xl border border-dashed bg-card p-10 text-center transition-colors hover:border-teal-deep">
          <Library className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-2 font-display text-lg font-semibold">{all.length ? "No materials match these filters" : "Add your first material"}</p><p className="text-sm text-muted-foreground">Upload an HTML lesson or cheat sheet. Students open it inside the listing.</p>
        </button>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((m) => {
            const on = reach.get(m.id) ?? [];
            return (
              <li key={m.id}>
                <article className={cn("flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-soft", m.status === "draft" && "opacity-80")}>
                  <button onClick={() => setPreview({ m })} aria-label={`Preview ${m.title}`} className="relative">
                    <MaterialCover m={m} className="h-24" />
                    <span className={cn("absolute right-3 top-3 rounded-full px-2 py-0.5 text-xs font-semibold", m.status === "published" ? "bg-card text-teal-deep" : "bg-card text-muted-foreground")}>{m.status === "published" ? "Published" : "Draft"}</span>
                  </button>
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <h3 className="font-display text-lg font-semibold leading-snug">{m.title}</h3>
                    <p className="line-clamp-2 text-sm text-muted-foreground">{m.summary}</p>
                    <p className="flex min-w-0 items-center gap-2 rounded-lg bg-secondary/70 px-2.5 py-1.5 text-xs"><FileCode2 className="h-4 w-4 shrink-0 text-navy" /><span className="truncate font-medium">{m.file.name}</span><span className="shrink-0 text-muted-foreground">{fileSize(m.file.size)} · {m.file.url ? "Built-in" : "Uploaded"}</span></p>
                    {m.skills.length + m.keywords.length > 0 && <div className="flex flex-wrap gap-1">{m.skills.map((s) => <span key={s} className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-teal-deep">{s}</span>)}{m.keywords.slice(0, 4).map((k) => <span key={k} className="rounded-full border px-2 py-0.5 text-xs">{k}</span>)}</div>}
                    <details className="text-sm">
                      <summary className="cursor-pointer list-none font-semibold text-navy">Shows on {on.length} {on.length === 1 ? "listing" : "listings"} · {m.opens.toLocaleString("en-IN")} opens</summary>
                      <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto">{on.map((o) => <li key={o.id} className="flex items-center gap-1.5 truncate text-muted-foreground">{m.oppIds.includes(o.id) && <Pin className="h-3 w-3 shrink-0 text-navy" aria-label="Pinned" />}{o.title} · {o.company}</li>)}</ul>
                    </details>
                    <p className="text-xs text-muted-foreground">Added {fmtDay(m.addedAt)} by {m.addedBy}</p>
                    <div className="mt-auto flex flex-wrap items-center gap-2 border-t pt-3">
                      <Button size="sm" variant="outline" className="rounded-full" onClick={() => setPreview({ m })}><Eye className="h-4 w-4" />Preview</Button>
                      <Button size="sm" variant="ghost" className="rounded-full" onClick={() => setEdit({ m })}><Pencil className="h-4 w-4" />Edit</Button>
                      <label className="ml-auto flex items-center gap-2 text-xs font-medium">Live<Switch checked={m.status === "published"} onCheckedChange={() => togglePublish(m)} aria-label={`Publish ${m.title}`} /></label>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" aria-label={`Delete ${m.title}`} onClick={() => setDel(m)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {uncovered.length > 0 && (
        <Panel title="Internships with nothing to prepare from" desc="Open internship listings no material fits yet, closing soonest first. Pin an existing material or add a new one.">
          <ul className="divide-y">{uncovered.slice(0, 6).map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-3 py-3">
              <OrgAvatar name={o.company} />
              <div className="min-w-0 flex-1"><p className="truncate font-medium">{o.title}</p><p className="truncate text-sm text-muted-foreground">{o.company}{o.deadline ? ` · closes ${fmtDay(o.deadline)}` : ""}</p></div>
              <Button size="sm" variant="outline" className="rounded-full" onClick={() => setEdit({ m: null, pin: o.id })}><Plus className="h-4 w-4" />Add material for it</Button>
            </li>
          ))}</ul>
          {uncovered.length > 6 && <p className="pt-2 text-sm text-muted-foreground">and {uncovered.length - 6} more</p>}
        </Panel>
      )}

      <p className="flex items-start gap-2 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />Materials open in a locked frame: their own scripts run, but they can't read student profiles, sessions or anything else in the platform. Links to other sites open in a new tab.</p>

      {edit && <MaterialForm m={edit.m} pin={edit.pin} opps={open} onClose={() => setEdit(null)} onPreview={(m, draft) => setPreview(draft === undefined ? { m } : { m, draft })} />}
      <MaterialViewer m={preview?.m ?? null} draft={preview?.draft} admin onClose={() => setPreview(null)} />
      <AlertDialog open={!!del} onOpenChange={(v) => !v && setDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Delete "{del?.title}"?</AlertDialogTitle><AlertDialogDescription>Students stop seeing it straight away, and their done ticks for it are lost. To hide it for now instead, turn off Live.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { if (del) void remove(del); setDel(null); }}>Delete</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

interface Draft { title: string; summary: string; kind: MaterialKind; minutes: string; skills: string[]; keywords: string[]; oppIds: string[]; accent: Accent; publish: boolean }

function MaterialForm({ m, pin, opps, onClose, onPreview }: { m: Material | null; pin?: string | undefined; opps: Opportunity[]; onClose: () => void; onPreview: (m: Material, draft?: string) => void }) {
  const library = skillsStore.use();
  const [f, setF] = useState<Draft>(m
    ? { title: m.title, summary: m.summary, kind: m.kind, minutes: String(m.minutes), skills: m.skills, keywords: m.keywords, oppIds: m.oppIds, accent: m.accent, publish: m.status === "published" }
    : { title: "", summary: "", kind: "cheatsheet", minutes: "", skills: [], keywords: [], oppIds: pin ? [pin] : [], accent: "teal", publish: true });
  const [file, setFile] = useState<{ name: string; size: number; html: string } | null>(null);
  const [fileErr, setFileErr] = useState("");
  const [err, setErr] = useState("");
  const [over, setOver] = useState(false);
  const [skillQ, setSkillQ] = useState("");
  const [kwQ, setKwQ] = useState("");
  const [oppQ, setOppQ] = useState("");
  const [saving, setSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const upd = (p: Partial<Draft>) => { setF((x) => ({ ...x, ...p })); setErr(""); };

  const take = async (fl: File | undefined) => {
    if (!fl) return;
    const html = await fl.text();
    const p = fileProblem(fl.name, fl.size, html);
    if (p) { setFileErr(p); setFile(null); return; }
    setFileErr(""); setFile({ name: fl.name, size: fl.size, html });
    const meta = readHtmlMeta(html);
    setF((x) => ({ ...x, title: x.title || meta.title, summary: x.summary || meta.summary, minutes: x.minutes || String(meta.minutes), kind: m ? x.kind : meta.interactive ? "interactive" : "guide" }));
  };
  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); };

  const asMaterial = (): Material => ({
    id: m?.id ?? `mat-${Date.now().toString(36)}`, title: f.title.trim(), summary: f.summary.trim(), kind: f.kind, minutes: Math.max(1, Math.round(Number(f.minutes) || 0)),
    skills: f.skills, keywords: f.keywords, oppIds: f.oppIds, accent: f.accent, status: f.publish ? "published" : "draft",
    file: file ? { name: file.name, size: file.size } : m ? m.file : { name: "", size: 0 }, addedBy: m?.addedBy ?? "Super Admin", addedAt: m?.addedAt ?? new Date().toISOString(), updatedAt: m ? new Date().toISOString() : undefined, opens: m?.opens ?? 0,
  });
  const reach = listingsFor(asMaterial(), opps, library).length;
  const skillHits = skillQ.trim() ? library.map((s) => s.skill).filter((s) => !f.skills.includes(s) && s.toLowerCase().includes(skillQ.trim().toLowerCase())).slice(0, 6) : [];
  const oppHits = oppQ.trim() ? opps.filter((o) => !f.oppIds.includes(o.id) && `${o.title} ${o.company}`.toLowerCase().includes(oppQ.trim().toLowerCase())).slice(0, 6) : [];
  const addKw = () => { const ks = kwQ.split(",").map((k) => k.trim().toLowerCase()).filter((k) => k && !f.keywords.includes(k)); if (ks.length) upd({ keywords: [...f.keywords, ...ks] }); setKwQ(""); };

  const save = async () => {
    if (!m && !file) { setErr("Upload the HTML file first."); return; }
    if (!f.title.trim()) { setErr("Give it a title students will recognise."); return; }
    if (!f.summary.trim()) { setErr("Add a one or two line summary."); return; }
    if (!(Number(f.minutes) > 0)) { setErr("Add roughly how many minutes it takes."); return; }
    const next = asMaterial();
    setSaving(true);
    try { if (file) await putMaterialFile(next.id, file.html); }
    catch { setSaving(false); setErr("This browser couldn't store the file. Try again, or use a smaller file."); return; }
    materialsStore.set((xs) => (m ? xs.map((x) => (x.id === m.id ? next : x)) : [next, ...xs]));
    adminAudit(m ? "Edited material" : "Added material", `${next.title}${file ? ` (${file.name})` : ""}`);
    toast.success(next.status === "published" ? `Saved. It shows on ${reach} ${reach === 1 ? "listing" : "listings"}.` : "Saved as a draft");
    onClose();
  };

  const chip = (label: string, onRemove: () => void, tone = "border") => (
    <span key={label} className={cn("inline-flex items-center gap-1 rounded-full py-0.5 pl-2.5 pr-1 text-sm", tone)}>{label}<button type="button" onClick={onRemove} aria-label={`Remove ${label}`} className="grid h-5 w-5 place-items-center rounded-full hover:bg-secondary"><X className="h-3 w-3" /></button></span>
  );

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl" onInteractOutside={(e) => e.preventDefault()} onFocusOutside={(e) => e.preventDefault()}>
        <DialogHeader><DialogTitle className="font-display text-xl">{m ? "Edit material" : "Add a material"}</DialogTitle><DialogDescription>An HTML page with its own styles and scripts. Students open it inside the listing, in a locked frame.</DialogDescription></DialogHeader>

        <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop}
          className={cn("rounded-2xl border-2 border-dashed p-5 text-center transition-colors", over ? "border-teal-deep bg-accent" : fileErr ? "border-coral bg-coral/5" : "border-border")}>
          <input ref={input} type="file" accept=".html,.htm,text/html" className="hidden" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />
          {file || m ? (
            <div className="flex flex-wrap items-center gap-3 text-left">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-navy text-primary-foreground"><FileCode2 className="h-6 w-6" /></span>
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{file?.name ?? m!.file.name}</p><p className="text-sm text-muted-foreground">{fileSize(file?.size ?? m!.file.size)}{file ? " · ready to save" : m!.file.url ? " · built-in file" : " · uploaded file"}</p></div>
              <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={() => onPreview(asMaterial(), file?.html)}><Eye className="h-4 w-4" />Preview</Button>
              <Button type="button" size="sm" variant="ghost" className="rounded-full" onClick={() => input.current?.click()}><Upload className="h-4 w-4" />Replace</Button>
            </div>
          ) : (
            <button type="button" onClick={() => input.current?.click()} className="w-full">
              <Upload className="mx-auto h-7 w-7 text-muted-foreground" />
              <p className="mt-2 font-semibold">Drop an .html file here, or choose one</p>
              <p className="text-sm text-muted-foreground">Up to 5 MB. Keep it self-contained: styles and scripts inside the file, or loaded from public CDNs.</p>
            </button>
          )}
          {fileErr && <p role="alert" className="mt-2 text-sm font-medium text-coral-deep">{fileErr}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="space-y-1.5"><Label htmlFor="mf-title">Title</Label><Input id="mf-title" value={f.title} onChange={(e) => upd({ title: e.target.value })} placeholder="SQL joins in 10 minutes" /></div>
          <div className="space-y-1.5"><Label>Cover colour</Label><div className="flex h-10 items-center gap-2">{ACCENTS.map((a) => <button key={a} type="button" aria-label={a} aria-pressed={f.accent === a} onClick={() => upd({ accent: a })} className={cn("h-8 w-8 rounded-full", SWATCH[a], f.accent === a && "ring-2 ring-navy ring-offset-2")} />)}</div></div>
        </div>
        <div className="space-y-1.5"><Label htmlFor="mf-sum">Summary</Label><Textarea id="mf-sum" rows={2} value={f.summary} onChange={(e) => upd({ summary: e.target.value })} placeholder="What students will be able to do after it, in a sentence or two" /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Kind</Label><Select value={f.kind} onValueChange={(v) => upd({ kind: v as MaterialKind })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{(Object.keys(KIND_LABEL) as MaterialKind[]).map((k) => <SelectItem key={k} value={k}>{KIND_LABEL[k]}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label htmlFor="mf-min">Minutes to work through</Label><Input id="mf-min" inputMode="numeric" value={f.minutes} onChange={(e) => upd({ minutes: e.target.value.replace(/\D/g, "").slice(0, 3) })} placeholder="15" /></div>
        </div>

        <fieldset className="space-y-2 rounded-xl border p-4">
          <legend className="px-1 text-sm font-semibold">Where students see it</legend>
          <div className="space-y-1.5">
            <Label htmlFor="mf-skill">Skills it covers</Label>
            <div className="flex flex-wrap gap-1.5">{f.skills.map((s) => chip(s, () => upd({ skills: f.skills.filter((x) => x !== s) }), "bg-accent text-teal-deep"))}</div>
            <Input id="mf-skill" value={skillQ} onChange={(e) => setSkillQ(e.target.value)} placeholder="Type a skill from the shared list" />
            {skillHits.length > 0 && <div className="flex flex-wrap gap-1.5">{skillHits.map((s) => <button key={s} type="button" onClick={() => { upd({ skills: [...f.skills, s] }); setSkillQ(""); }} className="rounded-full border px-2.5 py-1 text-sm hover:border-teal-deep"><Plus className="mr-1 inline h-3 w-3" />{s}</button>)}</div>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mf-kw">Role and topic words</Label>
            <div className="flex flex-wrap gap-1.5">{f.keywords.map((k) => chip(k, () => upd({ keywords: f.keywords.filter((x) => x !== k) })))}</div>
            <Input id="mf-kw" value={kwQ} onChange={(e) => setKwQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addKw(); } }} onBlur={addKw} placeholder="payments, backend, data analyst" />
            <p className="text-xs text-muted-foreground">Matched against listing titles and descriptions. Press Enter after each one.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mf-opp">Pin to listings</Label>
            <div className="flex flex-wrap gap-1.5">{f.oppIds.map((id) => { const o = opps.find((x) => x.id === id); return chip(o ? `${o.company}: ${o.title}` : id, () => upd({ oppIds: f.oppIds.filter((x) => x !== id) }), "bg-navy/10 text-navy"); })}</div>
            <Input id="mf-opp" value={oppQ} onChange={(e) => setOppQ(e.target.value)} placeholder="Search a listing or company" />
            {oppHits.length > 0 && <ul className="divide-y rounded-xl border">{oppHits.map((o) => <li key={o.id}><button type="button" onClick={() => { upd({ oppIds: [...f.oppIds, o.id] }); setOppQ(""); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-secondary"><Pin className="h-3.5 w-3.5 text-navy" /><span className="truncate"><b className="font-medium">{o.title}</b> · {o.company}</span></button></li>)}</ul>}
          </div>
          <p className="rounded-lg bg-secondary/70 px-3 py-2 text-sm"><b>{reach}</b> open {reach === 1 ? "listing" : "listings"} will show it{f.publish ? "" : " once it's published"}.</p>
        </fieldset>

        <label className="flex items-center justify-between gap-3 rounded-xl border p-3"><span><span className="block text-sm font-semibold">Publish now</span><span className="text-xs text-muted-foreground">Off saves it as a draft that only admins see.</span></span><Switch checked={f.publish} onCheckedChange={(v) => upd({ publish: v })} /></label>
        {err && <p role="alert" className="text-sm font-medium text-coral-deep">{err}</p>}
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={() => void save()} disabled={saving}>{saving ? "Saving" : m ? "Save changes" : f.publish ? "Add and publish" : "Save draft"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
