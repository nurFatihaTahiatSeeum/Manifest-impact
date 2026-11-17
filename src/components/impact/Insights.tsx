import { useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { Lock } from "lucide-react";
import { Card, Label, Tap } from "./ui";
import { type ImpactState, today } from "@/lib/impact-store";

export function Insights({ s, onPro }: { s: ImpactState; onPro: () => void }) {
  const [range, setRange] = useState<7 | 30>(7);
  const days = Array.from({ length: range }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (range - 1 - i)); const k = today(d); const l = s.days[k];
    return { k: range === 7 ? d.toLocaleDateString(undefined, { weekday: "narrow" }) : String(d.getDate()), focus: l?.focusMin ?? 0, tasks: l?.tasksDone ?? 0, mood: l?.mood ?? 0, routine: !!l?.routine }; });
  const dist: Record<string, number> = {};
  days.forEach((_, i) => { const d = new Date(); d.setDate(d.getDate() - (range - 1 - i)); s.days[today(d)]?.distractions.forEach((x) => (dist[x] = (dist[x] ?? 0) + 1)); });
  const distArr = Object.entries(dist).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const avg = (a: typeof days) => { const m = a.filter((d) => d.mood); return m.length ? (m.reduce((x, d) => x + d.mood, 0) / m.length).toFixed(1) : "—"; };
  const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--foreground)" }, cursor: { fill: "var(--secondary)" } };
  const locked = range === 30 && !s.pro;

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between pt-2">
        <h2 className="text-3xl font-extrabold tracking-tight">Insights</h2>
        <div className="flex gap-1 rounded-full bg-secondary p-1">
          {([7, 30] as const).map((r) => <button key={r} onClick={() => setRange(r)} className={`rounded-full px-3 py-1 font-mono text-xs ${range === r ? "bg-ember text-primary-foreground" : "text-muted-foreground"}`}>{r}d</button>)}
        </div>
      </div>
      {locked ? (
        <Card className="text-center">
          <Lock className="mx-auto h-6 w-6 text-primary" />
          <p className="mt-2 font-semibold">30‑day trends are a Pro feature</p>
          <Tap className="mt-4" onClick={onPro}>Unlock ImpAct Pro</Tap>
        </Card>
      ) : (
        <>
          {([["Focus minutes", "focus", "var(--primary)"], ["Tasks completed", "tasks", "var(--accent)"]] as const).map(([t, k, c]) => (
            <Card key={k}>
              <div className="flex justify-between"><Label>{t}</Label><span className="font-mono text-sm">{days.reduce((a, d) => a + d[k], 0)}</span></div>
              <div className="h-40"><ResponsiveContainer><BarChart data={days}><XAxis dataKey="k" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} /><Tooltip {...tip} /><Bar dataKey={k} fill={c} radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
            </Card>
          ))}
          <Card>
            <Label>Top distractions</Label>
            {distArr.length ? distArr.map(([n, v]) => (
              <div key={n} className="mb-2"><div className="flex justify-between text-xs"><span>{n}</span><span className="font-mono">{v}×</span></div>
                <div className="h-2 rounded-full bg-secondary"><div className="h-full rounded-full bg-coral" style={{ width: `${(v / (distArr[0]?.[1] ?? 1)) * 100}%` }} /></div></div>
            )) : <p className="text-sm text-muted-foreground">Log distractions during focus sprints to see patterns.</p>}
          </Card>
          <Card>
            <Label>Mood vs morning routine</Label>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-accent/10 p-4"><p className="font-mono text-3xl text-accent">{avg(days.filter((d) => d.routine))}</p><p className="text-xs text-muted-foreground">avg mood · with routine</p></div>
              <div className="rounded-xl bg-secondary p-4"><p className="font-mono text-3xl">{avg(days.filter((d) => !d.routine))}</p><p className="text-xs text-muted-foreground">avg mood · without</p></div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
