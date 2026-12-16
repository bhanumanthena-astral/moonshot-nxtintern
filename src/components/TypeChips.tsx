import { TYPE_CHIPS, type Category } from "@/lib/data";
import { cn } from "@/lib/utils";

export function TypeChips({ value, onChange }: { value: Category | "all"; onChange: (v: Category | "all") => void }) {
  return (
    <div role="tablist" aria-label="Type" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      {TYPE_CHIPS.map((c) => (
        <button key={c.v} role="tab" aria-selected={value === c.v} onClick={() => onChange(c.v)}
          className={cn("h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors",
            value === c.v ? "border-transparent bg-teal-deep text-primary-foreground" : "border-input/40 bg-card text-foreground hover:bg-secondary")}>
          {c.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cn("h-10 rounded-full border px-4 text-sm font-medium transition-colors",
        on ? "border-primary bg-accent text-accent-foreground" : "border-input/40 bg-card hover:bg-secondary")}>
      {children}
    </button>
  );
}
