import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { CircleCheck, ExternalLink, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageTitle, Stat, ago } from "@/components/PortalShell";
import { adminAudit, queueStore, skillsStore } from "@/lib/demo-stores";
import { canonicalSkill, type SkillEntry } from "@/lib/skills";
import { OPPORTUNITIES } from "@/lib/data";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/resources")({
  head: () => pageHead("Skills and free resources · Super Admin", "The shared skill list and the one free resource students see for each skill."),
  component: Resources,
});

const blank: SkillEntry = { skill: "", synonyms: [] };

function Resources() {
  const list = skillsStore.use();
  const queue = queueStore.use();
  const [edit, setEdit] = useState<{ v: SkillEntry; i: number } | null>(null);
  const [q, setQ] = useState("");
  // How often each skill is asked for across live listings and the queue, and names that match nothing.
  const { uses, unknown } = useMemo(() => {
    const uses = new Map<string, number>(); const unknown = new Map<string, number>();
    const names = [...OPPORTUNITIES.flatMap((o) => o.details?.skillNeeds ?? []), ...queue.flatMap((i) => i.parsed.details?.skillNeeds ?? [])].filter((s) => s.status !== "removed").map((s) => s.skill);
    for (const n of names) { const c = canonicalSkill(n, list); if (c) uses.set(c, (uses.get(c) ?? 0) + 1); else unknown.set(n, (unknown.get(n) ?? 0) + 1); }
    return { uses, unknown };
  }, [list, queue]);
  const shown = list.map((s, i) => ({ s, i })).filter(({ s }) => !q.trim() || `${s.skill} ${s.synonyms.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()));
  const markChecked = (i: number) => { const s = list[i]!; skillsStore.set((l) => l.map((x, j) => (j === i ? { ...x, checkedBy: "Super Admin", checkedAt: new Date().toISOString() } : x))); adminAudit("Checked resource link", `${s.skill}: ${s.resource?.title}`); toast.success("Marked as checked"); };
  return (
    <>
      <PageTitle title="Skills and free resources" desc="One shared skill list for scrapers, validators, My Story and the “Can I apply?” check. Each skill can carry one free resource that students see when they are missing it.">
        <Button onClick={() => setEdit({ v: blank, i: -1 })}><Plus className="mr-1 h-4 w-4" />Add skill</Button>
      </PageTitle>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Skills" value={list.length} />
        <Stat label="With a free resource" value={list.filter((s) => s.resource).length} />
        <Stat label="No resource yet" value={list.filter((s) => !s.resource).length} {...(list.some((s) => !s.resource) ? { tone: "danger" as const } : {})} />
        <Stat label="Links checked by the team" value={list.filter((s) => s.resource && s.checkedAt).length} hint="Open the link, then mark it checked" />
      </div>
      {unknown.size > 0 && (
        <div className="rounded-xl border border-gold bg-gold/10 p-4 text-sm">
          <p className="font-semibold">Skill names in listings that match nothing on the list</p>
          <p className="text-muted-foreground">Add each one as a skill, or as another name for an existing skill, so students' skills match.</p>
          <div className="mt-2 flex flex-wrap gap-2">{[...unknown].map(([n, c]) => <Button key={n} size="sm" variant="outline" className="rounded-full" onClick={() => setEdit({ v: { skill: n, synonyms: [] }, i: -1 })}>{n} · {c}<Plus className="h-3.5 w-3.5" /></Button>)}</div>
        </div>
      )}
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search skills" className="max-w-xs" />
      <div className="overflow-x-auto rounded-xl border bg-card"><Table>
        <TableHeader><TableRow><TableHead>Skill</TableHead><TableHead className="hidden md:table-cell">Other names</TableHead><TableHead>Free resource</TableHead><TableHead className="hidden text-right sm:table-cell">Listings</TableHead><TableHead /></TableRow></TableHeader>
        <TableBody>{shown.map(({ s, i }) => (
          <TableRow key={s.skill}>
            <TableCell className="font-medium">{s.skill}</TableCell>
            <TableCell className="hidden max-w-[260px] text-sm text-muted-foreground md:table-cell">{s.synonyms.join(", ") || "—"}</TableCell>
            <TableCell>{s.resource ? <div className="min-w-0"><a href={s.resource.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium hover:text-primary">{s.resource.title}<ExternalLink className="h-3 w-3" /></a>
              <div className="text-xs text-muted-foreground">{s.resource.provider}{s.checkedAt ? <span className="ml-1 inline-flex items-center gap-0.5 text-teal-deep"><CircleCheck className="h-3 w-3" />checked {ago(s.checkedAt)}</span> : " · not checked yet"}</div></div>
              : <span className="text-sm text-coral-deep">No resource yet</span>}</TableCell>
            <TableCell className="hidden text-right tabular-nums sm:table-cell">{uses.get(s.skill) ?? 0}</TableCell>
            <TableCell className="whitespace-nowrap text-right">{s.resource && !s.checkedAt && <Button size="sm" variant="ghost" onClick={() => markChecked(i)}>Mark checked</Button>}<Button size="sm" variant="ghost" onClick={() => setEdit({ v: s, i })}>Edit</Button></TableCell>
          </TableRow>
        ))}</TableBody></Table></div>
      {edit && <SkillDialog value={edit.v} index={edit.i} onClose={() => setEdit(null)} />}
    </>
  );
}

function SkillDialog({ value, index, onClose }: { value: SkillEntry; index: number; onClose: () => void }) {
  const list = skillsStore.use();
  const [skill, setSkill] = useState(value.skill);
  const [syn, setSyn] = useState(value.synonyms.join(", "));
  const [title, setTitle] = useState(value.resource?.title ?? "");
  const [url, setUrl] = useState(value.resource?.url ?? "");
  const [provider, setProvider] = useState(value.resource?.provider ?? "");
  const save = () => {
    const name = skill.trim();
    if (!name) { toast.error("Add a skill name"); return; }
    if (list.some((s, j) => j !== index && s.skill.toLowerCase() === name.toLowerCase())) { toast.error(`${name} is already on the list`); return; }
    if (url.trim() && !/^https:\/\//.test(url.trim())) { toast.error("Use a full https:// link"); return; }
    const linkChanged = url.trim() !== (value.resource?.url ?? "");
    const next: SkillEntry = {
      skill: name,
      synonyms: syn.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean),
      ...(url.trim() ? { resource: { title: title.trim() || name, url: url.trim(), provider: provider.trim() || new URL(url.trim()).hostname.replace(/^www\./, "") } } : {}),
      // A new or changed link needs checking again.
      ...(!linkChanged && value.checkedAt ? { checkedAt: value.checkedAt, checkedBy: value.checkedBy } : {}),
    };
    skillsStore.set((l) => (index >= 0 ? l.map((x, j) => (j === index ? next : x)) : [...l, next]));
    adminAudit(index >= 0 ? "Edited skill" : "Added skill", name);
    toast.success("Saved"); onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{index >= 0 ? `Edit ${value.skill}` : "Add skill"}</DialogTitle></DialogHeader>
      <div className="grid gap-3">
        <div className="space-y-1.5"><Label>Skill name students see</Label><Input value={skill} onChange={(e) => setSkill(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>Other names it goes by (comma separated)</Label><Input value={syn} onChange={(e) => setSyn(e.target.value)} placeholder="e.g. reactjs, react.js" /></div>
        <div className="space-y-1.5"><Label>Free resource link</Label><Input className="font-mono text-xs" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Resource title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Who publishes it</Label><Input value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="e.g. MDN" /></div>
        </div>
        <p className="text-xs text-muted-foreground">Only free resources from the people who make the tool or a well-known course. A new link shows as “not checked yet” until someone opens it.</p>
      </div>
      <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save}>Save</Button></DialogFooter></DialogContent></Dialog>
  );
}
