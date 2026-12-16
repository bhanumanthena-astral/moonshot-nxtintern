import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowLeft, BookOpen, Check, Loader2, MousePointerClick, NotebookPen, ScrollText, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FRAME_SANDBOX, KIND_LABEL, type Accent, type Material, type MaterialKind, type MaterialMatch } from "@/lib/materials";
import { loadMaterial } from "@/lib/material-files";
import { materialsStore } from "@/lib/demo-stores";
import { actions, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const KIND_ICON: Record<MaterialKind, typeof BookOpen> = { interactive: MousePointerClick, cheatsheet: ScrollText, guide: BookOpen };
const ACCENT: Record<Accent, string> = { teal: "bg-teal-deep", navy: "bg-navy", coral: "bg-coral", gold: "bg-gold" };

/** A coloured cover with the kind's icon: materials have no screenshots, so this is their face. */
export function MaterialCover({ m, className, compact }: { m: Pick<Material, "kind" | "accent" | "minutes">; className?: string; compact?: boolean }) {
  const Icon = KIND_ICON[m.kind];
  return (
    <div className={cn("relative overflow-hidden text-white", ACCENT[m.accent], className)} aria-hidden>
      <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(currentColor_1px,transparent_1.2px)] [background-size:14px_14px]" />
      <Icon className={cn("absolute", compact ? "left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2" : "bottom-3 right-4 h-14 w-14 opacity-90")} strokeWidth={1.5} />
      {!compact && <span className="absolute left-4 top-3 text-xs font-semibold">{KIND_LABEL[m.kind]} · {m.minutes} min</span>}
    </div>
  );
}

export interface ViewerContext { title: string; company: string; oppId: string; others: MaterialMatch[] }

/**
 * Full-screen reader. The file runs in a sandboxed frame with no access to the app, its storage or
 * the student's session. Students can keep notes for the listing beside it.
 */
export function MaterialViewer({ m, onClose, context, admin, draft, onSwitch }: {
  m: Material | null; onClose: () => void; context?: ViewerContext | undefined; admin?: boolean; draft?: string | undefined; onSwitch?: (m: Material) => void;
}) {
  const [html, setHtml] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  const [ready, setReady] = useState(false);
  const [notes, setNotes] = useState(false);
  const { matProgress, prepNotes } = useStore();
  const counted = useRef<string | null>(null);

  useEffect(() => {
    if (!m) return;
    let live = true;
    setHtml(null); setErr(false); setReady(false);
    loadMaterial(m, draft).then((h) => { if (live) setHtml(h); }).catch(() => { if (live) setErr(true); });
    if (!admin && counted.current !== m.id) {
      counted.current = m.id;
      actions.openMaterial(m.id);
      materialsStore.set((all) => all.map((x) => (x.id === m.id ? { ...x, opens: x.opens + 1 } : x)));
    }
    return () => { live = false; };
  }, [m, draft, admin]);
  useEffect(() => { if (!m) counted.current = null; }, [m]);

  const done = !!(m && matProgress?.[m.id]?.done);
  const note = context ? prepNotes?.[context.oppId] ?? "" : "";
  const others = context?.others.filter((x) => x.m.id !== m?.id) ?? [];

  return (
    <DialogPrimitive.Root open={!!m} onOpenChange={(v) => !v && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-navy/40 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content aria-describedby={undefined} className="fixed inset-0 z-50 flex flex-col bg-background outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-4 sm:inset-3 sm:overflow-hidden sm:rounded-2xl sm:border sm:shadow-overlay">
          {m && (
            <>
              <header className="flex h-16 shrink-0 items-center gap-2 border-b bg-card px-2 sm:gap-3 sm:px-4">
                <DialogPrimitive.Close asChild>
                  <Button variant="ghost" className="h-11 shrink-0 rounded-full px-3" aria-label={context ? `Back to ${context.company}` : "Close"}>
                    <ArrowLeft className="h-5 w-5" /><span className="hidden sm:inline">{context ? `Back to ${context.company}` : "Close"}</span>
                  </Button>
                </DialogPrimitive.Close>
                <MaterialCover m={m} compact className="hidden h-10 w-10 shrink-0 rounded-xl sm:block" />
                <div className="min-w-0 flex-1">
                  <DialogPrimitive.Title className="truncate font-display text-base font-semibold leading-tight sm:text-lg">{m.title}</DialogPrimitive.Title>
                  <p className="truncate text-xs text-muted-foreground sm:text-sm">{KIND_LABEL[m.kind]} · {m.minutes} min{context ? ` · for ${context.title}` : ""}</p>
                </div>
                {admin ? (
                  <span className="shrink-0 rounded-full bg-gold/25 px-3 py-1 text-xs font-semibold">{draft !== undefined ? "Preview before saving" : "Preview"}</span>
                ) : (
                  <div className="flex shrink-0 items-center gap-1.5">
                    {context && <Button variant={notes ? "secondary" : "ghost"} className="h-10 rounded-full px-3" onClick={() => setNotes(!notes)} aria-pressed={notes} aria-label="Notes"><NotebookPen className="h-4 w-4" /><span className="hidden md:inline">Notes</span></Button>}
                    <Button variant={done ? "secondary" : "default"} className={cn("h-10 rounded-full px-3 sm:px-4", !done && "bg-teal-deep")} onClick={() => actions.toggleMaterialDone(m.id)} aria-pressed={done} aria-label={done ? "Done" : "Mark as done"}>
                      <Check className="h-4 w-4" /><span className="hidden sm:inline">{done ? "Done" : "Mark as done"}</span>
                    </Button>
                  </div>
                )}
              </header>

              <div className="relative flex min-h-0 flex-1">
                <div className="relative min-w-0 flex-1 bg-card">
                  {html && <iframe key={m.id + (draft ? ":draft" : "")} title={m.title} srcDoc={html} sandbox={FRAME_SANDBOX} referrerPolicy="no-referrer" onLoad={() => setReady(true)} className="h-full w-full border-0" />}
                  {!ready && !err && (
                    <div className="absolute inset-0 grid place-items-center bg-background">
                      <div className="flex flex-col items-center gap-3 text-center">
                        <MaterialCover m={m} compact className="h-14 w-14 rounded-2xl" />
                        <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Opening {m.title}</p>
                      </div>
                    </div>
                  )}
                  {err && (
                    <div className="absolute inset-0 grid place-items-center bg-background p-6 text-center">
                      <div className="max-w-sm space-y-2"><p className="font-display text-lg font-semibold">This material couldn't open</p>
                        <p className="text-sm text-muted-foreground">{admin ? "The file isn't in this browser any more. Upload it again from Edit." : "Try again in a moment. If it keeps happening, tell the NxtIntern team from Report a problem on the listing."}</p></div>
                    </div>
                  )}
                </div>

                {notes && context && (
                  <aside className="absolute inset-x-0 bottom-0 z-10 flex max-h-[65%] flex-col gap-4 overflow-y-auto rounded-t-2xl border-t bg-card p-4 shadow-overlay lg:static lg:max-h-none lg:w-[340px] lg:shrink-0 lg:rounded-none lg:border-l lg:border-t-0 lg:shadow-none">
                    <div className="flex items-start justify-between gap-2">
                      <div><p className="text-xs font-semibold text-muted-foreground">Preparing for</p><p className="font-semibold leading-snug">{context.title}</p><p className="text-sm text-muted-foreground">{context.company}</p></div>
                      <button onClick={() => setNotes(false)} aria-label="Hide notes" className="grid h-9 w-9 place-items-center rounded-full hover:bg-secondary"><X className="h-4 w-4" /></button>
                    </div>
                    <label className="space-y-1.5">
                      <span className="flex items-center justify-between text-sm font-semibold">Your notes<span className="text-xs font-normal text-muted-foreground">Saved as you type</span></span>
                      <Textarea rows={7} value={note} onChange={(e) => actions.setPrepNote(context.oppId, e.target.value)} placeholder="Points to revise and questions to ask the interviewer" className="text-[15px]" />
                    </label>
                    {others.length > 0 && onSwitch && (
                      <div>
                        <p className="mb-2 text-sm font-semibold">More for this role</p>
                        <ul className="space-y-2">{others.map(({ m: o }) => (
                          <li key={o.id}><button onClick={() => onSwitch(o)} className="flex w-full items-center gap-3 rounded-xl border p-2 text-left transition-colors hover:border-teal-deep">
                            <MaterialCover m={o} compact className="h-10 w-10 shrink-0 rounded-lg" />
                            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{o.title}</span><span className="text-xs text-muted-foreground">{KIND_LABEL[o.kind]} · {o.minutes} min</span></span>
                            {matProgress?.[o.id]?.done && <Check className="h-4 w-4 text-teal-deep" aria-label="Done" />}
                          </button></li>
                        ))}</ul>
                      </div>
                    )}
                    <p className="mt-auto flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />Materials run in a locked frame. They can't see your profile or anything else in your account.</p>
                  </aside>
                )}
              </div>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
