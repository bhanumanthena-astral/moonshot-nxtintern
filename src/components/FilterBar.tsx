import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BRANCHES, CATEGORIES, MODES, type Filters } from "@/lib/data";

function F({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-9 w-full bg-card sm:w-auto" aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>{options.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
    </Select>
  );
}

export function FilterBar({ f, set }: { f: Filters; set: (f: Filters) => void }) {
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={f.q} onChange={(e) => set({ ...f, q: e.target.value })} placeholder="Search roles, companies, hackathons…" className="h-11 bg-card pl-9" />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <F label="Year" value={String(f.year)} onChange={(v) => set({ ...f, year: v === "all" ? "all" : Number(v) })}
          options={[["all", "Any year"], ["1", "1st year"], ["2", "2nd year"], ["3", "3rd year"], ["4", "4th year"]]} />
        <F label="Branch" value={f.branch} onChange={(v) => set({ ...f, branch: v })} options={[["all", "Any branch"], ...BRANCHES.map((b) => [b, b] as [string, string])]} />
        <F label="Category" value={f.category} onChange={(v) => set({ ...f, category: v as Filters["category"] })} options={[["all", "All categories"], ...CATEGORIES.map((c) => [c, c] as [string, string])]} />
        <F label="Region" value={f.region} onChange={(v) => set({ ...f, region: v as Filters["region"] })} options={[["all", "Domestic & international"], ["domestic", "Domestic"], ["international", "International"]]} />
        <F label="Mode" value={f.mode} onChange={(v) => set({ ...f, mode: v as Filters["mode"] })} options={[["all", "Any mode"], ...MODES.map((m) => [m, m] as [string, string])]} />
      </div>
    </div>
  );
}
