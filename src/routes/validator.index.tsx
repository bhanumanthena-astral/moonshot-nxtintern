import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowRight, CopyCheck, Gauge, Hourglass, Inbox, ListTodo, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { OrgAvatar } from "@/components/OpportunityCard";
import { ago } from "@/components/PortalShell";
import { CompletenessBar, ConfidenceRing, DeadlineChip, FlagChip, useNow } from "@/components/validator-bits";
import { queueStore, validatorActions } from "@/lib/demo-stores";
import { CATEGORIES } from "@/lib/data";
import { REJECT_REASONS, type QueueStatus } from "@/lib/seed";
import { completeness, filterQueue, flagsOf, quickMatch, reviewOrder, type QueueSort, type QuickKey } from "@/lib/review";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/validator/")({
  head: () => pageHead("Review queue", "Scraped opportunities waiting for validation, most urgent deadlines first."),
  component: Queue,
});

const TABS: { k: QueueStatus; label: string }[] = [
  { k: "pending", label: "To review" }, { k: "draft", label: "Needs fixing" }, { k: "approved", label: "Approved" }, { k: "rejected", label: "Rejected" },
];
const QUICK: { k: QuickKey; label: string; icon: typeof Inbox; alert?: boolean }[] = [
  { k: "all", label: "In this tab", icon: Inbox }, { k: "urgent", label: "Closing in 48h", icon: Hourglass, alert: true }, { k: "duplicate", label: "Possible duplicates", icon: CopyCheck },
  { k: "low", label: "Low confidence", icon: Gauge }, { k: "missing", label: "Missing details", icon: ListTodo },
];

function Queue() {
  const queue = queueStore.use();
  const now = useNow();
  const nav = useNavigate();
  const [status, setStatus] = useState<QueueStatus>("pending");
  const [quick, setQuick] = useState<QuickKey>("all");
  const [q, setQ] = useState(""); const [category, setCategory] = useState("all"); const [source, setSource] = useState("all"); const [sort, setSort] = useState<QueueSort>("deadline");
  const [sel, setSel] = useState<string[]>([]);
  const [rejectOpen, setRejectOpen] = useState(false); const [reason, setReason] = useState<string>(REJECT_REASONS[0]!);

  const list = useMemo(() => filterQueue(queue, { status, quick, q, category, source, sort }, now), [queue, status, quick, q, category, source, sort, now]);
  const inTab = queue.filter((i) => i.status === status);
  const sources = [...new Set(queue.map((i) => i.sourceName))].sort();
  const order = reviewOrder(queue);
  const open = status === "pending" || status === "draft";
  const selected = list.filter((i) => sel.includes(i.id));
  const readySel = selected.filter((i) => completeness(i.parsed, now).ready);
  const pick = (k: QueueStatus) => { setStatus(k); setSel([]); };
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-[28px] font-bold leading-tight sm:text-[32px]">Review queue</h1>
          <p className="mt-1 text-base text-muted-foreground">{order.length ? <><b className="text-foreground">{order.length} to check</b> · most urgent first · times in IST</> : "All caught up."}</p>
        </div>
        {order[0] && <Button size="lg" className="self-start rounded-full sm:self-auto" onClick={() => nav({ to: "/validator/$id", params: { id: order[0]!.id } })}>Start reviewing<ArrowRight className="h-4 w-4" /></Button>}
      </div>

      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0">
        {QUICK.map(({ k, label, icon: Icon, alert }) => {
          const n = inTab.filter((i) => quickMatch(i, k, now)).length; const on = quick === k; const hot = alert && n > 0 && !on;
          return (
            <button key={k} aria-pressed={on} onClick={() => setQuick(on && k !== "all" ? "all" : k)}
              className={cn("flex min-h-[92px] min-w-[9.5rem] shrink-0 flex-col items-start justify-between gap-2 rounded-[14px] border px-4 py-3 text-left transition sm:min-w-0",
                on ? "border-navy bg-navy text-primary-foreground shadow-lift" : "bg-card hover:-translate-y-0.5 hover:border-navy/30")}>
              <Icon className={cn("h-[18px] w-[18px]", on ? "text-gold" : hot ? "text-coral-deep" : "text-teal-deep")} />
              <span><span className={cn("block font-display text-[28px] font-bold leading-none tabular-nums", hot && "text-coral-deep")}>{n}</span>
                <span className={cn("mt-1 block text-sm font-medium", on ? "text-primary-foreground/90" : "text-muted-foreground")}>{label}</span></span>
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        <div className="-mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div className="flex gap-1 rounded-full border bg-card p-1 shadow-soft">
            {TABS.map((t) => (
              <button key={t.k} onClick={() => pick(t.k)} className={cn("flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors", status === t.k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}>
                {t.label}<span className={cn("rounded-full px-1.5 text-xs tabular-nums", status === t.k ? "bg-primary-foreground/20" : "bg-secondary")}>{queue.filter((i) => i.status === t.k).length}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_repeat(3,10rem)]">
          <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, organiser or source" className="h-10 rounded-full pl-9" /></div>
          <Select value={category} onValueChange={setCategory}><SelectTrigger className="h-10 rounded-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
          <Select value={source} onValueChange={setSource}><SelectTrigger className="h-10 rounded-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All sources</SelectItem>{sources.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
          <Select value={sort} onValueChange={(v) => setSort(v as QueueSort)}><SelectTrigger className="h-10 rounded-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="deadline">Deadline first</SelectItem><SelectItem value="confidence">Lowest confidence</SelectItem><SelectItem value="newest">Newest scraped</SelectItem></SelectContent></Select>
        </div>
      </div>

      {open && list.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card px-4 py-2.5 text-sm shadow-soft">
          <label className="flex items-center gap-2 font-medium"><Checkbox checked={selected.length === list.length} onCheckedChange={(c) => setSel(c ? list.map((i) => i.id) : [])} />Select all</label>
          {selected.length > 0 && <>
            <span className="text-muted-foreground">{selected.length} selected · {readySel.length} ready</span>
            <div className="ml-auto flex gap-2">
              <Button size="sm" variant="outline" className="rounded-full" onClick={() => setRejectOpen(true)}><X className="h-4 w-4" />Reject</Button>
              <Button size="sm" className="rounded-full" disabled={!readySel.length} onClick={() => { validatorActions.bulkApprove(readySel.map((i) => i.id)); toast.success(`Posted ${readySel.length} to students`); setSel([]); }}>Approve {readySel.length} ready</Button>
            </div>
          </>}
        </div>
      )}

      <ul className="space-y-3">
        {list.length === 0 && <li className="rounded-2xl border border-dashed bg-card px-6 py-14 text-center text-muted-foreground">Nothing here right now.</li>}
        {list.map((i) => {
          const c = completeness(i.parsed, now); const flags = flagsOf(i, now);
          return (
            <li key={i.id} className={cn("group relative rounded-2xl border bg-card p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift sm:p-5", sel.includes(i.id) && "border-primary ring-1 ring-primary")}>
              <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 xl:grid-cols-[auto_minmax(0,1fr)_auto_9rem_auto] xl:items-center xl:gap-5">
                <div className="flex items-center gap-3">
                  {open && <Checkbox aria-label={`Select ${i.parsed.title}`} checked={sel.includes(i.id)} onCheckedChange={() => toggle(i.id)} className="relative z-10" />}
                  <OrgAvatar name={i.parsed.company} />
                </div>
                <div className="min-w-0 pr-12 xl:pr-0">
                  <Link to="/validator/$id" params={{ id: i.id }} className="font-display text-lg font-semibold leading-snug after:absolute after:inset-0 after:rounded-2xl hover:text-teal-deep">{i.parsed.title}</Link>
                  <div className="truncate text-sm text-muted-foreground">{i.parsed.company} · {i.parsed.category} · {i.sourceName} · scraped {ago(i.scrapedAt)}</div>
                  {(flags.length > 0 || i.reason) && <div className="mt-2 flex flex-wrap gap-1.5">{flags.filter((f) => f !== "urgent").map((f) => <FlagChip key={f} f={f} />)}{i.reason && <span className="rounded-full bg-secondary px-2.5 py-0.5 text-sm">{i.reason}</span>}</div>}
                </div>
                <div className="col-span-2 flex min-w-0 items-center gap-3 xl:col-span-1"><DeadlineChip iso={i.parsed.deadline} now={now} /></div>
                <CompletenessBar done={c.done} total={c.total} className="col-span-2 xl:col-span-1" />
                <div className="absolute right-4 top-4 xl:static"><ConfidenceRing v={i.confidence} /></div>
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject {selected.length} items</DialogTitle></DialogHeader>
          <RadioGroup value={reason} onValueChange={setReason} className="gap-2">{REJECT_REASONS.map((r) => <label key={r} className="flex items-center gap-2 text-sm"><RadioGroupItem value={r} />{r}</label>)}</RadioGroup>
          <DialogFooter><Button variant="ghost" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { validatorActions.bulkReject(selected.map((i) => i.id), reason); toast(`Rejected ${selected.length}: ${reason}`); setSel([]); setRejectOpen(false); }}>Reject</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
