import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Award, BookOpen, Briefcase, ChevronDown, FileText, FolderGit2, GraduationCap, Heart, Info, Link2, Pencil, Plus, Target, Trash2, Upload, User, Wrench, X } from "lucide-react";
import { RequireStudent } from "@/components/RequireStudent";
import { ProfileFields } from "@/components/ProfileFields";
import { InterestPicker, matchCount } from "@/components/InterestPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { actions, useStore, type Student } from "@/lib/store";
import { canonicalSkill, suggestSkill } from "@/lib/skills";
import { DEGREE_TYPES, DOC_KINDS, demoStory, missingItems, storyCompleteness, uid, type Achievement, type DocKind, type Education, type Experience, type Project, type SectionKey, type StudentStory } from "@/lib/story";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/profile")({
  head: () => pageHead("My story", "Your personal details, education, projects, skills and documents in one place, ready for faster applications."),
  component: () => <RequireStudent><MyStory /></RequireStudent>,
});

const SECTIONS: { k: SectionKey; label: string; icon: typeof User }[] = [
  { k: "personal", label: "Personal", icon: User },
  { k: "interests", label: "Interests", icon: Heart },
  { k: "summary", label: "Summary", icon: BookOpen },
  { k: "education", label: "Education", icon: GraduationCap },
  { k: "experience", label: "Experience", icon: Briefcase },
  { k: "projects", label: "Projects", icon: FolderGit2 },
  { k: "skills", label: "Skills", icon: Wrench },
  { k: "achievements", label: "Achievements", icon: Award },
  { k: "links", label: "Links", icon: Link2 },
  { k: "documents", label: "Documents", icon: FileText },
];

function MyStory() {
  const { student, story: saved } = useStore();
  const s = student!;
  const story = saved ?? demoStory(s);
  useEffect(() => { if (!saved) actions.setStory(story); }, [saved]); // eslint-disable-line react-hooks/exhaustive-deps
  const put = (p: Partial<StudentStory>) => actions.setStory({ ...story, ...p });
  const pct = storyCompleteness(story, s);
  const missing = missingItems(story, s);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px)").matches;
    const h = window.location.hash.slice(1);
    setOpen(Object.fromEntries(SECTIONS.map((x) => [x.k, wide || x.k === "personal" || x.k === h])));
    if (h) setTimeout(() => document.getElementById(h)?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }, []);
  const jump = (k: SectionKey) => { setOpen((o) => ({ ...o, [k]: true })); setTimeout(() => document.getElementById(k)?.scrollIntoView({ behavior: "smooth", block: "start" }), 30); };

  const summaryOf: Record<SectionKey, string> = {
    personal: [s.name, s.mobile ? "mobile added" : "no mobile"].join(" · "),
    interests: (s.interests ?? []).length ? `${(s.interests ?? []).length} picked` : "None yet",
    summary: story.summary ? `${story.summary.length} characters` : "Not written",
    education: plural(story.education.length, "entry", "entries"),
    experience: plural(story.experience.length, "role"),
    projects: plural(story.projects.length, "project"),
    skills: plural(story.skills.length, "skill"),
    achievements: plural(story.achievements.length, "award"),
    links: plural([story.links.linkedin, story.links.github, story.links.website].filter(Boolean).length, "link"),
    documents: plural(story.documents.length, "file"),
  };

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-6 sm:px-8 sm:py-8">
      <header className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
        <div className="flex items-start gap-4">
          <Meter pct={pct} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold uppercase tracking-wide text-teal-deep">My story</p>
            <h1 className="font-display text-2xl font-bold sm:text-[32px]">{s.name}</h1>
            <p className="text-[15px] text-muted-foreground">One place for your details, resume, documents and achievements.</p>
          </div>
        </div>
        {missing.length > 0 ? (
          <div className="mt-4">
            <p className="mb-2 text-sm font-semibold">Ready for auto-fill: {pct}%. Still missing</p>
            <div className="-mx-1 flex flex-wrap gap-2">
              {missing.slice(0, 4).map((m) => (
                <button key={m.text} onClick={() => jump(m.section)} className="inline-flex h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-sm font-medium hover:border-teal-deep"><Plus className="h-3.5 w-3.5 text-teal-deep" />{m.text}</button>
              ))}
              {missing.length > 4 && <span className="inline-flex h-9 items-center px-2 text-sm text-muted-foreground">+{missing.length - 4} more</span>}
            </div>
          </div>
        ) : <p className="mt-4 text-sm font-semibold text-teal-deep">Everything is in place. Applications will be quick.</p>}
      </header>

      <nav aria-label="Sections" className="sticky top-16 z-30 -mx-4 mt-4 flex gap-2 overflow-x-auto border-b bg-canvas/90 px-4 py-2 backdrop-blur [scrollbar-width:none] lg:hidden">
        {SECTIONS.map((x) => <button key={x.k} onClick={() => jump(x.k)} className="h-9 shrink-0 rounded-full border bg-card px-3 text-sm font-medium">{x.label}</button>)}
      </nav>

      <div className="mt-6 lg:grid lg:grid-cols-[200px_1fr] lg:gap-8">
        <aside className="hidden lg:block">
          <nav className="sticky top-24 space-y-0.5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Jump to</p>
            {SECTIONS.map((x) => <button key={x.k} onClick={() => jump(x.k)} className="flex h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-[15px] hover:bg-secondary"><x.icon className="h-4 w-4 text-teal-deep" />{x.label}</button>)}
          </nav>
        </aside>

        <div className="min-w-0 space-y-4">
          {SECTIONS.map((x) => (
            <Card key={x.k} id={x.k} icon={x.icon} title={x.label} summary={summaryOf[x.k]} open={!!open[x.k]} onToggle={() => setOpen((o) => ({ ...o, [x.k]: !o[x.k] }))}>
              {x.k === "personal" && <PersonalForm s={s} story={story} put={put} />}
              {x.k === "interests" && <Interests s={s} />}
              {x.k === "summary" && <><SummaryField value={story.summary} onSave={(v) => put({ summary: v })} /><MotivationField value={story.motivation ?? ""} onSave={(v) => put({ motivation: v })} /></>}
              {x.k === "education" && <EntryList<Education> items={story.education} onChange={(education) => put({ education })} noun="education"
                blank={() => ({ id: uid(), level: "Degree", institution: s.college, course: "", score: "", startYear: "", endYear: "" })}
                line={(e) => [e.level === "Degree" ? e.course || "Degree" : e.level, e.institution].filter(Boolean).join(" · ")} sub={(e) => [e.score, [e.startYear, e.endYear].filter(Boolean).join(" to ")].filter(Boolean).join(" · ")}
                fields={[["level", "Level", ["Degree", "Class 12", "Class 10", "Diploma"]], ["institution", "School or college"], ["course", "Course or stream"], ["degreeType", "Degree type (degree only)", ["", ...DEGREE_TYPES]], ["score", "CGPA or percentage"], ["backlogs", "Active backlogs (degree only, e.g. 0)"], ["startYear", "Start year"], ["endYear", "End year (graduation year for your degree)"]]} />}
              {x.k === "experience" && <EntryList<Experience> items={story.experience} onChange={(experience) => put({ experience })} noun="role"
                blank={() => ({ id: uid(), role: "", org: "", start: "", end: "", summary: "" })}
                line={(e) => `${e.role} · ${e.org}`} sub={(e) => [[e.start, e.end].filter(Boolean).join(" to "), e.summary].filter(Boolean).join(" · ")}
                fields={[["role", "Role"], ["org", "Organisation"], ["start", "From (e.g. Jun 2025)"], ["end", "To"], ["summary", "What you did", "long"]]} />}
              {x.k === "projects" && <EntryList<Project> items={story.projects} onChange={(projects) => put({ projects })} noun="project"
                blank={() => ({ id: uid(), title: "", link: "", summary: "" })}
                line={(e) => e.title} sub={(e) => e.summary}
                fields={[["title", "Project name"], ["link", "Link (GitHub, demo)"], ["summary", "What it does and your part", "long"]]} />}
              {x.k === "skills" && <Skills value={story.skills} onChange={(skills) => put({ skills })} />}
              {x.k === "achievements" && <EntryList<Achievement> items={story.achievements} onChange={(achievements) => put({ achievements })} noun="award or certificate"
                blank={() => ({ id: uid(), title: "", issuer: "", year: "" })}
                line={(e) => e.title} sub={(e) => [e.issuer, e.year].filter(Boolean).join(" · ")}
                fields={[["title", "Title"], ["issuer", "Given by"], ["year", "Year"]]} />}
              {x.k === "links" && <Links story={story} put={put} />}
              {x.k === "documents" && <Documents story={story} put={put} />}
            </Card>
          ))}
          <p className="flex items-start gap-2 rounded-2xl bg-accent/60 p-4 text-sm text-accent-foreground"><Info className="mt-0.5 h-4 w-4 shrink-0" />Your future NextIntern assistant will use these details to fill applications for you, only when you ask.</p>
        </div>
      </div>
    </div>
  );
}

const plural = (n: number, one: string, many = `${one}s`) => (n ? `${n} ${n === 1 ? one : many}` : "None yet");

function Meter({ pct }: { pct: number }) {
  const r = 26, c = 2 * Math.PI * r;
  return (
    <div className="relative grid h-16 w-16 shrink-0 place-items-center sm:h-20 sm:w-20">
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90"><circle cx="32" cy="32" r={r} fill="none" stroke="var(--color-secondary)" strokeWidth="6" /><circle cx="32" cy="32" r={r} fill="none" stroke="var(--color-teal-deep)" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} className="transition-all duration-700" /></svg>
      <span className="font-display text-lg font-bold tabular">{pct}%</span>
    </div>
  );
}

function Card({ id, icon: Icon, title, summary, open, onToggle, children }: { id: string; icon: typeof User; title: string; summary: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-32 overflow-hidden rounded-2xl border bg-card shadow-soft lg:scroll-mt-24">
      <button onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 p-4 text-left sm:p-5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent text-teal-deep"><Icon className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1"><span className="block font-display text-lg font-bold">{title}</span><span className="block truncate text-sm text-muted-foreground">{summary}</span></span>
        <ChevronDown className={cn("h-5 w-5 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="border-t px-4 pb-5 pt-4 sm:px-5">{children}</div>}
    </section>
  );
}

function PersonalForm({ s, story, put }: { s: Student; story: StudentStory; put: (p: Partial<StudentStory>) => void }) {
  const [v, setV] = useState<Student>(s);
  const [p, setP] = useState(story.personal);
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); actions.updateProfile(v); put({ personal: p }); toast.success("Personal details saved"); }}>
      <ProfileFields v={v} set={setV} />
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Date of birth"><Input type="date" value={p.dob} onChange={(e) => setP({ ...p, dob: e.target.value })} className="h-11" /></F>
        <F label="Gender"><select value={p.gender} onChange={(e) => setP({ ...p, gender: e.target.value })} className="h-11 w-full rounded-md border bg-card px-3 text-[15px]"><option value="">Prefer not to say</option><option>Female</option><option>Male</option><option>Non-binary</option></select></F>
        <F label="City"><Input value={p.city} onChange={(e) => setP({ ...p, city: e.target.value })} className="h-11" /></F>
        <F label="College roll number"><Input value={p.rollNo} onChange={(e) => setP({ ...p, rollNo: e.target.value })} className="h-11" /></F>
      </div>
      <Button type="submit" className="h-11 w-full rounded-full bg-teal-deep sm:w-auto sm:px-6">Save personal details</Button>
    </form>
  );
}

function Interests({ s }: { s: Student }) {
  const value = s.interests ?? [];
  const n = matchCount(s.year, s.branch, value);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">These decide what appears in Picked for you.</p>
      <InterestPicker value={value} onChange={(i) => actions.updateProfile({ interests: i })} />
      <p className="flex items-center gap-2 text-sm font-medium text-teal-deep"><Target className="h-4 w-4" />{value.length ? `${n} open opportunities match your interests` : `Add interests to unlock picks from ${n} open opportunities`}</p>
    </div>
  );
}

function MotivationField({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value);
  return (
    <div className="mt-4 space-y-1.5">
      <span className="text-sm font-medium">Why you want this kind of role <span className="font-normal text-muted-foreground">· optional, used in application kit drafts</span></span>
      <Textarea value={v} maxLength={400} rows={3} onChange={(e) => setV(e.target.value)} onBlur={() => v !== value && (onSave(v), toast.success("Saved"))} placeholder="One or two lines on the work you want to do and why." className="text-[15px]" aria-label="Why you want this kind of role" />
    </div>
  );
}

function SummaryField({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value);
  return (
    <div className="space-y-2">
      <Textarea value={v} maxLength={300} rows={4} onChange={(e) => setV(e.target.value)} onBlur={() => v !== value && (onSave(v), toast.success("Summary saved"))} placeholder="Two or three lines about you, what you build and what you are looking for." className="text-[15px]" />
      <p className="text-right text-xs text-muted-foreground tabular">{v.length}/300</p>
    </div>
  );
}

function Skills({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [t, setT] = useState("");
  const add = (name = t) => { const x = canonicalSkill(name) ?? name.trim(); if (x && !value.includes(x)) onChange([...value, x]); setT(""); };
  const hint = t.trim() ? suggestSkill(t) : undefined;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {value.map((k) => <span key={k} className="inline-flex h-9 items-center gap-1 rounded-full bg-accent pl-3 pr-1 text-sm font-medium text-accent-foreground">{k}<button aria-label={`Remove ${k}`} onClick={() => onChange(value.filter((x) => x !== k))} className="grid h-7 w-7 place-items-center rounded-full hover:bg-card"><X className="h-3.5 w-3.5" /></button></span>)}
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <Input value={t} onChange={(e) => setT(e.target.value)} placeholder="Add a skill, e.g. Java" className="h-11" />
        <Button type="submit" variant="outline" className="h-11 rounded-full">Add</Button>
      </form>
      {hint && <p className="text-sm text-muted-foreground">Did you mean <button type="button" onClick={() => add(hint)} className="font-semibold text-teal-deep hover:underline">{hint}</button>? Using the shared name helps us match you to listings.</p>}
    </div>
  );
}

function Links({ story, put }: { story: StudentStory; put: (p: Partial<StudentStory>) => void }) {
  const [l, setL] = useState(story.links);
  const save = () => { if (JSON.stringify(l) !== JSON.stringify(story.links)) { put({ links: l }); toast.success("Links saved"); } };
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {([["linkedin", "LinkedIn"], ["github", "GitHub"], ["website", "Portfolio or website"]] as const).map(([k, label]) => (
        <F key={k} label={label}><Input type="url" inputMode="url" placeholder="https://" value={l[k]} onChange={(e) => setL({ ...l, [k]: e.target.value })} onBlur={save} className="h-11" /></F>
      ))}
    </div>
  );
}

type FieldDef<T> = [keyof T & string, string, (string[] | "long")?];
function EntryList<T extends { id: string }>({ items, onChange, noun, blank, line, sub, fields }: { items: T[]; onChange: (v: T[]) => void; noun: string; blank: () => T; line: (t: T) => string; sub: (t: T) => string; fields: FieldDef<T>[] }) {
  const [edit, setEdit] = useState<T | null>(null);
  const isNew = edit && !items.some((i) => i.id === edit.id);
  const save = () => { if (!edit) return; onChange(isNew ? [...items, edit] : items.map((i) => (i.id === edit.id ? edit : i))); setEdit(null); toast.success("Saved"); };
  return (
    <div className="space-y-2">
      {items.length === 0 && <p className="text-sm text-muted-foreground">Nothing here yet.</p>}
      {items.map((it) => (
        <div key={it.id} className="flex items-start gap-3 rounded-xl border p-3">
          <div className="min-w-0 flex-1"><p className="font-semibold">{line(it)}</p>{sub(it) && <p className="line-clamp-2 text-sm text-muted-foreground">{sub(it)}</p>}</div>
          <button aria-label="Edit" onClick={() => setEdit(it)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-secondary"><Pencil className="h-4 w-4" /></button>
          <button aria-label="Delete" onClick={() => { onChange(items.filter((i) => i.id !== it.id)); toast("Removed"); }} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary"><Trash2 className="h-4 w-4" /></button>
        </div>
      ))}
      <Button variant="outline" onClick={() => setEdit(blank())} className="h-11 w-full rounded-full border-dashed sm:w-auto"><Plus className="mr-1 h-4 w-4" />Add {noun}</Button>
      <Sheet open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-2xl sm:mx-auto sm:max-w-xl">
          <SheetHeader><SheetTitle className="font-display text-xl">{isNew ? `Add ${noun}` : `Edit ${noun}`}</SheetTitle></SheetHeader>
          {edit && (
            <div className="space-y-4 px-4 py-2">
              {fields.map(([k, label, kind]) => {
                const val = String((edit as Record<string, unknown>)[k] ?? "");
                const on = (x: string) => setEdit({ ...edit, [k]: x });
                return (
                  <F key={k} label={label}>
                    {Array.isArray(kind) ? <select value={val} onChange={(e) => on(e.target.value)} className="h-12 w-full rounded-md border bg-card px-3 text-base">{kind.map((o) => <option key={o}>{o}</option>)}</select>
                      : kind === "long" ? <Textarea value={val} rows={3} onChange={(e) => on(e.target.value)} className="text-base" />
                      : <Input value={val} onChange={(e) => on(e.target.value)} className="h-12 text-base" />}
                  </F>
                );
              })}
            </div>
          )}
          <SheetFooter className="sticky bottom-0 flex-row gap-2 border-t bg-card p-4">
            <Button variant="ghost" className="h-12 flex-1" onClick={() => setEdit(null)}>Cancel</Button>
            <Button className="h-12 flex-1 rounded-full bg-teal-deep" onClick={save}>Save</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Documents({ story, put }: { story: StudentStory; put: (p: Partial<StudentStory>) => void }) {
  const add = (kind: DocKind, multi: boolean, f: File) => {
    const doc = { id: uid(), kind, name: f.name, uploadedAt: new Date().toISOString() };
    put({ documents: multi ? [...story.documents, doc] : [...story.documents.filter((d) => d.kind !== kind), doc] });
    if (kind === "resume") actions.updateProfile({ resumeName: f.name });
    toast.success(`${f.name} added`);
  };
  const remove = (id: string, kind: DocKind) => { put({ documents: story.documents.filter((d) => d.id !== id) }); if (kind === "resume") actions.updateProfile({ resumeName: "" }); };
  const date = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        {DOC_KINDS.map(({ kind, label, multi }) => {
          const docs = story.documents.filter((d) => d.kind === kind);
          return (
            <div key={kind} className={cn("flex min-h-[132px] flex-col rounded-xl border p-3", docs.length ? "bg-card" : "border-dashed bg-secondary/40")}>
              <p className="flex items-center gap-1.5 text-sm font-semibold"><FileText className="h-4 w-4 shrink-0 text-teal-deep" /><span className="truncate">{label}</span></p>
              <div className="mt-1 flex-1 space-y-1">
                {docs.map((d) => (
                  <div key={d.id} className="flex items-center gap-1">
                    <div className="min-w-0 flex-1"><p className="truncate text-sm">{d.name}</p><p className="text-xs text-muted-foreground">{date(d.uploadedAt)}</p></div>
                    <button aria-label={`Remove ${d.name}`} onClick={() => remove(d.id, kind)} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary"><X className="h-4 w-4" /></button>
                  </div>
                ))}
                {!docs.length && <p className="text-sm text-muted-foreground">Not uploaded</p>}
              </div>
              <label className="mt-2 inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border bg-card text-sm font-semibold text-teal-deep hover:border-teal-deep">
                <Upload className="h-4 w-4" />{docs.length && !multi ? "Replace" : docs.length ? "Add more" : "Upload"}
                <input type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) add(kind, multi, f); e.target.value = ""; }} />
              </label>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">Demo: only the file name and date are kept, not the file itself.</p>
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block space-y-1.5"><span className="text-sm font-medium">{label}</span>{children}</label>;
}
