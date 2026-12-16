import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CHART_COLORS, PageTitle, Panel, Stat } from "@/components/PortalShell";
import { collegesStore } from "@/lib/demo-stores";
import { DEPTS, INSTITUTION } from "@/lib/seed";
import { PRESETS, delta, previous, rangeFor, type RangePreset } from "@/lib/analytics";
import { INST_COLLEGE_ID, programmeYears, validProgrammeYear, rangeCounts } from "@/lib/institution";
import { useInstRows } from "@/lib/institution-data";
import { useAllOpportunities } from "@/lib/live-opps";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/institution/")({
  head: () => pageHead("Institution overview", "SRM University: student sign-ups, activity, Apply clicks, departments, years and opportunity mix."),
  component: Overview,
});

const today = () => new Date().toISOString().slice(0, 10);
const Delta = ({ d }: { d: number | null }) => d === null ? <span>No earlier data</span> : <span className={d >= 0 ? "text-success" : "text-destructive"}>{d >= 0 ? "▲" : "▼"} {Math.abs(d)}% vs previous period</span>;

function Overview() {
  const college = collegesStore.use().find((c) => c.id === INST_COLLEGE_ID);
  const all = useInstRows();
  const opps = useAllOpportunities();
  const [preset, setPreset] = useState<RangePreset>("30d");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [dept, setDept] = useState("all"); const [year, setYear] = useState("all");
  const range = rangeFor(preset, today(), preset === "custom" && custom.from && custom.to ? custom : undefined);
  const rows = all.filter((r) => (dept === "all" || r.dept === dept) && (year === "all" || r.year === Number(year)));
  const cur = rangeCounts(rows, range.from, range.to), prev = rangeCounts(rows, previous(range).from, previous(range).to);

  const trend = useMemo(() => {
    const n = Math.min(12, Math.max(4, Math.ceil(range.days / 7))), span = Math.max(1, Math.round(range.days / n));
    return Array.from({ length: n }, (_, i) => {
      const end = new Date(+new Date(range.to) - (n - 1 - i) * span * 864e5), start = new Date(+end - (span - 1) * 864e5);
      const c = rangeCounts(rows, start.toISOString().slice(0, 10), end.toISOString().slice(0, 10));
      return { label: end.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), active: c.active, clicks: c.clicks, applications: c.applications };
    });
  }, [rows, range.from, range.to, range.days]);

  const byDept = DEPTS.map((d) => { const rs = rows.filter((r) => r.dept === d); const c = rangeCounts(rs, range.from, range.to); return { dept: d, students: rs.length, active: c.active, clicks: c.clicks, per100: rs.length ? Math.round((c.clicks / rs.length) * 100) : 0 }; }).sort((a, b) => b.per100 - a.per100);
  const byYear = programmeYears(dept).map((y) => { const rs = rows.filter((r) => r.year === y); return { year: `Year ${y}`, registered: rs.length, active: rangeCounts(rs, range.from, range.to).active, applying: rs.filter((r) => r.m.applied > 0).length }; });
  const funnel = [["Saved", "saved"], ["Applied", "applied"], ["Shortlisted", "shortlisted"], ["Interview", "interviews"], ["Offer", "offers"]].map(([l, k]) => ({ l, v: rows.reduce((s, r) => s + (r.m[k as "saved"] as number), 0) }));
  const open = opps.filter((o) => !o.deadline || +new Date(o.deadline) > Date.now());
  const mix = (f: (o: (typeof open)[number]) => string) => Object.entries(open.reduce<Record<string, number>>((a, o) => { const k = f(o); a[k] = (a[k] ?? 0) + 1; return a; }, {})).map(([name, value]) => ({ name, value }));

  return (
    <>
      <PageTitle title={college?.name ?? INSTITUTION.name} desc={`${INSTITUTION.city} · ${college?.plan ?? "Pilot"} institution · showing ${range.label}`}>
        <Badge variant="secondary">{college?.plan ?? "Pilot"}</Badge>
      </PageTitle>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3 shadow-soft">
        <Select value={preset} onValueChange={(v) => setPreset(v as RangePreset)}><SelectTrigger className="w-44" aria-label="Date range"><SelectValue /></SelectTrigger><SelectContent>{PRESETS.map((p) => <SelectItem key={p.v} value={p.v}>{p.l}</SelectItem>)}</SelectContent></Select>
        {preset === "custom" && <><Input type="date" className="w-40" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} aria-label="From" /><Input type="date" className="w-40" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} aria-label="To" /></>}
        <Select value={dept} onValueChange={(v) => { setDept(v); setYear(validProgrammeYear(v, year)); }}><SelectTrigger className="w-48" aria-label="Department"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All departments</SelectItem>{DEPTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select>
        <Select value={year} onValueChange={setYear}><SelectTrigger className="w-32" aria-label="Year"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All years</SelectItem>{programmeYears(dept).map((y) => <SelectItem key={y} value={String(y)}>Year {y}</SelectItem>)}</SelectContent></Select>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Live opportunities" value={open.length} hint="Same list students see" />
        <Stat label="Students on NextIntern" value={rows.length} hint={<Link to="/institution/students" className="text-primary">View students →</Link>} />
        <Stat label="New sign-ups" value={cur.signups} hint={<Delta d={delta(cur.signups, prev.signups)} />} />
        <Stat label="Active students" value={cur.active} hint={<Delta d={delta(cur.active, prev.active)} />} />
        <Stat label="Apply clicks" value={cur.clicks} tone="success" hint={<Delta d={delta(cur.clicks, prev.clicks)} />} />
        <Stat label="Offers" value={cur.offers} hint={<Delta d={delta(cur.offers, prev.offers)} />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Panel title="Engagement trend" desc="Active students, Apply clicks and applications over the selected range">
          <ResponsiveContainer width="100%" height={230}><LineChart data={trend}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="label" fontSize={11} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip /><Legend />
            <Line dataKey="active" name="Active" stroke={CHART_COLORS[1]} strokeWidth={2} /><Line dataKey="clicks" name="Apply clicks" stroke={CHART_COLORS[0]} strokeWidth={2} /><Line dataKey="applications" name="Applications" stroke={CHART_COLORS[2]} strokeWidth={2} /></LineChart></ResponsiveContainer>
        </Panel>
        <Panel title="Application funnel" desc="All time, across filtered students">
          <ul className="space-y-2">{funnel.map((f) => <li key={f.l}><div className="flex justify-between text-sm"><span>{f.l}</span><b className="tabular">{f.v}</b></div><div className="mt-1 h-2 rounded-full bg-secondary"><div className="h-2 rounded-full bg-primary" style={{ width: `${funnel[0]!.v ? (f.v / funnel[0]!.v) * 100 : 0}%` }} /></div></li>)}</ul>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Department breakdown" desc="Apply clicks per 100 students in range">
          <ResponsiveContainer width="100%" height={280}><BarChart data={byDept} layout="vertical" margin={{ left: 20 }}><XAxis type="number" fontSize={11} /><YAxis type="category" dataKey="dept" fontSize={11} width={110} interval={0} /><Tooltip />
            <Bar dataKey="per100" name="Clicks / 100 students" radius={[0, 4, 4, 0]}>{byDept.map((d, i) => <Cell key={d.dept} fill={i < 2 ? CHART_COLORS[1] : i > 3 ? CHART_COLORS[0] : CHART_COLORS[2]} />)}</Bar></BarChart></ResponsiveContainer>
        </Panel>
        <Panel title="Year-wise participation" desc="Students, active in range, and ever applied">
          <ResponsiveContainer width="100%" height={240}><BarChart data={byYear}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="year" fontSize={11} /><YAxis fontSize={11} /><Tooltip /><Legend />
            <Bar dataKey="registered" name="Students" fill={CHART_COLORS[2]} radius={[4, 4, 0, 0]} /><Bar dataKey="active" name="Active" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} /><Bar dataKey="applying" name="Applied" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>
        </Panel>
      </div>

      <Panel title="Opportunity mix" desc="What's live for your students right now" action={<Link to="/institution/opportunities" className="text-sm font-medium text-primary">See opportunities →</Link>}>
        <div className="grid gap-4 md:grid-cols-3">
          {([["By category", mix((o) => o.category)], ["Domestic vs international", mix((o) => o.international ? "International" : "Domestic")], ["By mode", mix((o) => o.mode)]] as const).map(([label, data]) => (
            <div key={label}><div className="mb-1 text-center text-sm font-medium">{label}</div>
              <ResponsiveContainer width="100%" height={220}><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2}>{data.map((d, i) => <Cell key={d.name} fill={CHART_COLORS[i % 5]} />)}</Pie><Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} /></PieChart></ResponsiveContainer></div>
          ))}
        </div>
      </Panel>
    </>
  );
}
