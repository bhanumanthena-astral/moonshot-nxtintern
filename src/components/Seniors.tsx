import { useState } from "react";
import { BellRing, CalendarClock, MessageCircle, Quote } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { SaveButton } from "@/components/OpportunityCard";
import { isClosed, type Opportunity } from "@/lib/data";
import { closedAgo, istDaysSince, openingLabel } from "@/lib/missed";
import { seniorsFor, type Senior } from "@/lib/seniors";
import { actions, useStore } from "@/lib/store";

const shortDay = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const initialsOf = (name: string) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

/** Seniors from the student's own college who got in, and the questions the student has asked them. */
export function SeniorsSection({ o }: { o: Opportunity }) {
  const { student, seniorAsks = [] } = useStore();
  const [asking, setAsking] = useState<Senior | null>(null);
  if (!student) return null;
  const list = seniorsFor(o, student.college);
  if (!list.length) return null;
  return (
    <section id="seniors" className="scroll-mt-32 space-y-3">
      <div>
        <h2 className="font-display text-xl font-bold">Seniors who got in</h2>
        <p className="text-sm text-muted-foreground">From {student.college}. They chose to be listed and can answer a question.</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((s) => {
          const asks = seniorAsks.filter((a) => a.seniorId === s.id && a.oppId === o.id);
          return (
            <li key={s.id} className="flex flex-col gap-2.5 rounded-xl border p-4">
              <div className="flex items-start gap-3">
                <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy font-display text-sm font-bold text-primary-foreground">{initialsOf(s.name)}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-sm text-muted-foreground">{s.branch}, {s.batch} batch · {s.role}, {s.when}</p>
                  <span className="mt-1.5 inline-block rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-teal-deep">{s.outcome}</span>
                </div>
              </div>
              {s.tip && <p className="flex gap-1.5 text-sm"><Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-deep" />{s.tip}</p>}
              {asks.map((a) => (
                <div key={a.id} className="space-y-1.5 rounded-lg bg-secondary/70 p-2.5 text-sm">
                  <p><span className="font-semibold">You:</span> {a.text} <span className="text-xs text-muted-foreground">· {shortDay(a.at)}</span></p>
                  {a.reply ? <p><span className="font-semibold">{s.name.split(" ")[0]}:</span> {a.reply} <span className="text-xs text-muted-foreground">· {shortDay(a.replyAt!)}</span></p> : <p className="text-xs text-muted-foreground">Sent. You'll see the reply here.</p>}
                </div>
              ))}
              <Button size="sm" variant="outline" className="mt-auto self-start rounded-full" onClick={() => setAsking(s)}><MessageCircle className="h-4 w-4" />Ask {s.name.split(" ")[0]} a question</Button>
            </li>
          );
        })}
      </ul>
      <AskDialog senior={asking} o={o} onClose={() => setAsking(null)} />
    </section>
  );
}

function AskDialog({ senior, o, onClose }: { senior: Senior | null; o: Opportunity; onClose: () => void }) {
  const [text, setText] = useState("");
  const first = senior?.name.split(" ")[0] ?? "";
  const send = () => {
    if (!senior || text.trim().length < 10) { toast.error("Write a full question, at least 10 characters."); return; }
    actions.askSenior(senior.id, o.id, text.trim());
    toast.success(`Sent to ${first} (demo)`);
    setText(""); onClose();
  };
  return (
    <Dialog open={!!senior} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ask {first} about {o.company}</DialogTitle>
          <DialogDescription>{first} sees your name and branch, not your email or phone number. Keep it to one clear question.</DialogDescription>
        </DialogHeader>
        <Textarea rows={4} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder={`e.g. What did the ${o.company} interview focus on?`} />
        <p className="text-right text-xs text-muted-foreground tabular">{text.length}/300</p>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={send}>Send question</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** WhatsApp reminder for this listing: on for saved listings unless the student turns it off. */
export function RemindRow({ o }: { o: Opportunity }) {
  const { saved, digest, remindOff = [], appStatus } = useStore();
  if (!o.deadline || isClosed(o) || (appStatus[o.id] && appStatus[o.id] !== "not-yet")) return null;
  const isSaved = saved.includes(o.id);
  return (
    <div className="flex items-center gap-3 rounded-xl border px-4 py-3">
      <BellRing className="h-5 w-5 shrink-0 text-teal-deep" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">WhatsApp reminder</p>
        <p className="text-muted-foreground">
          {!digest.whatsapp ? <>WhatsApp alerts are off. <Link to="/account" hash="alerts" className="font-semibold text-teal-deep">Turn them on</Link></>
            : isSaved ? "24 hours before it closes, with how many answers are ready." : "Save it to get a reminder 24 hours before it closes."}
        </p>
      </div>
      {digest.whatsapp && (isSaved
        ? <Switch aria-label="WhatsApp reminder for this listing" checked={!remindOff.includes(o.id)} onCheckedChange={() => { actions.toggleRemind(o.id); toast(remindOff.includes(o.id) ? "Reminder on" : "Reminder off for this one"); }} />
        : <SaveButton o={o} className="m-0" />)}
    </div>
  );
}

/** On a closed listing that repeats: when it usually opens, and a way to be told. */
export function ReopenBanner({ o }: { o: Opportunity }) {
  const { followed } = useStore();
  if (!o.recurring || !o.deadline || !isClosed(o)) return null;
  const on = followed.includes(o.company);
  const days = istDaysSince(o.deadline);
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-teal-deep/30 bg-accent p-4 sm:flex-row sm:items-center">
      <CalendarClock className="h-6 w-6 shrink-0 text-teal-deep" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-teal-deep">{closedAgo(days)}. It usually opens again around {openingLabel(o.recurring.month)}.</p>
        <p className="text-sm text-foreground/80">{o.recurring.note ? `${o.recurring.note} ` : ""}Use the time to check the rules and skills below.</p>
      </div>
      <Button variant={on ? "secondary" : "default"} className="shrink-0 rounded-full" onClick={() => { actions.toggleFollow(o.company); toast(on ? `Stopped following ${o.company}` : `We'll tell you when ${o.company} opens it again`); }}>{on ? "Following" : "Remind me when it opens"}</Button>
    </div>
  );
}
