import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  BookOpen, Building2, Camera, Check, ChevronDown, Clock, Copy, Download, FileText, GraduationCap, Hourglass, Laptop, Lock, Mail, MessageCircle,
  Plus, Printer, Send, ShieldCheck, Trash2, Upload, UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { OrgAvatar } from "@/components/OpportunityCard";
import { DOC_LABEL, EMPTY_FILE, fmtDay, internHours, internshipProblem, mentorCovers, needsNoc, storyHas, storyMonth, type CreditInternship, type CreditRule, type DocKind, type Mode } from "@/lib/credits";
import { downloadFile, nocHtml, openPrintable, reportDocHtml, type Who } from "@/lib/credit-docs";
import { useAllOpportunities } from "@/lib/live-opps";
import { actions, getState, useStore } from "@/lib/store";
import { uid } from "@/lib/story";
import { cn } from "@/lib/utils";
import { CertificateSample, DOC_HELP, HELP, InfoTip, useFocus, type Section } from "./help";
import { WeekLegend, WeekStrip } from "./weeks";

export const shortDay = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00+05:30` : iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
const MODE_ICON: Record<Mode, typeof Building2> = { "On campus": GraduationCap, Company: Building2, Remote: Laptop };
export const firstName = (m: string) => (m.startsWith("Dr.") ? m : m.split(" ")[0]!);
export const printPage = (html: string) => { if (!openPrintable(html)) toast("Allow pop-ups to open the page"); };
export const mentorText = (i: CreditInternship, who: Who) => `Hi ${firstName(i.mentor)}, could you confirm my ${internHours(i)} internship hours at ${i.org}? My weekly log is here, and it takes a minute: https://nxtintern.com/confirm/${i.id} (${who.name})`;
export function askMentor(i: CreditInternship) { actions.askMentor(i.id); toast(`Sent to ${i.mentorEmail}`); }
export const getReport = (who: Who, i: CreditInternship) => { downloadFile(`${who.name.replace(/\s+/g, "_")}_Internship_Report.doc`, reportDocHtml(who, i), "application/msword"); toast.success("Report template downloaded. It opens in Word or Google Docs."); };

type Tone = "done" | "todo" | "wait" | "none";
function Row({ id, icon: Icon, title, summary, tone, open, toggle, help, children, flash }: {
  id: string; icon: typeof Clock; title: string; summary: ReactNode; tone: Tone; open: boolean; toggle: () => void; help?: ReactNode; children: ReactNode; flash: boolean;
}) {
  return (
    <section id={id} className={cn("scroll-mt-28 rounded-xl transition-shadow duration-700", flash && "ring-2 ring-teal-deep/50")}>
      <div className="flex items-center gap-2 py-3">
        <button type="button" onClick={toggle} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", tone === "done" ? "bg-accent text-teal-deep" : tone === "todo" ? "bg-coral/10 text-coral-deep" : tone === "wait" ? "bg-gold/25 text-gold-foreground" : "bg-secondary text-muted-foreground")}>
            {tone === "done" ? <Check className="h-4 w-4" strokeWidth={2.5} /> : tone === "wait" ? <Clock className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
          </span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{title}</span><span className="block truncate text-sm text-muted-foreground">{summary}</span></span>
        </button>
        {help}
        <button type="button" onClick={toggle} aria-label={open ? `Hide ${title}` : `Show ${title}`} className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-secondary"><ChevronDown className={cn("h-5 w-5 transition-transform", open && "rotate-180")} /></button>
      </div>
      {open && <div className="space-y-3 pb-4 pl-12">{children}</div>}
    </section>
  );
}

export function InternshipCard({ i, rule, locked, approved, who }: { i: CreditInternship; rule: CreditRule | undefined; locked: boolean; approved: boolean; who: Who }) {
  const { focus, openLog } = useFocus();
  const [open, setOpen] = useState(i.forCredit);
  const [secs, setSecs] = useState<Partial<Record<Section, boolean>>>({});
  const [flash, setFlash] = useState<Section | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [learned, setLearned] = useState(i.learned ?? "");
  const files = useRef<Record<string, HTMLInputElement | null>>({});
  const { story } = useStore();
  const opps = useAllOpportunities();
  const fromOpp = i.fromOppId ? opps.find((o) => o.id === i.fromOppId) : undefined;
  const hours = internHours(i);
  const ModeIcon = MODE_ICON[i.mode];
  const docs: DocKind[] = i.forCredit && rule ? rule.docs : ["offer"];
  const haveDocs = docs.filter((d) => i.docs[d]).length;
  const showNoc = !!rule && needsNoc(i, rule);
  const inStory = !!story && storyHas(story.experience, i);
  const mentorState = mentorCovers(i) ? "ok" : i.mentorAsk && (!i.mentorOk || i.mentorOk.at < i.mentorAsk.at) ? "asked" : i.mentorOk ? "stale" : "none";
  const isOpen = (s: Section) => !!secs[s];
  const toggle = (s: Section) => setSecs((x) => ({ ...x, [s]: !x[s] }));

  // The next-step card asks to open a section: open the card and the section, scroll to it and flash it.
  useEffect(() => {
    if (!focus || focus.id !== i.id) return;
    setOpen(true); setSecs((x) => ({ ...x, [focus.sec]: true })); setFlash(focus.sec);
    const t1 = setTimeout(() => document.getElementById(`sec-${i.id}-${focus.sec}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    const t2 = setTimeout(() => setFlash(null), 1600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [focus, i.id]);

  // Demo: the mentor answers a few seconds after being asked.
  useEffect(() => {
    if (!i.mentorAsk || (i.mentorOk && i.mentorOk.at >= i.mentorAsk.at) || Date.now() - +new Date(i.mentorAsk.at) > 10 * 60000) return;
    const t = setTimeout(() => { actions.mentorConfirms(i.id); toast.success(`${i.mentor} confirmed ${internHours(getState().credits!.internships.find((x) => x.id === i.id)!)} hours (demo)`); }, 4000);
    return () => clearTimeout(t);
  }, [i.mentorAsk, i.mentorOk, i.id, i.mentor]);

  const toStory = () => {
    const st = getState().story;
    if (!st) return;
    actions.setStory({ ...st, experience: [...st.experience, { id: uid(), role: i.role, org: i.org, start: storyMonth(i.start), end: storyMonth(i.end), summary: learned.trim() }] });
    toast.success("Added to My Story");
  };
  const upload = (d: DocKind, f: File | undefined) => { if (f) { actions.setCreditDoc(i.id, d, f.name); toast.success(`${DOC_LABEL[d]} added`); } };
  const target = rule && i.forCredit ? rule.hours : 0;

  return (
    <article className={cn("rounded-2xl border bg-card shadow-soft", !i.forCredit && "bg-card/70")}>
      <button onClick={() => setOpen(!open)} className="flex w-full items-start gap-3 p-4 text-left sm:p-5" aria-expanded={open}>
        <OrgAvatar name={i.org} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold leading-snug">{i.role}, {i.org}</p>
          <p className="text-sm text-muted-foreground">{fmtDay(i.start)} to {fmtDay(i.end)}</p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-medium">
            <span className="flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5"><ModeIcon className="h-3.5 w-3.5" />{i.mode}</span>
            <span className={cn("rounded-full px-2 py-0.5", i.forCredit ? "bg-accent text-teal-deep" : "bg-secondary text-muted-foreground")}>{i.forCredit ? "Counts for credit" : "On your record only"}</span>
            {fromOpp && <span className="rounded-full bg-navy/10 px-2 py-0.5 text-navy">Found on NxtIntern</span>}
            {i.noc && <span className={cn("rounded-full px-2 py-0.5", i.noc.state === "issued" ? "bg-accent text-teal-deep" : i.noc.state === "declined" ? "bg-coral/15 text-coral-deep" : "bg-gold/25")}>NOC {i.noc.state}</span>}
          </div>
        </div>
        <ChevronDown className={cn("mt-1 h-5 w-5 shrink-0 text-muted-foreground transition", open && "rotate-180")} />
      </button>

      {open && (
        <div className="divide-y border-t px-4 sm:px-5">
          {locked && <p className="flex items-center gap-2 py-3 text-sm text-muted-foreground"><Lock className="h-4 w-4" />{approved ? "Approved by your college, so it can't be changed now." : "Locked while your college reviews it."}</p>}

          {i.forCredit && (
            <Row id={`sec-${i.id}-hours`} icon={Hourglass} title="Weekly hours" tone={target && hours >= target ? "done" : "todo"} open={isOpen("hours")} toggle={() => toggle("hours")} flash={flash === "hours"}
              help={<InfoTip label="weekly hours">{HELP.hours}</InfoTip>}
              summary={<>{hours}{target ? ` of ${target}` : ""} hours · {new Set(i.entries.map((e) => e.date)).size} weeks logged</>}>
              <WeekStrip i={i} pick={locked ? undefined : (w) => openLog(i.id, w)} />
              <WeekLegend />
              {!locked && <Button size="sm" className="rounded-full bg-teal-deep" onClick={() => openLog(i.id)}><Plus className="h-4 w-4" />Log a week</Button>}
              {i.entries.length > 0 && <button onClick={() => setShowLog(!showLog)} className="flex items-center gap-1 text-sm font-semibold text-teal-deep" aria-expanded={showLog}>{showLog ? "Hide" : "See"} all {i.entries.length} entries<ChevronDown className={cn("h-4 w-4 transition", showLog && "rotate-180")} /></button>}
              {showLog && (
                <ul className="divide-y rounded-xl border">
                  {[...i.entries].sort((a, b) => b.date.localeCompare(a.date)).map((e) => (
                    <li key={e.id} className="flex items-start gap-3 px-3 py-2 text-sm">
                      <span className="w-16 shrink-0 text-muted-foreground">{shortDay(e.date)}</span>
                      <span className="w-10 shrink-0 font-semibold tabular">{e.hours} h</span>
                      <span className="min-w-0 flex-1">{e.note}</span>
                      {!locked && <button aria-label={`Remove the entry for ${shortDay(e.date)}`} onClick={() => actions.removeCreditEntry(i.id, e.id)} className="text-muted-foreground hover:text-coral-deep"><Trash2 className="h-4 w-4" /></button>}
                    </li>
                  ))}
                </ul>
              )}
            </Row>
          )}

          <Row id={`sec-${i.id}-docs`} icon={FileText} title="Documents" tone={haveDocs === docs.length ? "done" : i.forCredit ? "todo" : "none"} open={isOpen("docs")} toggle={() => toggle("docs")} flash={flash === "docs"}
            summary={haveDocs === docs.length ? `All ${docs.length} uploaded` : `${haveDocs} of ${docs.length} uploaded · ${docs.filter((d) => !i.docs[d]).map((d) => DOC_LABEL[d].toLowerCase()).join(", ")} to go`}>
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {docs.map((d) => {
                const have = i.docs[d];
                return (
                  <li key={d} className={cn("flex flex-col gap-2 rounded-xl border p-3", have ? "border-teal-deep/30 bg-accent/50" : "border-dashed")}>
                    <span className="flex items-center gap-1 text-sm font-semibold">{DOC_LABEL[d]}{have && <Check className="h-4 w-4 text-teal-deep" />}</span>
                    {have ? <span className="flex min-w-0 items-center gap-1.5 text-sm"><FileText className="h-4 w-4 shrink-0 text-teal-deep" /><span className="truncate">{have.name}</span></span>
                      : <span className="text-xs leading-relaxed text-muted-foreground">{DOC_HELP[d]}</span>}
                    {!locked && (
                      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
                        <input ref={(el) => { files.current[d] = el; }} type="file" accept=".pdf,.doc,.docx,image/*" className="hidden" onChange={(e) => { upload(d, e.target.files?.[0]); e.target.value = ""; }} />
                        <input ref={(el) => { files.current[`${d}-cam`] = el; }} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { upload(d, e.target.files?.[0]); e.target.value = ""; }} />
                        <button onClick={() => files.current[d]?.click()} className="flex items-center gap-1 text-sm font-semibold text-teal-deep"><Upload className="h-4 w-4" />{have ? "Replace" : "Upload"}</button>
                        {!have && <button onClick={() => files.current[`${d}-cam`]?.click()} className="flex items-center gap-1 text-sm font-semibold text-teal-deep md:hidden"><Camera className="h-4 w-4" />Take a photo</button>}
                        {d === "certificate" && !have && (
                          <Popover><PopoverTrigger className="text-sm font-semibold text-muted-foreground underline-offset-4 hover:underline">See an example</PopoverTrigger><PopoverContent className="w-80"><CertificateSample /></PopoverContent></Popover>
                        )}
                        {d === "report" && <button onClick={() => getReport(who, i)} className="flex items-center gap-1 text-sm font-semibold text-navy"><Download className="h-4 w-4" />Get the template</button>}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Row>

          {i.forCredit && rule?.mentorConfirm && (
            <Row id={`sec-${i.id}-mentor`} icon={UserCheck} title="Mentor confirms your hours" open={isOpen("mentor")} toggle={() => toggle("mentor")} flash={flash === "mentor"}
              tone={mentorState === "ok" ? "done" : mentorState === "asked" ? "wait" : target && hours < target ? "none" : "todo"} help={<InfoTip label="mentor confirmation">{HELP.mentor}</InfoTip>}
              summary={mentorState === "ok" ? `${i.mentor} confirmed ${i.mentorOk!.hours} hours` : mentorState === "asked" ? `Asked ${i.mentor} on ${shortDay(i.mentorAsk!.at)}` : mentorState === "stale" ? `Confirmed ${i.mentorOk!.hours}; ${hours - i.mentorOk!.hours} more to confirm` : target && hours < target ? "Ask once your hours are in" : `Ask ${i.mentor}`}>
              <p className="flex flex-wrap items-center gap-x-2 text-sm"><span className="font-medium">{i.mentor}</span><span className="flex items-center gap-1 text-muted-foreground"><Mail className="h-3.5 w-3.5" />{i.mentorEmail}</span></p>
              <ol className="flex flex-wrap items-center gap-2 text-xs font-medium">
                {[["Asked", !!i.mentorAsk || mentorState === "ok"], ["Confirmed", mentorState === "ok"]].map(([l, on], k) => (
                  <li key={String(l)} className="flex items-center gap-2">{k > 0 && <span className="h-px w-6 bg-border" />}<span className={cn("flex items-center gap-1 rounded-full px-2.5 py-1", on ? "bg-accent text-teal-deep" : "bg-secondary text-muted-foreground")}>{on && <Check className="h-3.5 w-3.5" />}{String(l)}</span></li>
                ))}
              </ol>
              {mentorState === "ok" && <p className="text-sm text-teal-deep">Confirmed {i.mentorOk!.hours} hours on {shortDay(i.mentorOk!.at)}.</p>}
              {mentorState === "stale" && <p className="text-sm text-coral-deep">You've logged {hours - i.mentorOk!.hours} more hours since, so ask again.</p>}
              {target > 0 && hours < target && mentorState !== "ok" && <p className="text-sm text-muted-foreground">Best once all {target} hours are logged, so they confirm everything at once.</p>}
              {!locked && mentorState !== "ok" && hours > 0 && (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant={mentorState === "asked" ? "outline" : "default"} className={cn("rounded-full", mentorState !== "asked" && "bg-teal-deep")} onClick={() => askMentor(i)}><Send className="h-4 w-4" />{mentorState === "asked" ? "Send a reminder" : "Ask by email"}</Button>
                  <Button size="sm" variant="outline" className="rounded-full" asChild><a href={`https://wa.me/?text=${encodeURIComponent(mentorText(i, who))}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />Send on WhatsApp</a></Button>
                  <Button size="sm" variant="ghost" className="rounded-full" onClick={() => { void navigator.clipboard?.writeText(`https://nxtintern.com/confirm/${i.id}`); toast.success("Link copied"); }}><Copy className="h-4 w-4" />Copy link</Button>
                </div>
              )}
            </Row>
          )}

          {showNoc && (
            <Row id={`sec-${i.id}-noc`} icon={ShieldCheck} title="NOC from your college" open={isOpen("noc")} toggle={() => toggle("noc")} flash={flash === "noc"} help={<InfoTip label="a NOC">{HELP.noc}</InfoTip>}
              tone={i.noc?.state === "issued" ? "done" : i.noc?.state === "requested" ? "wait" : "todo"}
              summary={!i.noc ? `Needed before you start on ${shortDay(i.start)}` : i.noc.state === "requested" ? `Requested on ${shortDay(i.noc.at)}` : i.noc.state === "issued" ? `Issued on ${shortDay(i.noc.at)} · Ref ${i.noc.ref}` : `Declined on ${shortDay(i.noc.at)}`}>
              {!i.noc && <p className="text-sm text-muted-foreground">{i.org} is outside the college, so your placement cell needs to say it's fine before you start.</p>}
              {i.noc?.state === "requested" && <p className="text-sm text-muted-foreground">Your placement cell will issue it here. You'll get a WhatsApp message when it's ready.</p>}
              {i.noc?.state === "declined" && <p className="text-sm text-coral-deep">{i.noc.note ?? "Talk to your placement cell before asking again."}</p>}
              <div className="flex flex-wrap gap-2">
                {(!i.noc || i.noc.state === "declined") && <Button size="sm" className="rounded-full bg-teal-deep" onClick={() => { actions.requestNoc(i.id); toast.success("NOC requested from your placement cell"); }}><Send className="h-4 w-4" />Request NOC</Button>}
                {i.noc?.state === "issued" && <Button size="sm" variant="outline" className="rounded-full" onClick={() => printPage(nocHtml(who, i))}><Printer className="h-4 w-4" />Download NOC</Button>}
              </div>
            </Row>
          )}

          <Row id={`sec-${i.id}-learned`} icon={BookOpen} title="What you learned" open={isOpen("learned")} toggle={() => toggle("learned")} flash={flash === "learned"}
            tone={i.learned ? "done" : "none"} summary={i.learned ? i.learned : "Two lines for your summary and My Story"}>
            <Textarea rows={3} value={learned} disabled={locked} onChange={(e) => setLearned(e.target.value)} onBlur={() => learned !== (i.learned ?? "") && actions.updateInternship(i.id, { learned: learned.trim() || undefined })} placeholder="Fine-tuned a translation model and learned to compare experiments carefully" />
            {inStory ? <p className="flex items-center gap-1.5 text-sm text-teal-deep"><Check className="h-4 w-4" />In My Story</p>
              : <Button size="sm" variant="outline" className="rounded-full" onClick={toStory}><Plus className="h-4 w-4" />Add to My Story</Button>}
          </Row>

          {!locked && (
            <div className="flex flex-wrap items-center justify-between gap-3 py-3">
              <label className="flex items-center gap-3 text-sm"><Switch aria-label="Counts for credit" checked={i.forCredit} disabled={!rule} onCheckedChange={(v) => actions.updateInternship(i.id, { forCredit: v })} /><span><span className="block font-semibold">Count it for credit</span><span className="text-xs text-muted-foreground">Turn off for internships you only want on your record.</span></span></label>
              {!i.forCredit && <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => { actions.removeInternship(i.id); toast("Internship removed"); }}><Trash2 className="h-4 w-4" />Remove</Button>}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

export function AddInternship({ open, onOpenChange, canCredit }: { open: boolean; onOpenChange: (v: boolean) => void; canCredit: boolean }) {
  const { appStatus, credits = EMPTY_FILE } = useStore();
  const opps = useAllOpportunities();
  const offers = useMemo(() => opps.filter((o) => appStatus[o.id] === "offer" && !credits.internships.some((i) => i.fromOppId === o.id)), [opps, appStatus, credits]);
  const blank = { org: "", role: "", mode: "Company" as Mode, start: "", end: "", mentor: "", mentorEmail: "", forCredit: canCredit && !credits.internships.some((i) => i.forCredit), fromOppId: undefined as string | undefined };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState("");
  useEffect(() => { if (open) { setF(blank); setErr(""); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => {
    const p = internshipProblem(f);
    if (p) { setErr(p); return; }
    actions.addInternship({ org: f.org.trim(), role: f.role.trim(), mode: f.mode, start: f.start, end: f.end, mentor: f.mentor.trim(), mentorEmail: f.mentorEmail.trim(), forCredit: f.forCredit, ...(f.fromOppId ? { fromOppId: f.fromOppId } : {}) });
    toast.success("Internship added"); onOpenChange(false);
  };
  const upd = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setErr(""); };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle className="font-display text-xl">Add an internship</DialogTitle><DialogDescription>Your mentor's email is only used to confirm your hours.</DialogDescription></DialogHeader>
        {offers.length > 0 && (
          <div className="space-y-1.5"><p className="text-sm font-semibold">From your offers</p>
            <div className="flex flex-wrap gap-2">{offers.map((o) => <button key={o.id} onClick={() => upd({ org: o.company, role: o.title, mode: o.mode === "Remote" ? "Remote" : "Company", fromOppId: o.id })} className={cn("rounded-full border px-3 py-1.5 text-sm", f.fromOppId === o.id ? "border-teal-deep bg-accent text-teal-deep" : "hover:border-navy")}>{o.company}: {o.title}</button>)}</div>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1"><Label htmlFor="ai-org">Organisation</Label><Input id="ai-org" value={f.org} onChange={(e) => upd({ org: e.target.value })} placeholder="SRM University NLP lab" /></div>
          <div className="space-y-1"><Label htmlFor="ai-role">Your role</Label><Input id="ai-role" value={f.role} onChange={(e) => upd({ role: e.target.value })} placeholder="Research intern" /></div>
          <div className="space-y-1 sm:col-span-2"><Label>Where</Label>
            <div className="flex gap-2">{(["On campus", "Company", "Remote"] as Mode[]).map((m) => <button key={m} onClick={() => upd({ mode: m })} className={cn("h-10 flex-1 rounded-full border text-sm", f.mode === m ? "border-teal-deep bg-accent font-semibold text-teal-deep" : "hover:border-navy")}>{m}</button>)}</div>
            {f.mode !== "On campus" && <p className="text-xs text-muted-foreground">Outside the college, so you'll need a NOC from your placement cell. You can ask for it here once it's added.</p>}
          </div>
          <div className="space-y-1"><Label htmlFor="ai-s">Start</Label><Input id="ai-s" type="date" value={f.start} onChange={(e) => upd({ start: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="ai-e">End</Label><Input id="ai-e" type="date" value={f.end} onChange={(e) => upd({ end: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="ai-m">Mentor's name</Label><Input id="ai-m" value={f.mentor} onChange={(e) => upd({ mentor: e.target.value })} placeholder="Dr. Lakshmi Narayanan" /></div>
          <div className="space-y-1"><Label htmlFor="ai-me">Mentor's email</Label><Input id="ai-me" type="email" value={f.mentorEmail} onChange={(e) => upd({ mentorEmail: e.target.value })} placeholder="mentor@company.com" /></div>
        </div>
        <label className="flex items-center justify-between gap-3 rounded-xl border p-3"><span><span className="block text-sm font-semibold">Count it for credit</span><span className="text-xs text-muted-foreground">{canCredit ? "Its hours go towards your college's requirement." : "No credit is due for you right now. It stays on your record."}</span></span><Switch checked={f.forCredit} disabled={!canCredit} onCheckedChange={(v) => upd({ forCredit: v })} /></label>
        {err && <p role="alert" className="text-sm font-medium text-coral-deep">{err}</p>}
        <DialogFooter><Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button><Button className="bg-teal-deep" onClick={save}>Add internship</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
