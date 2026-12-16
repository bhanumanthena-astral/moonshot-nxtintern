import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAllOpportunities } from "@/lib/live-opps";
import { BookOpen, ChevronRight, LogOut, Mail, MessageCircle, RotateCcw, Send } from "lucide-react";
import { RequireStudent } from "@/components/RequireStudent";
import { Switch } from "@/components/ui/switch";
import { EMPTY_FILTERS, matches } from "@/lib/data";
import { applicationKit } from "@/lib/kit";
import { agentProfile, demoStory } from "@/lib/story";
import { DEFAULT_REMINDERS, reminderPreview, type ReminderPrefs } from "@/lib/reminders";
import { creditHours, creditStatus, daysLeft, forCredit, isoDay, ruleFor } from "@/lib/credits";
import { creditRulesStore } from "@/lib/demo-stores";
import { actions, useStore } from "@/lib/store";
import { pageHead } from "@/lib/head";
import { useState } from "react";
import { GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { joinCollege, previewCode } from "@/lib/college-join";

export const Route = createFileRoute("/account")({
  head: () => pageHead("Profile and settings", "Your NextIntern account, WhatsApp and email alerts."),
  component: () => <RequireStudent><Account /></RequireStudent>,
});

function Account() {
  const { student, digest, saved, appStatus, reminders: savedPrefs, remindOff = [], story, credits } = useStore();
  const reminders = { ...DEFAULT_REMINDERS, ...savedPrefs };
  const rules = creditRulesStore.use();
  const rule = ruleFor(rules, student!.branch, student!.year);
  const active = credits && rule ? forCredit(credits).find((i) => i.end >= isoDay(Date.now())) : undefined;
  const log = credits && rule && active && creditStatus(credits, rule) === "logging" ? { org: active.org, hours: creditHours(credits, rule), target: rule.hours, daysLeft: daysLeft(rule.deadline) } : undefined;
  const navigate = useNavigate();
  const all = useAllOpportunities();
  const mine = all.filter((o) => matches(o, { ...EMPTY_FILTERS, year: student!.year, branch: student!.branch }));
  const profile = agentProfile(student!, story ?? demoStory(student!));
  const msgs = reminderPreview({ opps: mine, saved, appStatus, prefs: reminders, remindOff, log, kitReady: (o) => (o.details?.formQuestions?.length ? applicationKit(o, profile) : undefined) });
  const KINDS: { k: keyof ReminderPrefs; t: string; d: string }[] = [
    { k: "deadline", t: "24 hours before a saved listing closes", d: "With how many Application kit answers are ready." },
    { k: "weekly", t: "Sunday summary", d: "What closes in the week ahead, in one message." },
    { k: "log", t: "Friday nudge to log your internship hours", d: "Only while you still have hours to log for your credit." },
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-6 sm:px-8 sm:py-8">
      <div className="flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-navy font-display text-xl font-bold text-primary-foreground">{student!.name.charAt(0).toUpperCase()}</span>
        <div className="min-w-0"><h1 className="font-display text-2xl font-bold sm:text-[32px]">Profile and settings</h1><p className="truncate text-muted-foreground">{student!.email}</p></div>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold">Account</h2>
        <div className="divide-y rounded-2xl border bg-card shadow-soft">
          <div className="flex items-center gap-3 p-4"><Mail className="h-5 w-5 text-teal-deep" /><div className="min-w-0 flex-1"><p className="font-medium">Sign-in email</p><p className="truncate text-sm text-muted-foreground">{student!.email}</p></div></div>
          <CollegeCode />
          <Link to="/profile" hash="personal" className="flex items-center gap-3 p-4 hover:bg-secondary/60"><BookOpen className="h-5 w-5 text-teal-deep" /><div className="flex-1"><p className="font-medium">Edit personal details in My Story</p><p className="text-sm text-muted-foreground">Name, mobile, college, branch and more</p></div><ChevronRight className="h-5 w-5 text-muted-foreground" /></Link>
        </div>
      </section>

      <section id="alerts" className="scroll-mt-20 space-y-4">
        <h2 className="font-display text-xl font-bold">Alerts</h2>
        <div className="divide-y rounded-2xl border bg-card shadow-soft">
          <Row icon={<MessageCircle className="h-5 w-5" />} title="WhatsApp" desc={student!.mobile ? "At most one message a day, only when something closes or is new for you." : "Add your mobile number in My Story to turn this on."}>
            <Switch aria-label="WhatsApp alerts" checked={digest.whatsapp} disabled={!student!.mobile} onCheckedChange={(c) => actions.setDigest({ whatsapp: c })} />
          </Row>
          {digest.whatsapp && KINDS.map((x) => (
            <label key={x.k} className="flex cursor-pointer items-center gap-3 py-3 pl-12 pr-4">
              <div className="min-w-0 flex-1"><p className="text-sm font-medium">{x.t}</p><p className="text-xs text-muted-foreground">{x.d}</p></div>
              <Switch aria-label={x.t} checked={reminders[x.k]} onCheckedChange={(c) => actions.setReminders({ [x.k]: c })} />
            </label>
          ))}
          <Row icon={<Mail className="h-5 w-5" />} title="Email" desc="A summary every Sunday morning.">
            <Switch aria-label="Email alerts" checked={digest.email} onCheckedChange={(c) => actions.setDigest({ email: c, frequency: "weekly" })} />
          </Row>
        </div>
        {digest.whatsapp && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">What your WhatsApp messages will look like, from your own saves</p>
              <Button variant="outline" size="sm" className="rounded-full" onClick={() => toast.success(`Test message sent to ${student!.mobile} (demo)`)}><Send className="h-4 w-4" />Send me a test</Button>
            </div>
            <div className="mx-auto max-w-sm rounded-[2rem] border-4 border-navy/80 bg-[#efe7dd] p-3 shadow-lift">
              <div className="mb-3 flex items-center gap-2 rounded-2xl bg-teal-deep px-3 py-2 text-primary-foreground"><span className="grid h-8 w-8 place-items-center rounded-full bg-card font-display text-xs font-bold text-teal-deep">NI</span><span className="text-sm font-semibold">NxtIntern</span></div>
              {msgs.length === 0 ? <p className="p-4 text-center text-sm text-muted-foreground">Turn on a reminder type to see a preview.</p> : (
                <ul className="space-y-2.5">
                  {msgs.map((m) => (
                    <li key={m.kind}>
                      <p className="mb-1 text-center text-[11px] font-medium text-foreground/60">{m.when}</p>
                      <div className="rounded-2xl rounded-tl-sm bg-card p-3 text-[13px] leading-relaxed shadow-soft">
                        {m.text.map((t, i) => <p key={i} className={i === 0 ? "font-semibold" : ""}>{t}</p>)}
                        {m.link && <p className="mt-1 text-teal-deep underline">{m.link}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-3">
      <button onClick={() => { actions.resetDemo(); toast.success("Demo reset: Riya Sharma, SRM University, with a full My Apps board"); navigate({ to: "/applications" }); }} className="inline-flex h-11 items-center gap-2 rounded-full border bg-card px-5 text-sm font-semibold text-muted-foreground hover:text-foreground"><RotateCcw className="h-4 w-4" />Reset demo data</button>
      <button onClick={() => { actions.logout(); navigate({ to: "/" }); }} className="inline-flex h-11 items-center gap-2 rounded-full border bg-card px-5 text-sm font-semibold text-muted-foreground hover:text-foreground"><LogOut className="h-4 w-4" />Log out</button>
      </div>
    </div>
  );
}

function Row({ icon, title, desc, children }: { icon: React.ReactNode; title: string; desc: string; children: React.ReactNode }) {
  return <div className="flex items-center gap-3 p-4"><span className="text-teal-deep">{icon}</span><div className="flex-1"><div className="font-medium">{title}</div><div className="text-sm text-muted-foreground">{desc}</div></div>{children}</div>;
}

function CollegeCode() {
  const { student } = useStore();
  const [code, setCode] = useState("");
  const check = code.trim().length >= 4 ? previewCode(code) : null;
  const apply = () => { if (!check?.ok) return; const c = joinCollege(student!.email, code); actions.updateProfile({ college: c }); toast.success(`You're now tagged to ${c}`); setCode(""); };
  return (
    <div className="flex flex-wrap items-center gap-3 p-4">
      <GraduationCap className="h-5 w-5 text-teal-deep" />
      <div className="min-w-0 flex-1"><p className="font-medium">College</p><p className="truncate text-sm text-muted-foreground">{student!.college}</p></div>
      <div className="flex w-full gap-2 sm:w-auto">
        <Input aria-label="College code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Have a code?" className="h-10 font-mono sm:w-40" />
        <Button className="h-10" disabled={!check?.ok} onClick={apply}>Apply</Button>
      </div>
      {check && !check.ok && <p className="w-full text-sm text-coral-deep">{check.reason}</p>}
      {check?.ok && <p className="w-full text-sm text-teal-deep">Tags you to {check.college.name}</p>}
    </div>
  );
}
