import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Mail, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageTitle, Panel, ago } from "@/components/PortalShell";
import { adminAudit, collegesStore, templatesStore } from "@/lib/demo-stores";
import type { DigestTemplate } from "@/lib/seed";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/digests")({
  head: () => pageHead("Digest notifications", "Email and WhatsApp digest templates and their send schedule."),
  component: Digests,
});

const SAMPLE: Record<string, string> = { first_name: "Asha", count_new: "18", count_closing: "6", closing_list: "• Google STEP Intern (today)\n• Smart India Hackathon (2 days)", new_list: "• Flipkart GRiD 7.0\n• ETHIndia 2026", dashboard_link: "nextintern.com/dashboard" };
const render = (s: string) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => SAMPLE[k] ?? `{{${k}}}`);
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function Digests() {
  const list = templatesStore.use();
  const colleges = collegesStore.use();
  const [sel, setSel] = useState(list[0]!.id);
  const t = (list.find((x) => x.id === sel) ?? list[0])!;
  const [draft, setDraft] = useState<DigestTemplate>(t);
  useEffect(() => setDraft(t), [t.id]);
  const set = <K extends keyof DigestTemplate>(k: K, v: DigestTemplate[K]) => setDraft({ ...draft, [k]: v });
  return (
    <>
      <PageTitle title="Digests" desc="Templates and schedules for the student email and WhatsApp digests." />
      <div className="grid gap-3 md:grid-cols-3">{list.map((x) => (
        <button key={x.id} onClick={() => setSel(x.id)} className={cn("rounded-xl border bg-card p-4 text-left shadow-soft transition", x.id === sel && "ring-2 ring-primary")}>
          <div className="flex items-center gap-2 text-sm font-medium">{x.channel === "Email" ? <Mail className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}{x.name}</div>
          <div className="mt-1 text-xs text-muted-foreground">{x.frequency}{x.day ? ` · ${x.day}` : ""} at {x.sendTime} · {x.enabled ? "On" : "Off"}</div>
          <div className="mt-3 flex justify-between text-xs"><span>{x.recipients.toLocaleString("en-IN")} recipients</span><span>{Math.round(x.openRate * 100)}% open</span></div>
          <div className="text-xs text-muted-foreground">Last sent {ago(x.lastSent)}</div>
        </button>
      ))}</div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Edit template">
          <div className="space-y-3">
            <div className="flex items-center gap-2"><Switch id="en" checked={draft.enabled} onCheckedChange={(v) => set("enabled", v)} /><Label htmlFor="en">Enabled</Label></div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5"><Label>Frequency</Label><Select value={draft.frequency} onValueChange={(v) => set("frequency", v as DigestTemplate["frequency"])}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Daily">Daily</SelectItem><SelectItem value="Weekly">Weekly</SelectItem></SelectContent></Select></div>
              <div className="space-y-1.5"><Label>Day</Label><Select disabled={draft.frequency === "Daily"} value={draft.day ?? "Monday"} onValueChange={(v) => set("day", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{DAYS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><Label>Time (IST)</Label><Input type="time" value={draft.sendTime} onChange={(e) => set("sendTime", e.target.value)} /></div>
            </div>
            <div className="space-y-1.5"><Label>Send to</Label><Select value={draft.audience ?? "all"} onValueChange={(v) => setDraft({ ...draft, audience: v, recipients: v === "all" ? t.recipients : (colleges.find((c) => c.name === v)?.students ?? 0) })}><SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">All opted-in students</SelectItem>{colleges.filter((c) => c.active).map((c) => <SelectItem key={c.id} value={c.name}>Only {c.name}</SelectItem>)}</SelectContent></Select>
              <p className="text-xs text-muted-foreground">About {draft.recipients.toLocaleString("en-IN")} recipients</p></div>
            {draft.channel === "Email" && <div className="space-y-1.5"><Label>Subject</Label><Input value={draft.subject} onChange={(e) => set("subject", e.target.value)} /></div>}
            <div className="space-y-1.5"><Label>Body</Label><Textarea rows={8} className="font-mono text-xs" value={draft.body} onChange={(e) => set("body", e.target.value)} /></div>
            <p className="text-xs text-muted-foreground">Variables: {Object.keys(SAMPLE).map((k) => `{{${k}}}`).join(" ")}</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => { templatesStore.set((s) => s.map((x) => x.id === draft.id ? draft : x)); adminAudit("Updated digest template", draft.name); toast.success("Template saved"); }}>Save</Button>
              <Button variant="outline" onClick={() => toast.success("Test sent to admin@nextintern.com")}>Send test</Button>
              <Button variant="outline" onClick={() => { templatesStore.set((s) => s.map((x) => x.id === draft.id ? { ...x, lastSent: new Date().toISOString() } : x)); adminAudit("Sent digest", `${draft.name} — ${draft.recipients.toLocaleString("en-IN")} students`); toast.success(`Sending to ${draft.recipients.toLocaleString("en-IN")} students`); }}><Send className="mr-1 h-4 w-4" />Send now</Button>
            </div>
          </div>
        </Panel>
        <Panel title="Preview" desc="With sample data">
          <div className={cn("rounded-lg border p-4 text-sm", draft.channel === "WhatsApp" ? "ml-auto max-w-sm rounded-2xl bg-success/10" : "bg-background")}>
            {draft.channel === "Email" && <div className="mb-3 border-b pb-2 font-semibold">{render(draft.subject)}</div>}
            <pre className="whitespace-pre-wrap font-sans">{render(draft.body)}</pre>
          </div>
        </Panel>
      </div>
    </>
  );
}
