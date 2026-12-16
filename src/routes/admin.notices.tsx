import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Pin, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { adminAudit, collegesStore, noticesStore, uid, type NoticeKind } from "@/lib/demo-stores";
import { useEveryOpportunity } from "@/lib/live-opps";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/notices")({
  head: () => pageHead("Notice board · Super Admin", "Post immediate notices, internships and events to every student's notice board."),
  component: Notices,
});

const KINDS: NoticeKind[] = ["Urgent", "Internships", "Events", "General"];

function Notices() {
  const notices = noticesStore.use();
  const [kind, setKind] = useState<NoticeKind>("General");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [opp, setOpp] = useState("none");
  const [pinned, setPinned] = useState(false);
  const [audience, setAudience] = useState("all");
  const colleges = collegesStore.use();
  const opps = useEveryOpportunity();
  const post = () => {
    if (!title.trim()) { toast.error("Add a title"); return; }
    noticesStore.set((l) => [{ id: uid(), kind, title: title.trim(), body: body.trim(), at: new Date().toISOString(), pinned, audience, by: "Super Admin", ...(opp !== "none" ? { opportunityId: opp } : {}) }, ...l]);
    adminAudit("Posted notice", `${title.trim()} → ${audience === "all" ? "all students" : audience}`);
    setTitle(""); setBody(""); setOpp("none"); setPinned(false);
    toast.success(audience === "all" ? "Notice posted to all students" : `Notice posted to ${audience} students`);
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="space-y-4 rounded-xl border bg-card p-5">
        <h2 className="font-display text-lg font-bold">New notice</h2>
        <div className="space-y-1.5"><Label>Category</Label>
          <Select value={kind} onValueChange={(v) => setKind(v as NoticeKind)}><SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{KINDS.map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label htmlFor="nt">Title</Label><Input id="nt" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} /></div>
        <div className="space-y-1.5"><Label htmlFor="nb">Message</Label><Textarea id="nb" value={body} onChange={(e) => setBody(e.target.value)} maxLength={280} rows={3} /></div>
        <div className="space-y-1.5"><Label>Link to opportunity (optional)</Label>
          <Select value={opp} onValueChange={setOpp}><SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="none">None</SelectItem>{opps.map((o) => <SelectItem key={o.id} value={o.id}>{o.title}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label>Who sees it</Label>
          <Select value={audience} onValueChange={setAudience}><SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All students</SelectItem>{colleges.filter((c) => c.active).map((c) => <SelectItem key={c.id} value={c.name}>Only {c.name}</SelectItem>)}</SelectContent></Select></div>
        {title.trim() && <div className="rounded-xl border bg-secondary/40 p-3"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Student preview · {kind}</p><p className="mt-1 font-semibold">{title}</p>{body && <p className="text-sm text-muted-foreground">{body}</p>}</div>}
        <label className="flex items-center gap-2 text-sm font-medium"><Switch checked={pinned} onCheckedChange={setPinned} />Pin to top</label>
        <Button onClick={post} className="w-full">Post notice</Button>
      </div>
      <div className="space-y-2">
        <h2 className="font-display text-lg font-bold">Live notices · {notices.length}</h2>
        {notices.map((n) => (
          <div key={n.id} className="flex items-start gap-3 rounded-xl border bg-card p-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs"><span className="rounded-full bg-secondary px-2 py-0.5 font-semibold">{n.kind}</span>{n.pinned && <Pin className="h-3.5 w-3.5" />}<span className="rounded-full border px-2 py-0.5">{!n.audience || n.audience === "all" ? "All students" : n.audience}</span><span className="text-muted-foreground">{n.by ?? "Super Admin"}</span><span className="text-muted-foreground">{new Date(n.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</span></div>
              <p className="mt-1 font-semibold">{n.title}</p>
              <p className="text-sm text-muted-foreground">{n.body}</p>
              {n.opportunityId && (() => { const o = opps.find((x) => x.id === n.opportunityId); return o ? <Link to="/opportunities/$id" params={{ id: o.id }} className="mt-1 inline-block text-sm font-medium text-primary hover:underline">Linked: {o.title}</Link> : <span className="mt-1 inline-block text-xs text-muted-foreground">Linked opportunity no longer listed</span>; })()}
            </div>
            <Button size="icon" variant="ghost" aria-label="Remove notice" onClick={() => { noticesStore.set((l) => l.filter((x) => x.id !== n.id)); adminAudit("Removed notice", n.title); }}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
      </div>
    </div>
  );
}
