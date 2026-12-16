import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageTitle, Panel } from "@/components/PortalShell";
import { audit, noticesStore, uid, type NoticeKind } from "@/lib/demo-stores";
import { forCollege } from "@/lib/notices";
import { INST_COLLEGE_NAME } from "@/lib/institution";
import { useAllOpportunities } from "@/lib/live-opps";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/institution/notices")({
  head: () => pageHead("Notices for SRM students", "Post notices that appear on SRM University students' Home notice board."),
  component: Notices,
});
const KINDS: NoticeKind[] = ["Urgent", "Internships", "Events", "General"];

function Notices() {
  const all = noticesStore.use(); const opps = useAllOpportunities();
  const seen = forCollege(all, INST_COLLEGE_NAME);
  const [kind, setKind] = useState<NoticeKind>("General"); const [title, setTitle] = useState(""); const [body, setBody] = useState(""); const [opp, setOpp] = useState("none"); const [pinned, setPinned] = useState(false);
  const post = () => {
    if (!title.trim()) { toast.error("Add a title"); return; }
    noticesStore.set((l) => [{ id: uid(), kind, title: title.trim(), body: body.trim(), at: new Date().toISOString(), pinned, audience: INST_COLLEGE_NAME, by: "Institution admin", ...(opp !== "none" ? { opportunityId: opp } : {}) }, ...l]);
    audit("Institution admin", "Institution admin", "Posted notice", `${title.trim()} → ${INST_COLLEGE_NAME}`);
    setTitle(""); setBody(""); setOpp("none"); setPinned(false); toast.success("Notice posted to SRM students");
  };
  return (
    <>
      <PageTitle title="Notices" desc="Shown on the Home notice board of your students only" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Panel title="New notice">
          <div className="space-y-3">
            <div className="space-y-1.5"><Label>Category</Label><Select value={kind} onValueChange={(v) => setKind(v as NoticeKind)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{KINDS.map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1.5"><Label htmlFor="it">Title</Label><Input id="it" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} /></div>
            <div className="space-y-1.5"><Label htmlFor="ib">Message</Label><Textarea id="ib" value={body} onChange={(e) => setBody(e.target.value)} maxLength={280} rows={3} /></div>
            <div className="space-y-1.5"><Label>Link to opportunity (optional)</Label><Select value={opp} onValueChange={setOpp}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">None</SelectItem>{opps.map((o) => <SelectItem key={o.id} value={o.id}>{o.title}</SelectItem>)}</SelectContent></Select></div>
            <label className="flex items-center gap-2 text-sm"><Switch checked={pinned} onCheckedChange={setPinned} />Pin to top</label>
            <Button onClick={post} className="w-full">Post to SRM students</Button>
          </div>
        </Panel>
        <div className="space-y-2">
          <h2 className="font-display text-lg font-bold">What your students see · {seen.length}</h2>
          {seen.map((n) => { const mine = n.audience === INST_COLLEGE_NAME; return (
            <div key={n.id} className="flex items-start gap-3 rounded-xl border bg-card p-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs"><Badge variant="secondary">{n.kind}</Badge><Badge variant="outline">{mine ? (n.by ?? "Super Admin") + " · SRM only" : "NextIntern · all students"}</Badge><span className="text-muted-foreground">{new Date(n.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</span></div>
                <p className="mt-1 font-semibold">{n.title}</p><p className="text-sm text-muted-foreground">{n.body}</p>
                {n.opportunityId && <Link to="/opportunities/$id" params={{ id: n.opportunityId }} className="text-sm text-primary">Open linked opportunity →</Link>}
              </div>
              {mine && <Button size="icon" variant="ghost" aria-label="Remove notice" onClick={() => { noticesStore.set((l) => l.filter((x) => x.id !== n.id)); audit("Institution admin", "Institution admin", "Removed notice", n.title); }}><Trash2 className="h-4 w-4" /></Button>}
            </div>); })}
        </div>
      </div>
    </>
  );
}
