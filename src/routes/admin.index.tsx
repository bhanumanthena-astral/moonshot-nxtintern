import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CHART_COLORS, PageTitle, Panel } from "@/components/PortalShell";
import { COLLEGE_SHARE, TOP_OPPS } from "@/lib/seed";
import { closedStore, collegesStore, couponsStore, manualStore, queueStore, resetAllDemoData, rosterStore } from "@/lib/demo-stores";
import { PRESETS, bucket, categoryMix, delta, pointsIn, previous, rangeFor, total, type LiveEvents, type Metric, type RangePreset } from "@/lib/analytics";
import { useStore } from "@/lib/store";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/")({
  head: () => pageHead("Platform analytics", "Sign-ups, Apply clicks, posting volume and colleges across NextIntern, for any date range."),
  component: Analytics,
});

const today = () => new Date().toISOString().slice(0, 10);
const n = (x: number) => x.toLocaleString("en-IN");

function Analytics() {
  const colleges = collegesStore.use(); const queue = queueStore.use(); const coupons = couponsStore.use(); const roster = rosterStore.use();
  const manual = manualStore.use(); const closed = closedStore.use();
  const { clicks, savedAt, student } = useStore();
  const [preset, setPreset] = useState<RangePreset>("30d");
  const [custom, setCustom] = useState({ from: new Date(Date.now() - 13 * 864e5).toISOString().slice(0, 10), to: today() });
  const [college, setCollege] = useState("all");

  // Real activity from the Student Portal (this browser) on top of seeded history.
  const live = useMemo<LiveEvents>(() => {
    const ev: LiveEvents = {}; const add = (iso: string | undefined, m: Metric) => { if (!iso) return; const d = iso.slice(0, 10); (ev[d] ??= {})[m] = (ev[d]![m] ?? 0) + 1; };
    clicks.forEach((c) => add(c.at, "clicks")); Object.values(savedAt).forEach((t) => add(t, "saves"));
    manual.forEach((m) => add(m.createdAt, "posted")); queue.filter((q) => q.status === "approved" && q.reviewedAt).forEach((q) => add(q.reviewedAt, "posted")); Object.values(closed).forEach((t) => add(t, "closed"));
    if (student) add(new Date().toISOString(), "active");
    return ev;
  }, [clicks, savedAt, manual, queue, closed, student]);

  const r = rangeFor(preset, today(), custom); const pr = previous(r);
  const cur = pointsIn(r, college, live); const prev = pointsIn(pr, college, live);
  const chart = bucket(cur);
  const share = college === "all" ? 1 : (COLLEGE_SHARE[college] ?? 0);
  const totalStudents = college === "all" ? colleges.reduce((s, c) => s + c.students, 0) + 520 : (colleges.find((c) => c.id === college)?.students ?? 0);
  const kpi = (label: string, m: Metric, tone?: "success") => ({ label, value: total(cur, m), d: delta(total(cur, m), total(prev, m)), tone });
  const activeAvg = (pts: typeof cur) => (pts.length ? Math.round(pts.reduce((s, p) => s + p.active, 0) / pts.length) : 0);
  const cards = [
    { label: "Students (total)", value: totalStudents, d: null as number | null, tone: undefined },
    kpi("New sign-ups", "signups"),
    { label: "Avg daily active", value: activeAvg(cur), d: delta(activeAvg(cur), activeAvg(prev)), tone: undefined },
    kpi("Apply clicks", "clicks", "success"), kpi("Saves", "saves"), kpi("Posted", "posted"), kpi("Auto-closed", "closed"),
    { label: "Awaiting validation", value: queue.filter((q) => q.status === "pending").length, d: null, tone: undefined },
  ];
  const collegeRows = colleges.map((c) => {
    const pts = pointsIn(r, c.id, live);
    return { ...c, signups: total(pts, "signups"), clicks: total(pts, "clicks"), active: activeAvg(pts), codes: coupons.filter((x) => x.collegeId === c.id).reduce((s, x) => s + x.redemptions.length, 0), listed: roster.filter((x) => x.collegeId === c.id).length };
  });
  const exportCsv = () => {
    const csv = ["date,signups,active,clicks,saves,posted,closed", ...cur.map((p) => [p.date, p.signups, p.active, p.clicks, p.saves, p.posted, p.closed].join(","))].join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `nextintern-${r.from}-to-${r.to}.csv`; a.click(); toast.success(`Exported ${cur.length} days`);
  };

  return (
    <>
      <PageTitle title="Platform analytics" desc={`${new Date(r.from).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} – ${new Date(r.to).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · compared with the ${r.days} days before`}>
        <Button size="sm" variant="outline" onClick={exportCsv}><Download className="mr-1 h-4 w-4" />Export CSV</Button>
        <Button size="sm" variant="ghost" onClick={() => { resetAllDemoData(); toast.success("Demo data reset"); }}>Reset demo data</Button>
      </PageTitle>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-2 shadow-soft">
        <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Date range">
          {PRESETS.map((p) => (
            <button key={p.v} role="radio" aria-checked={preset === p.v} onClick={() => setPreset(p.v)}
              className={cn("h-9 rounded-lg px-3 text-sm font-medium transition", preset === p.v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}>{p.l.replace("Last ", "")}</button>
          ))}
        </div>
        {preset === "custom" && <div className="flex items-center gap-1.5">
          <Input type="date" aria-label="From" className="h-9 w-40" value={custom.from} max={custom.to} onChange={(e) => e.target.value && setCustom({ ...custom, from: e.target.value })} />
          <span className="text-sm text-muted-foreground">to</span>
          <Input type="date" aria-label="To" className="h-9 w-40" value={custom.to} min={custom.from} max={today()} onChange={(e) => e.target.value && setCustom({ ...custom, to: e.target.value })} />
        </div>}
        <div className="ml-auto"><Select value={college} onValueChange={setCollege}><SelectTrigger className="h-9 w-56" aria-label="College"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All colleges</SelectItem>{colleges.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border bg-card p-4 shadow-soft">
            <div className="text-xs text-muted-foreground">{c.label}</div>
            <div className={cn("mt-1 font-display text-2xl font-bold tabular", c.tone === "success" && "text-success")}>{n(c.value)}</div>
            {c.d != null && <div className={cn("mt-1 text-xs font-medium", c.d >= 0 ? "text-success" : "text-destructive")}>{c.d >= 0 ? "▲" : "▼"} {Math.abs(c.d)}% <span className="font-normal text-muted-foreground">vs previous {r.days} days</span></div>}
          </div>
        ))}
      </div>

      <Panel title="Sign-ups and Apply clicks" desc={chart.length < cur.length ? "Weekly totals" : "Daily"}>
        <ResponsiveContainer width="100%" height={260}><AreaChart data={chart}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="label" fontSize={11} minTickGap={24} /><YAxis yAxisId="l" fontSize={11} /><YAxis yAxisId="r" orientation="right" fontSize={11} /><Tooltip /><Legend />
          <Area yAxisId="l" name="Apply clicks" dataKey="clicks" stroke={CHART_COLORS[1]} fill={CHART_COLORS[1]} fillOpacity={0.2} /><Area yAxisId="r" name="Sign-ups" dataKey="signups" stroke={CHART_COLORS[0]} fill={CHART_COLORS[0]} fillOpacity={0.2} /></AreaChart></ResponsiveContainer>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Posted vs closed" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={220}><BarChart data={chart}><XAxis dataKey="label" fontSize={10} minTickGap={20} /><YAxis fontSize={11} /><Tooltip /><Legend /><Bar name="Posted" dataKey="posted" fill={CHART_COLORS[2]} radius={[3, 3, 0, 0]} /><Bar name="Closed" dataKey="closed" fill={CHART_COLORS[4]} radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer>
        </Panel>
        <Panel title="What was posted">
          <ResponsiveContainer width="100%" height={220}><PieChart><Pie data={categoryMix(total(cur, "posted"))} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80}>{categoryMix(1).map((_, i) => <Cell key={i} fill={CHART_COLORS[i % 5]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer>
        </Panel>
      </div>
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <Panel title="Top opportunities by Apply clicks" className="min-w-0">
          <div className="space-y-3">{TOP_OPPS.map((o) => { const v = Math.round(o.clicks * share * (r.days / 30)); return (
            <div key={`${o.company}-${o.title}`} className="min-w-0"><div className="flex min-w-0 justify-between gap-3 text-sm"><span className="min-w-0 truncate">{o.title} <span className="text-muted-foreground">· {o.company}</span></span><span className="shrink-0 font-medium tabular">{n(v)}</span></div>
              <div className="mt-1 h-2 rounded-full bg-secondary"><div className="h-2 rounded-full bg-primary" style={{ width: `${(o.clicks / TOP_OPPS[0]!.clicks) * 100}%` }} /></div></div>); })}</div>
        </Panel>
        <Panel title="Colleges in this period" className="min-w-0" action={<Link to="/admin/colleges" className="text-sm font-medium text-primary">Manage colleges</Link>}>
          <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>College</TableHead><TableHead className="text-right">Sign-ups</TableHead><TableHead className="text-right">Active/day</TableHead><TableHead className="text-right">Clicks</TableHead><TableHead className="text-right">Codes used</TableHead></TableRow></TableHeader>
            <TableBody>{collegeRows.map((c) => (
              <TableRow key={c.id}><TableCell><Link to="/admin/colleges/$id" params={{ id: c.id }} className="font-medium hover:underline">{c.name}</Link>{!c.active && <span className="ml-1 text-xs text-muted-foreground">(off)</span>}</TableCell>
                <TableCell className="text-right tabular">{n(c.signups)}</TableCell><TableCell className="text-right tabular">{n(c.active)}</TableCell><TableCell className="text-right tabular">{n(c.clicks)}</TableCell><TableCell className="text-right tabular">{c.codes}</TableCell></TableRow>
            ))}</TableBody></Table></div>
        </Panel>
      </div>
    </>
  );
}
