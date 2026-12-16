import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BRANCHES, STAGES, stageLabel } from "@/lib/data";
import { useCollegeNames } from "@/lib/college-join";
import type { Student } from "@/lib/store";

export function ProfileFields({ v, set }: { v: Student; set: (s: Student) => void }) {
  const COLLEGES = useCollegeNames(v.college);
  const sel = (label: string, value: string, opts: string[], on: (x: string) => void, show: (o: string) => string = (o) => o) => (
    <div className="space-y-1.5"><Label>{label}</Label>
      <Select value={value} onValueChange={on}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
        <SelectContent>{opts.map((o) => <SelectItem key={o} value={o}>{show(o)}</SelectItem>)}</SelectContent></Select></div>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="name">Full name</Label><Input id="name" required value={v.name} onChange={(e) => set({ ...v, name: e.target.value })} /></div>
      <div className="sm:col-span-2">{sel("College", v.college, COLLEGES, (x) => set({ ...v, college: x }))}</div>
      <div className="sm:col-span-2">{sel("Department / branch", v.branch, BRANCHES, (x) => set({ ...v, branch: x }))}</div>
      {sel("Stage", String(v.year), STAGES.map(String), (x) => { const y = Number(x); set({ ...v, year: y, semester: y >= 1 && y <= 4 ? Math.min(v.semester, y * 2) || y * 2 - 1 : 0 }); }, (o) => stageLabel(Number(o)))}
      {v.year >= 1 && v.year <= 4 && sel("Semester", String(v.semester), [1, 2, 3, 4, 5, 6, 7, 8].map(String), (x) => set({ ...v, semester: Number(x) }))}
      <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="mobile">Mobile (for WhatsApp alerts)</Label><Input id="mobile" type="tel" placeholder="+91 98765 43210" value={v.mobile} onChange={(e) => set({ ...v, mobile: e.target.value })} /></div>
    </div>
  );
}
