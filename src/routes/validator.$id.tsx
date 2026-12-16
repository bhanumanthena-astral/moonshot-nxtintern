import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, ArrowLeft, Check, ChevronLeft, ChevronRight, CircleCheck, CircleDashed, Copy, Eye, ExternalLink, Link2, Merge, Plus, Undo2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { OpportunityCard } from "@/components/OpportunityCard";
import { ago } from "@/components/PortalShell";
import { ConfidenceRing, DeadlineChip, useNow } from "@/components/validator-bits";
import { BRANCHES, CATEGORIES, MODES, OPPORTUNITIES, STAGES, stageLabel } from "@/lib/data";
import { REJECT_REASONS, type Parsed, type PayType } from "@/lib/seed";
import { CURRENT_VALIDATOR, audit, queueStore, validatorActions } from "@/lib/demo-stores";
import { DetailsPreview, DetailsReview, confirmAt, isBlocked, nextUnchecked, removeAt } from "@/components/ValidatorDetails";
import { detailCounts } from "@/lib/details";
import { normalize } from "@/lib/validation";
import { completeness, diffFields, highlightTerms, isUrl, reviewChecks, reviewOrder } from "@/lib/review";
import { toOpportunity } from "@/lib/live-opps";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/validator/$id")({
  head: () => pageHead("Check item", "Compare the original source with the captured details, fix and post."),
  component: CheckView,
});

const INTERESTS = ["Software", "Web development", "AI / ML", "Data science", "Blockchain", "Competitive programming", "Design", "Business", "Hardware", "Social impact"];
const DOCS = ["Resume", "College ID", "Transcript", "Cover letter", "GitHub profile", "Portfolio"];
const toLocal = (iso?: string) => { if (!iso) return ""; const d = new Date(iso); if (Number.isNaN(+d)) return ""; return new Date(d.getTime() + 330 * 60000).toISOString().slice(0, 16); };
const fromLocal = (v: string) => (v ? new Date(`${v}:00+05:30`).toISOString() : undefined);
const STATUS_LABEL = { pending: "To review", draft: "Needs fixing", approved: "Approved", rejected: "Rejected" } as const;

function CheckView() {
  const { id } = Route.useParams();
  const queue = queueStore.use();
  const item = queue.find((q) => q.id === id);
  if (!item) return <div className="rounded-2xl border bg-card p-10 text-center"><p className="font-semibold">This item is no longer in the queue.</p><Link to="/validator" className="mt-3 inline-block font-semibold text-teal-deep">Back to queue</Link></div>;
  return <Checker key={item.id} id={id} />;
}

function Checker({ id }: { id: string }) {
  const queue = queueStore.use();
  const item = queue.find((q) => q.id === id)!;
  const nav = useNavigate();
  const now = useNow();
  const started = useRef(Date.now());
  const [p, setP] = useState<Parsed>(item.parsed);
  const [dialog, setDialog] = useState<null | "reject" | "preview">(null);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [linkOk, setLinkOk] = useState<boolean | null>(null);
  const [dupDismissed, setDupDismissed] = useState(false);
  const [editKey, setEditKey] = useState<string | null>(null);
  const [hoverQuote, setHoverQuote] = useState<string | null>(null);
  useEffect(() => { setP(item.parsed); }, [item.parsed]);

  const c = useMemo(() => completeness(p, now), [p, now]);
  const checks = useMemo(() => reviewChecks(p, now), [p, now]);
  const suggestions = useMemo(() => normalize(p), [p]);
  const dup = !dupDismissed && item.duplicateOf ? (queue.find((q) => q.id === item.duplicateOf)?.parsed ?? OPPORTUNITIES.find((o) => o.id === item.duplicateOf)) : undefined;
  const dupDiff = dup ? diffFields(p, { ...dup, stipend: dup.stipend ?? "", deadline: dup.deadline ?? "" } as Partial<Parsed>) : [];
  const changes = item.previous ? diffFields(item.previous, p) : [];
  const order = reviewOrder(queue);
  const idx = order.findIndex((q) => q.id === id);
  const prevId = idx > 0 ? order[idx - 1]?.id : undefined;
  const nextAfter = order.filter((q) => q.id !== id)[Math.max(0, idx)]?.id;
  const go = (to?: string) => (to ? nav({ to: "/validator/$id", params: { id: to } }) : nav({ to: "/validator" }));
  const set = <K extends keyof Parsed>(k: K, v: Parsed[K]) => setP((x) => ({ ...x, [k]: v }));
  const secs = () => Math.round((Date.now() - started.current) / 1000);
  const decided = item.status === "approved" || item.status === "rejected";

  const approve = () => {
    if (!c.ready) { toast.error("Fix the required items first"); return; }
    let final = p;
    if (p.details) {
      const n = detailCounts(p.details);
      final = { ...p, details: { ...p.details, checkedAt: new Date().toISOString(), checkedBy: CURRENT_VALIDATOR } };
      audit(CURRENT_VALIDATOR, "Validator", `Checked details: ${n.confirmed} confirmed, ${n.edited} edited, ${n.removed} removed`, p.title);
    }
    validatorActions.approve(id, final, secs()); toast.success("Posted to eligible students", { action: { label: "Undo", onClick: () => validatorActions.undoLast() } }); go(nextAfter); };
  const finish = () => {
    if (!reason || (reason === "Other" && !note.trim())) { toast.error("Add a short note for Other"); return; }
    validatorActions.reject(id, reason, note, secs());
    toast(`Rejected: ${reason}`, { action: { label: "Undo", onClick: () => validatorActions.undoLast() } });
    setDialog(null); go(nextAfter);
  };
  const openDialog = (d: "reject", r = "") => { setReason(r || REJECT_REASONS[0]!); setNote(""); setDialog(d); };

  const detailKey = (verb: "c" | "e" | "x") => {
    const n = nextUnchecked(p.details);
    if (!p.details || !n) { toast("No unchecked details left"); return; }
    if (verb === "e") { setEditKey(`${n.g}#${n.i}`); document.getElementById("listing-details")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (verb === "c" && isBlocked(p.details, n.g, n.i, p.officialUrl || p.applyUrl)) { toast.error("The next detail has a problem: edit or remove it first"); setEditKey(`${n.g}#${n.i}`); return; }
    setP((x) => (x.details ? { ...x, details: verb === "c" ? confirmAt(x.details, n.g, n.i) : removeAt(x.details, n.g, n.i) } : x));
    toast(verb === "c" ? "Confirmed the next detail" : "Removed the next detail");
  };
  const keys = useRef({ approve, openDialog, prevId, nextAfter, go, detailKey });
  keys.current = { approve, openDialog, prevId, nextAfter, go, detailKey };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable || document.querySelector("[role=dialog]")) return;
      const k = keys.current;
      if (e.key === "a") k.approve(); else if (e.key === "c" || e.key === "e" || e.key === "x") k.detailKey(e.key); else if (e.key === "r") k.openDialog("reject"); else if (e.key === "j") k.go(k.nextAfter); else if (e.key === "k" && k.prevId) k.go(k.prevId);
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, []);

  const checkLink = () => { const ok = isUrl(p.applyUrl); setLinkOk(ok); toast[ok ? "success" : "error"](ok ? "Link opens fine (demo check)" : "That doesn't look like a working link"); };
  const opp = toOpportunity(`v-${id}`, p, item.scrapedAt);

  return (
    <div className="space-y-5 pb-28">
      {/* Top strip */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Link to="/validator" className="-ml-2 flex h-10 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-medium hover:bg-secondary"><ArrowLeft className="h-4 w-4" />Queue</Link>
          {idx >= 0 && <span className="truncate text-sm text-muted-foreground">{idx + 1} of {order.length} to check</span>}
        </div>
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" className="rounded-full" disabled={!prevId} onClick={() => go(prevId)} aria-label="Previous (K)"><ChevronLeft className="h-5 w-5" /></Button>
          <Button size="icon" variant="ghost" className="rounded-full" disabled={!nextAfter} onClick={() => go(nextAfter)} aria-label="Next (J)"><ChevronRight className="h-5 w-5" /></Button>
        </div>
      </div>

      <header className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
        <div className="flex items-start gap-4">
          <ConfidenceRing v={item.confidence} size={52} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-full border px-2.5 py-0.5 font-medium text-muted-foreground">{p.category}</span>
              <span className={cn("rounded-full px-2.5 py-0.5 font-semibold", decided ? "bg-secondary" : "bg-accent text-accent-foreground")}>{STATUS_LABEL[item.status]}{item.reason ? ` · ${item.reason}` : ""}</span>
              {item.kind === "updated" && <span className="rounded-full bg-accent px-2.5 py-0.5 font-medium text-accent-foreground">Updated listing</span>}
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold leading-tight sm:text-[28px]">{p.title || "Untitled"}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{p.company} · from {item.sourceName} · scraped {ago(item.scrapedAt)}{item.reviewer ? ` · ${item.status.replace("-", " ")} by ${item.reviewer}` : ""}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2"><DeadlineChip iso={p.deadline} now={now} />
              <span className="text-sm text-muted-foreground"><b className="text-foreground">{c.done} of {c.total}</b> details · {c.blockers.length ? <span className="font-semibold text-coral-deep">{c.blockers.length} must fix</span> : "ready to post"}</span></div>
          </div>
        </div>
      </header>

      {dup && (
        <section className="rounded-2xl border border-gold bg-gold/10 p-4 sm:p-5">
          <div className="flex items-start gap-3"><Copy className="mt-0.5 h-5 w-5 shrink-0 text-gold-foreground" />
            <div className="min-w-0 flex-1"><h2 className="font-semibold">Possible duplicate of “{dup.title}” by {dup.company}</h2>
              <p className="text-sm text-muted-foreground">{dupDiff.length ? "These details differ:" : "All key details match."}</p></div></div>
          {dupDiff.length > 0 && <DiffTable rows={dupDiff} a="This item" b="Existing" />}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" className="rounded-full" onClick={() => openDialog("reject", "Duplicate of another listing")}>Keep existing</Button>
            <Button size="sm" variant="outline" className="rounded-full" onClick={() => { setDupDismissed(true); toast("Kept as a separate opportunity"); }}>Keep this one too</Button>
            <Button size="sm" variant="outline" className="rounded-full" onClick={() => { setP((x) => ({ ...x, stipend: x.stipend || dup.stipend || "", eligibility: x.eligibility || dup.eligibility || "", ...(!x.description && "description" in dup && dup.description ? { description: dup.description } : {}) })); toast("Filled blanks from the existing listing"); }}><Merge className="h-4 w-4" />Merge blanks</Button>
          </div>
        </section>
      )}

      {changes.length > 0 && (
        <section className="rounded-2xl border bg-card p-4 shadow-soft sm:p-5"><h2 className="font-semibold">What changed since the last version</h2><DiffTable rows={changes} a="Before" b="Now" /></section>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)_300px]">
        {/* Source */}
        <section className="min-w-0 space-y-3 rounded-2xl border bg-card p-4 shadow-soft sm:p-5 lg:sticky lg:top-20 lg:self-start">
          <div className="flex items-center justify-between gap-2"><h2 className="font-display text-lg font-semibold">Original source</h2>
            <Button size="sm" variant="outline" className="rounded-full" asChild><a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">Open<ExternalLink className="h-3.5 w-3.5" /></a></Button></div>
          {(item.pages?.length ? item.pages : [{ url: item.sourceUrl, title: "", text: item.raw }]).map((pg, n) => (
            <div key={pg.url + n} className="space-y-2">
              {pg.title && <div className="flex items-center justify-between gap-2"><h3 className="min-w-0 truncate text-sm font-semibold">{pg.title}</h3>{n > 0 && <a href={pg.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs font-medium text-teal-deep">Open</a>}</div>}
              <div className="truncate rounded-lg bg-secondary px-3 py-1.5 font-mono text-xs text-muted-foreground">{pg.url}</div>
              <Highlighted text={pg.text} terms={highlightTerms(p)} focus={hoverQuote} />
            </div>
          ))}
          <p className="text-sm text-muted-foreground">Highlighted words were picked up by the scraper. Hover a listing detail to see the words it was taken from.</p>
        </section>

        {/* Form */}
        <div className="min-w-0 space-y-4">
          <FormSection title="Basics">
            <F label="Title" span><Input value={p.title} onChange={(e) => set("title", e.target.value)} /></F>
            <F label="Organiser"><Input value={p.company} onChange={(e) => set("company", e.target.value)} /></F>
            <F label="Category"><Select value={p.category} onValueChange={(v) => set("category", v as Parsed["category"])}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{CATEGORIES.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></F>
            <F label="About" hint="1–2 sentences students can scan" span><Textarea rows={3} value={p.description ?? ""} onChange={(e) => set("description", e.target.value)} /></F>
            <F label="Interest tags" span><Tags value={p.interests ?? []} options={INTERESTS} onChange={(v) => set("interests", v)} /></F>
          </FormSection>

          <FormSection title="Where and when">
            <F label="Mode"><Select value={p.mode} onValueChange={(v) => set("mode", v as Parsed["mode"])}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{MODES.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></F>
            <F label="Location"><Input value={p.location} onChange={(e) => set("location", e.target.value)} /></F>
            <F label="Opens on (IST)" hint="Leave empty if open now"><Input type="datetime-local" value={toLocal(p.opensAt)} onChange={(e) => set("opensAt", fromLocal(e.target.value))} /></F>
            <F label="Deadline (IST)"><Input type="datetime-local" value={toLocal(p.deadline)} onChange={(e) => e.target.value && set("deadline", fromLocal(e.target.value)!)} /></F>
            <F label="Event / contest date (IST)" hint="For hackathons, contests, events"><Input type="datetime-local" value={toLocal(p.eventDate)} onChange={(e) => set("eventDate", fromLocal(e.target.value))} /></F>
            <F label="Duration"><Input value={p.duration ?? ""} placeholder="e.g. 6 months, 36 hours" onChange={(e) => set("duration", e.target.value)} /></F>
            <div className="flex items-center gap-2 sm:col-span-2"><Switch checked={p.international} onCheckedChange={(v) => set("international", v)} id="intl" /><Label htmlFor="intl">International</Label></div>
          </FormSection>

          <FormSection title="Pay and prizes">
            <F label="Type"><Select value={p.payType || "none"} onValueChange={(v) => set("payType", (v === "none" ? "" : v) as PayType)}><SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="none">Not set</SelectItem><SelectItem value="month">Per month (stipend)</SelectItem><SelectItem value="one-time">One-time (prize)</SelectItem><SelectItem value="unpaid">Unpaid / free</SelectItem></SelectContent></Select></F>
            <F label="Amount"><Input value={p.stipend} disabled={p.payType === "unpaid"} placeholder="e.g. ₹40,000 / month" onChange={(e) => set("stipend", e.target.value)} /></F>
          </FormSection>

          <FormSection title="Who can apply">
            <F label="Years" hint="None = anytime" span><div className="flex flex-wrap gap-2">{STAGES.map((y) => (
              <Toggle key={y} on={p.years.includes(y)} onClick={() => set("years", p.years.includes(y) ? p.years.filter((x) => x !== y) : [...p.years, y].sort())}>{stageLabel(y)}</Toggle>))}</div></F>
            <F label="Branches" hint="None = all branches" span><div className="flex flex-wrap gap-2">{BRANCHES.map((b) => (
              <Toggle key={b} on={p.branches.includes(b)} onClick={() => set("branches", p.branches.includes(b) ? p.branches.filter((x) => x !== b) : [...p.branches, b])}>{b}</Toggle>))}</div></F>
            <F label="Team size"><Input value={p.teamSize ?? ""} placeholder="e.g. Individual, 1–3" onChange={(e) => set("teamSize", e.target.value)} /></F>
            <F label="Other eligibility" span><Textarea rows={2} value={p.eligibility} onChange={(e) => set("eligibility", e.target.value)} /></F>
          </FormSection>

          <FormSection title="How to apply">
            <F label="Steps" span><Steps value={p.steps ?? []} onChange={(v) => set("steps", v)} /></F>
            <F label="Apply link" span><div className="flex gap-2"><Input value={p.applyUrl} onChange={(e) => { set("applyUrl", e.target.value); setLinkOk(null); }} />
              <Button type="button" variant="outline" className="shrink-0" onClick={checkLink}>{linkOk ? <CircleCheck className="h-4 w-4 text-teal-deep" /> : <Link2 className="h-4 w-4" />}Check</Button></div></F>
            <F label="Official page" hint="The employer's own page, when the apply link is on another site" span><Input value={p.officialUrl ?? ""} placeholder="https://" onChange={(e) => set("officialUrl", e.target.value || undefined)} /></F>
            <F label="Documents needed" span><Tags value={p.documents ?? []} options={DOCS} onChange={(v) => set("documents", v)} /></F>
            <F label="Application fee"><Input value={p.fee ?? ""} placeholder="e.g. Free, ₹200" onChange={(e) => set("fee", e.target.value)} /></F>
          </FormSection>

          <div id="listing-details" className="scroll-mt-20">
            <DetailsReview details={p.details} onChange={(d) => set("details", d)} pages={item.pages?.length ? item.pages : [{ url: item.sourceUrl, text: item.raw }]}
              officialUrl={p.officialUrl || p.applyUrl} editKey={editKey} setEditKey={setEditKey} onHover={setHoverQuote} />
          </div>
        </div>

        {/* Checklist */}
        <aside className="min-w-0 space-y-4 lg:col-span-2 xl:col-span-1 xl:sticky xl:top-20 xl:self-start">
          <section className="rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
            <div className="flex items-baseline justify-between"><h2 className="font-display text-lg font-semibold">Checklist</h2><span className="text-sm font-semibold tabular-nums">{c.pct}%</span></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary"><div className={cn("h-full rounded-full transition-all", c.ready ? "bg-teal-deep" : "bg-coral")} style={{ width: `${c.pct}%` }} /></div>
            {(["required", "recommended"] as const).map((lvl) => (
              <div key={lvl} className="mt-4"><div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{lvl === "required" ? "Must have to post" : "Good to have"}</div>
                <ul className="mt-2 space-y-2">{checks.filter((x) => x.level === lvl).map((x) => (
                  <li key={x.key} className="flex gap-2 text-sm">{x.ok ? <CircleCheck className="h-[18px] w-[18px] shrink-0 text-teal-deep" /> : lvl === "required" ? <AlertTriangle className="h-[18px] w-[18px] shrink-0 text-coral-deep" /> : <CircleDashed className="h-[18px] w-[18px] shrink-0 text-gold-foreground" />}
                    <span><span className={cn("font-medium", x.ok && "text-muted-foreground")}>{x.label}</span>{!x.ok && <span className="block text-muted-foreground">{x.hint}</span>}</span></li>))}</ul></div>
            ))}
          </section>
          {suggestions.length > 0 && (
            <section className="rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
              <h2 className="font-display text-lg font-semibold">Quick fixes</h2>
              <ul className="mt-3 space-y-2">{suggestions.map((s) => (
                <li key={s.label} className="flex items-center justify-between gap-2 rounded-xl bg-secondary px-3 py-2 text-sm"><span className="min-w-0">{s.label}</span>
                  <Button size="sm" variant="ghost" onClick={() => setP({ ...p, ...s.patch })}><Check className="h-3.5 w-3.5" />Apply</Button></li>))}</ul>
              {suggestions.length > 1 && <Button size="sm" variant="outline" className="mt-2 rounded-full" onClick={() => setP(suggestions.reduce((acc, s) => ({ ...acc, ...s.patch }), p))}>Apply all</Button>}
            </section>
          )}
          <Button variant="outline" className="w-full rounded-full" onClick={() => setDialog("preview")}><Eye className="h-4 w-4" />Preview as student</Button>
          <p className="hidden text-center text-xs text-muted-foreground lg:block">Shortcuts: A approve · R reject · J next · K previous · C / E / X confirm, edit or remove the next detail</p>
        </aside>
      </div>

      {/* Action bar */}
      <div className="fixed inset-x-3 bottom-3 z-30 mx-auto max-w-[1100px] rounded-2xl border bg-card/95 p-2.5 shadow-overlay backdrop-blur sm:inset-x-6">
        <div className="flex items-center gap-2">
          <span className={cn("mr-auto hidden min-w-0 truncate pl-2 text-sm md:block", c.ready ? "text-muted-foreground" : "font-semibold text-coral-deep")}>{c.ready ? (c.missing.length ? `Ready · ${c.missing.length} nice-to-have missing` : "Ready to post") : `${c.blockers.length} must fix: ${c.blockers.map((b) => b.label.toLowerCase()).join(", ")}`}</span>
          {decided ? <>
            <span className="mr-auto pl-2 text-sm text-muted-foreground md:mr-0">{STATUS_LABEL[item.status]}</span>
            <Button variant="outline" className="rounded-full" onClick={() => { const u = validatorActions.undoLast(); toast(u ? "Moved back to the queue" : "Nothing to undo"); }}><Undo2 className="h-4 w-4" />Undo</Button>
          </> : <>
            <Button variant="ghost" className="rounded-full px-3" onClick={() => { validatorActions.save(id, p); toast.success("Saved to Needs fixing"); }}>Save</Button>
            <Button variant="outline" className="rounded-full px-3" onClick={() => openDialog("reject")}><X className="h-4 w-4" /><span className="hidden sm:inline">Reject</span></Button>
            <Button className="ml-auto rounded-full md:ml-0" disabled={!c.ready} onClick={approve}><Check className="h-4 w-4" />Approve<span className="hidden sm:inline"> & post</span></Button>
          </>}
        </div>
      </div>

      <Dialog open={dialog === "reject"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject this item</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Students won't see it. The reason is saved in the audit log. Source and link problems also reach the tech team on the Super Admin Sources page.</p>
          <RadioGroup value={reason} onValueChange={setReason} className="gap-2">{REJECT_REASONS.map((r) => <label key={r} className="flex items-center gap-2 text-sm"><RadioGroupItem value={r} />{r}</label>)}</RadioGroup>
          <div className="space-y-1.5"><Label htmlFor="note">Note {reason === "Other" ? "(required)" : "(optional)"}</Label><Textarea id="note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What should the team know?" /></div>
          <DialogFooter><Button variant="ghost" onClick={() => setDialog(null)}>Cancel</Button><Button variant="destructive" onClick={finish}>Reject</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "preview"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader><DialogTitle>How students will see it</DialogTitle></DialogHeader>
          <div className="pointer-events-none"><OpportunityCard o={opp} /></div>
          <dl className="grid grid-cols-2 gap-2 text-sm">{[["Pay / prize", p.stipend || (p.payType === "unpaid" ? "Unpaid" : "Not stated")], ["Where", `${p.mode} · ${p.location}`], ["Duration", p.duration || "—"], ["Team", p.teamSize || "—"], ["Fee", p.fee || "—"], ["Documents", p.documents?.join(", ") || "—"]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-secondary px-3 py-2"><dt className="text-muted-foreground">{k}</dt><dd className="font-semibold">{v}</dd></div>))}</dl>
          {p.description && <p className="text-sm leading-relaxed">{p.description}</p>}
          {!!p.steps?.length && <ol className="list-decimal space-y-1 pl-5 text-sm">{p.steps.filter(Boolean).map((s, i) => <li key={i}>{s}</li>)}</ol>}
          <DetailsPreview d={p.details} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rounded-2xl border bg-card p-4 shadow-soft sm:p-5"><h2 className="mb-4 font-display text-lg font-semibold">{title}</h2><div className="grid gap-4 sm:grid-cols-2">{children}</div></section>;
}
function F({ label, hint, span, children }: { label: string; hint?: string; span?: boolean; children: ReactNode }) {
  return <div className={cn("min-w-0 space-y-1.5", span && "sm:col-span-2")}><Label className="text-sm">{label}{hint && <span className="ml-1 font-normal text-muted-foreground">· {hint}</span>}</Label>{children}</div>;
}
function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={cn("h-9 rounded-full border px-3.5 text-sm font-medium transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary")}>{on && <Check className="-ml-0.5 mr-1 inline h-3.5 w-3.5" />}{children}</button>;
}
function Tags({ value, options, onChange }: { value: string[]; options: string[]; onChange: (v: string[]) => void }) {
  const [t, setT] = useState("");
  const all = [...new Set([...options, ...value])];
  const add = () => { const v = t.trim(); if (v && !value.includes(v)) onChange([...value, v]); setT(""); };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">{all.map((o) => <Toggle key={o} on={value.includes(o)} onClick={() => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])}>{o}</Toggle>)}</div>
      <div className="flex gap-2"><Input value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())} placeholder="Add another" className="h-9" /><Button type="button" size="sm" variant="outline" onClick={add}><Plus className="h-4 w-4" />Add</Button></div>
    </div>
  );
}
function Steps({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const list = value.length ? value : [""];
  return (
    <ol className="space-y-2">
      {list.map((s, i) => (
        <li key={i} className="flex items-center gap-2">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-accent-foreground">{i + 1}</span>
          <Input value={s} placeholder="e.g. Register on the website" onChange={(e) => onChange(list.map((x, j) => (j === i ? e.target.value : x)))} />
          <Button type="button" size="icon" variant="ghost" aria-label="Remove step" onClick={() => onChange(list.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
        </li>
      ))}
      <li><Button type="button" size="sm" variant="outline" className="rounded-full" onClick={() => onChange([...list, ""])}><Plus className="h-4 w-4" />Add step</Button></li>
    </ol>
  );
}
const escRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
function Highlighted({ text, terms, focus }: { text: string; terms: string[]; focus?: string | null }) {
  const ref = useRef<HTMLElement>(null);
  const hit = !!focus && new RegExp(escRe(focus), "i").test(text);
  useEffect(() => { if (hit) ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [hit, focus]);
  const mark = (chunk: string, k: string) => {
    const esc = terms.filter(Boolean).map(escRe);
    const parts = esc.length ? chunk.split(new RegExp(`(${esc.join("|")})`, "gi")) : [chunk];
    return parts.map((x, i) => (i % 2 ? <mark key={`${k}-${i}`} className="rounded bg-accent px-0.5 text-accent-foreground">{x}</mark> : x));
  };
  const outer = hit ? text.split(new RegExp(`(${escRe(focus!)})`, "i")) : [text];
  return <pre className="whitespace-pre-wrap break-words rounded-xl border bg-background p-4 font-sans text-[15px] leading-relaxed">{outer.map((chunk, j) => (j % 2 ? <mark key={`f${j}`} ref={ref} className="rounded bg-gold/40 px-0.5 text-foreground ring-2 ring-gold">{chunk}</mark> : mark(chunk, `t${j}`)))}</pre>;
}
function DiffTable({ rows, a, b }: { rows: { key: string; label: string; from: string; to: string }[]; a: string; b: string }) {
  return (
    <div className="mt-3 overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-sm"><thead><tr className="text-left text-muted-foreground"><th className="px-3 py-2 font-medium">Field</th><th className="px-3 py-2 font-medium">{a}</th><th className="px-3 py-2 font-medium">{b}</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.key} className="border-t"><td className="px-3 py-2 font-medium">{r.label}</td><td className={cn("px-3 py-2 text-muted-foreground", a === "Before" && "line-through decoration-coral/60")}>{r.from}</td><td className="px-3 py-2 font-semibold">{r.to}</td></tr>)}</tbody></table>
    </div>
  );
}
