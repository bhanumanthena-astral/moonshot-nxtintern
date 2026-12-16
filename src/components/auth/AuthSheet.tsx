import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { CheckCircle2, Loader2, Upload } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { joinCollege, previewCode, rosterBatch } from "@/lib/college-join";
import { INDEPENDENT } from "@/lib/college-tagging";
import { actions, type Student } from "@/lib/store";
import { EMPTY_STORY, fillFromResume, missingItems, storyCompleteness, type StudentStory } from "@/lib/story";
import { homeBuild } from "@/lib/home-build";

export interface AuthIntent { mode: "signup" | "login"; email?: string; code?: string; google?: boolean }
const BLANK: Student = { email: "", name: "", college: INDEPENDENT, branch: "Computer Science", year: 2, semester: 3, mobile: "", interests: [] };
const guessName = (email: string) => (email.split("@")[0] ?? "").split(/[._\d]+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

const GoogleG = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

export function AuthSheet({ intent, onClose }: { intent: AuthIntent | null; onClose: () => void }) {
  return (
    <Dialog open={!!intent} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto">
        {intent && <Body key={`${intent.mode}${intent.email}${intent.code}`} intent={intent} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function Body({ intent, onClose }: { intent: AuthIntent; onClose: () => void }) {
  const nav = useNavigate();
  const [mode, setMode] = useState(intent.mode);
  const viaGoogle = (e: string, c: string) => ({ ...BLANK, email: e, name: guessName(e) || "Student", college: joinCollege(e, c && previewCode(c).ok ? c : undefined) });
  const [step, setStep] = useState<"account" | "resume" | "result">(intent.google ? "resume" : "account");
  const [email, setEmail] = useState(intent.email ?? "");
  const [pw, setPw] = useState("");
  const [code, setCode] = useState((intent.code ?? "").toUpperCase());
  const [student, setStudent] = useState<Student | null>(() => intent.google ? viaGoogle("riya.sharma@gmail.com", (intent.code ?? "").toUpperCase()) : null);
  const [story, setStory] = useState<StudentStory | null>(null);
  const [reading, setReading] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const codeCheck = code.trim().length >= 4 ? previewCode(code) : null;

  const enter = (s0: Student, st: StudentStory, to: "/" | "/profile") => { const b = rosterBatch(s0.email); const s = b ? { ...s0, batch: b } : s0; actions.login(s); actions.setStory(st); homeBuild.arm(); onClose(); nav({ to }); };
  const startNew = (s: Student) => { setStudent(s); setStep("resume"); };
  const google = () => {
    const e = email.includes("@") ? email : "riya.sharma@gmail.com";
    const s = { ...BLANK, email: e, name: guessName(e) || "Student", college: joinCollege(e, codeCheck?.ok ? code : undefined) };
    if (mode === "login") enter(s, EMPTY_STORY, "/"); else startNew(s);
  };
  const onFile = (f?: File) => {
    if (!f || !student) return;
    setReading(f.name);
    setTimeout(() => { const s = { ...student, resumeName: f.name }; setStudent(s); setStory(fillFromResume(s, f.name)); setReading(null); setStep("result"); }, 1800);
  };

  if (step === "result" && student && story) {
    const pct = storyCompleteness(story, student);
    const left = missingItems(story, student).slice(0, 4);
    return (
      <div className="space-y-5 text-center">
        <DialogTitle className="font-display text-2xl">Your story is {pct}% ready</DialogTitle>
        <div className="mx-auto grid h-32 w-32 place-items-center rounded-full" style={{ background: `conic-gradient(var(--color-primary) ${pct * 3.6}deg, var(--color-secondary) 0)` }}>
          <div className="grid h-24 w-24 place-items-center rounded-full bg-card font-display text-3xl font-bold tabular">{pct}%</div>
        </div>
        <DialogDescription className="text-base">We read {student.resumeName} and filled what we could.</DialogDescription>
        {left.length > 0 && <ul className="space-y-1.5 text-left">{left.map((m) => <li key={m.text} className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm"><span className="h-2 w-2 shrink-0 rounded-full bg-coral" />{m.text}</li>)}</ul>}
        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="outline" className="h-12 text-base" onClick={() => enter(student, story, "/profile")}>Continue filling</Button>
          <Button className="h-12 text-base" onClick={() => enter(student, story, "/")}>Go to Home</Button>
        </div>
      </div>
    );
  }

  if (step === "resume" && student) return (
    <div className="space-y-5">
      <div>
        <DialogTitle className="font-display text-2xl">Add your resume</DialogTitle>
        <DialogDescription className="mt-1 text-base">We'll fill My Story from it so you type less. You can skip this.</DialogDescription>
      </div>
      <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" className="hidden" aria-label="Resume file" onChange={(e) => onFile(e.target.files?.[0])} />
      <button type="button" disabled={!!reading} onClick={() => fileRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files[0]); }}
        className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 px-4 py-10 text-center transition hover:bg-primary/10">
        {reading ? <><Loader2 className="h-8 w-8 animate-spin text-primary" /><span className="font-semibold">Reading your resume...</span><span className="text-sm text-muted-foreground">{reading}</span></>
          : <><Upload className="h-8 w-8 text-primary" /><span className="font-semibold">Upload resume</span><span className="text-sm text-muted-foreground">PDF or Word, tap or drop here</span></>}
      </button>
      <Button variant="ghost" className="h-12 w-full text-base" disabled={!!reading} onClick={() => enter(student, EMPTY_STORY, "/")}>Skip for now</Button>
    </div>
  );

  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      if (mode === "login") return enter({ ...BLANK, email, name: guessName(email) || "Student", college: joinCollege(email) }, EMPTY_STORY, "/");
      if (code.trim() && !codeCheck?.ok) return;
      startNew({ ...BLANK, email, name: guessName(email), college: joinCollege(email, codeCheck?.ok ? code : undefined) });
    }}>
      <div>
        <DialogTitle className="font-display text-2xl">{mode === "login" ? "Welcome back" : "Start your board"}</DialogTitle>
        <DialogDescription className="mt-1 text-base">{mode === "login" ? "Log in to see what closes next." : "Email or college code, then your resume if you like."}</DialogDescription>
      </div>
      <button type="button" onClick={google} className="flex h-12 w-full items-center justify-center gap-2.5 rounded-full border border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium text-[#1F1F1F] transition hover:bg-[#F8F8F8]">
        <GoogleG />Continue with Google
      </button>
      <div className="flex items-center gap-3 text-sm text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
      <div className="space-y-1.5"><Label htmlFor="au-e">Email</Label><Input id="au-e" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu.in" className="h-11 text-base" /></div>
      <div className="space-y-1.5"><Label htmlFor="au-p">Password{mode === "signup" && " (6+ characters)"}</Label><Input id="au-p" type="password" required minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} className="h-11 text-base" /></div>
      {mode === "signup" && (
        <div className="space-y-1.5"><Label htmlFor="au-c">College code <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <Input id="au-c" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. SRMAP-2027" className="h-11 font-mono uppercase" autoComplete="off" />
          {codeCheck && (codeCheck.ok ? <p className="flex items-center gap-1.5 text-sm font-medium text-teal-deep"><CheckCircle2 className="h-4 w-4" />You'll be tagged to {codeCheck.college.name}</p> : <p className="text-sm text-coral-deep">{codeCheck.reason}</p>)}
        </div>
      )}
      <Button type="submit" className="h-12 w-full text-base">{mode === "login" ? "Log in" : "Continue"}</Button>
      <p className="text-center text-sm text-muted-foreground">{mode === "login" ? "New here? " : "Have an account? "}
        <button type="button" className="font-semibold text-teal-deep" onClick={() => setMode(mode === "login" ? "signup" : "login")}>{mode === "login" ? "Create an account" : "Log in"}</button></p>
    </form>
  );
}
