import { createContext, useContext, type ReactNode } from "react";
import { CircleHelp } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { DocKind } from "@/lib/credits";
import { cn } from "@/lib/utils";

/** Plain-language help for the words colleges use. */
export const HELP = {
  credits: (n: number) => `Your degree needs a set number of credits. Once your college approves this internship, it adds ${n} of them.`,
  noc: "NOC stands for No Objection Certificate: a letter from your college saying it's fine for you to intern outside the college. Ask for it before you start. Your placement cell issues it here.",
  mentor: "Your mentor at the internship gets an email with a link to your weekly log. They check it and confirm your hours, which takes them a minute.",
  hours: "Log each week's hours with a line on what you did. Your mentor confirms the total at the end.",
};
export const DOC_HELP: Record<DocKind, string> = {
  offer: "Shows your name, the organisation, your role and the start date. If you only got an email, save it as a PDF.",
  certificate: "From the organisation. It must show your name, the dates, the hours or weeks, and a signature or seal.",
  report: "A few pages on the organisation, what you worked on and what you learned. The template already has your details and weekly log in it.",
};

export function InfoTip({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <Popover>
      <PopoverTrigger aria-label={`What's ${label}?`} className={cn("inline-grid h-6 w-6 shrink-0 place-items-center rounded-full align-middle text-muted-foreground transition-colors hover:bg-secondary hover:text-teal-deep", className)}>
        <CircleHelp className="h-4 w-4" />
      </PopoverTrigger>
      <PopoverContent className="w-72 text-sm leading-relaxed">{children}</PopoverContent>
    </Popover>
  );
}

/** A small drawing of a completion certificate with the parts the college checks marked. */
export function CertificateSample() {
  const Mark = ({ label, children, className }: { label: string; children: ReactNode; className?: string }) => (
    <span className={cn("relative inline-block rounded-sm px-1 ring-2 ring-teal-deep/60", className)}>
      {children}
      <span className="absolute -top-2.5 right-0 translate-x-1/3 rounded-full bg-teal-deep px-1.5 text-[10px] font-semibold leading-4 text-primary-foreground">{label}</span>
    </span>
  );
  return (
    <figure className="space-y-2">
      <div className="rounded-lg border-2 border-double border-navy/30 bg-card p-4 text-center text-[12px] leading-relaxed text-navy">
        <p className="font-display text-sm font-bold">Certificate of completion</p>
        <p className="mt-2">This is to certify that <Mark label="1">Your full name</Mark></p>
        <p className="mt-2">completed an internship as Research intern</p>
        <p className="mt-2">from <Mark label="2">12 Oct to 18 Dec 2026</Mark></p>
        <p className="mt-2"><Mark label="3">120 hours</Mark> under our supervision.</p>
        <div className="mt-4 flex justify-end"><Mark label="4" className="italic">Signature and seal</Mark></div>
      </div>
      <figcaption className="text-xs text-muted-foreground">Check for: 1 your name, 2 the dates, 3 the hours or weeks, 4 a signature or seal.</figcaption>
    </figure>
  );
}

/** Lets the next-step card open a section of an internship card, or the quick log. */
export type Section = "hours" | "docs" | "mentor" | "noc" | "learned";
export interface Focus { id: string; sec: Section; n: number }
export const FocusCtx = createContext<{ focus: Focus | null; go: (id: string, sec: Section) => void; openLog: (id: string, week?: string) => void }>({ focus: null, go: () => {}, openLog: () => {} });
export const useFocus = () => useContext(FocusCtx);
