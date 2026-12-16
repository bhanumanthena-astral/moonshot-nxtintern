import { createFileRoute, Link } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CHART_COLORS, Panel, ago } from "@/components/PortalShell";
import { useNow } from "@/components/validator-bits";
import { activityStore, CURRENT_VALIDATOR, queueStore, validatorActions } from "@/lib/demo-stores";
import { SOURCE_ISSUE_REASONS, THROUGHPUT, VALIDATORS, type ActivityEntry } from "@/lib/seed";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/validator/metrics")({
  head: () => pageHead("Validator activity", "Your reviews, approval rate, time per item, top reject reasons and the team's activity log."),
  component: Metrics,
});

const ACTION: Record<ActivityEntry["action"], { label: string; cls: string }> = {
  approved: { label: "Approved", cls: "bg-accent text-accent-foreground" },
  rejected: { label: "Rejected", cls: "bg-coral/10 text-coral-deep" },
  edited: { label: "Edited", cls: "bg-secondary text-muted-foreground" },
};

function Metrics() {
  const activity = activityStore.use();
  const queue = queueStore.use();
  const now = useNow();
  const mine = activity.filter((a) => a.who === CURRENT_VALIDATOR && a.action !== "edited");
  const within = (a: ActivityEntry, d: number) => now - +new Date(a.at) < d * 864e5;
  const today = mine.filter((a) => within(a, 1)); const week = mine.filter((a) => within(a, 7));
  const approved = week.filter((a) => a.action === "approved").length;
  const rate = week.length ? Math.round((approved / week.length) * 100) : 0;
  const timed = week.filter((a) => a.secs); const avg = timed.length ? Math.round(timed.reduce((s, a) => s + a.secs!, 0) / timed.length) : 0;
  const reasons = Object.entries(activity.filter((a) => a.reason && within(a, 30)).reduce<Record<string, number>>((m, a) => ((m[a.reason!] = (m[a.reason!] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxR = reasons[0]?.[1] ?? 1;
  const per = VALIDATORS.map((v) => ({ name: v.split(" ")[0], approved: activity.filter((a) => a.who === v && a.action === "approved").length, rejected: activity.filter((a) => a.who === v && a.action === "rejected").length }));
  const lastUndo = mine.find((a) => a.itemId);
  const tiles = [
    { k: "Reviewed today", v: today.length, s: `${week.length} this week` },
    { k: "Approval rate", v: `${rate}%`, s: "Last 7 days" },
    { k: "Avg time per item", v: avg ? `${Math.floor(avg / 60)}m ${avg % 60}s` : "—", s: "Last 7 days" },
    { k: "Waiting in queue", v: queue.filter((q) => q.status === "pending" || q.status === "draft").length, s: `${queue.filter((q) => q.status === "rejected" && SOURCE_ISSUE_REASONS.includes(q.reason ?? "")).length} source issues flagged to tech` },
  ];

  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-[28px] font-bold leading-tight sm:text-[32px]">Activity & metrics</h1><p className="mt-1 text-base text-muted-foreground">Your pace this week, and what the whole team decided.</p></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => <div key={t.k} className="rounded-[14px] border bg-card p-4 shadow-soft"><div className="text-sm text-muted-foreground">{t.k}</div><div className="mt-1 font-display text-[28px] font-bold leading-none tabular-nums">{t.v}</div><div className="mt-2 text-sm text-muted-foreground">{t.s}</div></div>)}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel title="Your recent decisions" action={lastUndo && <Button size="sm" variant="outline" className="rounded-full" onClick={() => { const u = validatorActions.undoLast(); toast(u ? `Undid: ${u.itemTitle}` : "Nothing to undo"); }}><Undo2 className="h-4 w-4" />Undo last</Button>}>
          <ul className="divide-y">
            {mine.slice(0, 8).map((a) => (
              <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                <div className="min-w-0">{a.itemId ? <Link to="/validator/$id" params={{ id: a.itemId }} className="block truncate font-medium hover:text-teal-deep">{a.itemTitle}</Link> : <div className="truncate font-medium">{a.itemTitle}</div>}
                  <div className="text-sm text-muted-foreground">{ago(a.at)}{a.reason ? ` · ${a.reason}` : ""}</div></div>
                <span className={cn("rounded-full px-2.5 py-0.5 text-sm font-medium", ACTION[a.action].cls)}>{ACTION[a.action].label}</span>
              </li>
            ))}
            {!mine.length && <li className="py-6 text-center text-muted-foreground">No decisions yet.</li>}
          </ul>
        </Panel>
        <Panel title="Top reject reasons" desc="Whole team · last 30 days">
          <ul className="space-y-3">{reasons.map(([r, n]) => (
            <li key={r}><div className="flex justify-between gap-2 text-sm"><span className="min-w-0 truncate">{r}</span><span className="font-semibold tabular-nums">{n}</span></div>
              <div className="mt-1 h-2 rounded-full bg-secondary"><div className="h-full rounded-full bg-coral/70" style={{ width: `${(n / maxR) * 100}%` }} /></div></li>))}
            {!reasons.length && <li className="text-muted-foreground">No rejections.</li>}</ul>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Daily throughput" desc="Team · last 14 days">
          <ResponsiveContainer width="100%" height={240}><BarChart data={THROUGHPUT}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" fontSize={11} /><YAxis fontSize={11} /><Tooltip /><Legend />
            <Bar dataKey="approved" stackId="a" fill={CHART_COLORS[1]} /><Bar dataKey="rejected" stackId="a" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>
        </Panel>
        <Panel title="Minutes from scrape to post" desc="Team median">
          <ResponsiveContainer width="100%" height={240}><LineChart data={THROUGHPUT}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" fontSize={11} /><YAxis fontSize={11} /><Tooltip />
            <Line dataKey="medianMins" stroke={CHART_COLORS[2]} strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer>
        </Panel>
      </div>

      <Panel title="By validator">
        <ResponsiveContainer width="100%" height={200}><BarChart data={per} layout="vertical"><XAxis type="number" fontSize={11} /><YAxis type="category" dataKey="name" fontSize={12} width={60} /><Tooltip /><Legend />
          <Bar dataKey="approved" fill={CHART_COLORS[1]} /><Bar dataKey="rejected" fill={CHART_COLORS[0]} /></BarChart></ResponsiveContainer>
      </Panel>

      <Panel title="Team activity log">
        <ul className="divide-y">{activity.slice(0, 30).map((a) => (
          <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
            <div className="min-w-0"><div className="truncate font-medium">{a.itemTitle}</div><div className="truncate text-sm text-muted-foreground">{a.who} · {ago(a.at)}{a.reason ? ` · ${a.reason}` : ""}</div></div>
            <span className={cn("rounded-full px-2.5 py-0.5 text-sm font-medium", ACTION[a.action].cls)}>{ACTION[a.action].label}</span>
          </li>))}</ul>
      </Panel>
    </div>
  );
}
