import { useState } from "react";
import { CalendarDays, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { Card, Label, Tap } from "./ui";
import { type ImpactState, today } from "@/lib/impact-store";

type Set = (f: (s: ImpactState) => ImpactState) => void;
const DAY = 86400000;
const toMs = (d: string) => new Date(`${d}T00:00:00`).getTime();
const fmt = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "2-digit" });

type Item = { gid: string; goal: string; area: string; i: number; t: string; done: boolean; start: string; end?: string | undefined };

export function GoalTimeline({ s, set }: { s: ImpactState; set: Set }) {
  const [view, setView] = useState<"gantt" | "board">("gantt");
  const t = today();
  const items: Item[] = s.goals.flatMap((g) => {
    let prev = t;
    return g.milestones.map((m, i) => {
      const start = m.deadline && m.deadline < prev ? m.deadline : prev;
      if (m.deadline) prev = m.deadline;
      return { gid: g.id, goal: g.title, area: g.area, i, t: m.t, done: m.done, start, end: m.deadline };
    });
  });
  const toggle = (it: Item) => set((x) => ({ ...x, goals: x.goals.map((g) => g.id === it.gid ? { ...g, milestones: g.milestones.map((m, j) => j === it.i ? { ...m, done: !m.done } : m) } : g) }));
  const dated = items.filter((i) => i.end);
  const min = Math.min(toMs(t) - 7 * DAY, ...dated.map((i) => toMs(i.start)));
  const max = Math.max(toMs(t) + 30 * DAY, ...dated.map((i) => toMs(i.end!) + 3 * DAY));
  const pos = (d: string) => ((toMs(d) - min) / (max - min)) * 100;
  const weeks = Array.from({ length: 7 }, (_, k) => new Date(min + ((max - min) * k) / 7).toISOString().slice(0, 10));
  const weekEnd = new Date(toMs(t) + 7 * DAY).toISOString().slice(0, 10);
  const buckets = [
    { id: "late", label: "Late", Icon: AlertTriangle, cls: "text-destructive", list: items.filter((i) => !i.done && i.end && i.end < t) },
    { id: "week", label: "This week", Icon: Clock, cls: "text-primary", list: items.filter((i) => !i.done && i.end && i.end >= t && i.end <= weekEnd) },
    { id: "later", label: "Later / no date", Icon: CalendarDays, cls: "text-muted-foreground", list: items.filter((i) => !i.done && (!i.end || i.end > weekEnd)) },
    { id: "done", label: "Completed", Icon: CheckCircle2, cls: "text-accent", list: items.filter((i) => i.done) },
  ];
  const total = items.length, doneN = buckets[3]!.list.length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["Milestones", total], ["Completed", doneN], ["Late", buckets[0]!.list.length], ["This week", buckets[1]!.list.length]].map(([l, n]) => <Card key={l} className="p-4"><p className="text-3xl font-extrabold">{n}</p><p className="text-xs text-muted-foreground">{l}</p></Card>)}
      </div>
      <div className="flex gap-1 rounded-full border border-border bg-secondary/50 p-1">
        {([["gantt", "Gantt chart"], ["board", "Board"]] as const).map(([id, label]) => <Tap key={id} v={view === id ? "lime" : "soft"} aria-pressed={view === id} className="flex-1 text-xs" onClick={() => setView(id)}>{label}</Tap>)}
      </div>
      {!total && <Card><p className="text-sm text-muted-foreground">Add 90-day goals with milestone deadlines to see them on your timeline.</p></Card>}
      {view === "gantt" && total > 0 && <Card className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="relative ml-40 h-6 border-b border-border text-[10px] text-muted-foreground">
            {weeks.map((w) => <span key={w} className="absolute font-mono" style={{ left: `${pos(w)}%` }}>{fmt(w)}</span>)}
          </div>
          <div className="relative">
            <div className="pointer-events-none absolute bottom-0 top-0 z-10 w-0.5 bg-coral" style={{ left: `calc(10rem + (100% - 10rem) * ${pos(t) / 100})` }} title="Today" />
            {s.goals.map((g) => <div key={g.id} className="border-b border-border/50 py-2">
              <p className="mb-1 truncate text-sm font-bold">{g.title} <span className="font-mono text-[10px] text-accent">{g.area}</span></p>
              {items.filter((i) => i.gid === g.id).map((it) => <div key={it.i} className="flex h-8 items-center">
                <button className={`w-40 shrink-0 truncate pr-2 text-left text-xs ${it.done ? "text-muted-foreground line-through" : ""}`} onClick={() => toggle(it)} title="Toggle done">{it.t}</button>
                <div className="relative h-full flex-1">
                  {it.end ? <div className={`absolute top-1.5 h-5 rounded-md px-2 text-[10px] font-semibold leading-5 text-primary-foreground ${it.done ? "bg-accent" : it.end < t ? "bg-destructive" : "bg-ember"}`} style={{ left: `${pos(it.start)}%`, width: `max(${pos(it.end) - pos(it.start)}%, 1.5rem)` }} title={`${fmt(it.start)} → ${fmt(it.end)}`}><span className="truncate">{fmt(it.end)}</span></div>
                    : <span className="absolute top-2 text-[10px] text-muted-foreground">No deadline</span>}
                </div>
              </div>)}
            </div>)}
          </div>
        </div>
      </Card>}
      {view === "board" && total > 0 && <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {buckets.map(({ id, label, Icon, cls, list }) => <Card key={id} className="p-4">
          <Label><span className={`inline-flex items-center gap-1 ${cls}`}><Icon className="h-3.5 w-3.5" />{label} · {list.length}</span></Label>
          <ul className="space-y-2">{list.map((it) => <li key={`${it.gid}-${it.i}`}><button onClick={() => toggle(it)} className="w-full rounded-lg bg-secondary/60 p-3 text-left">
            <p className={`text-sm font-semibold ${it.done ? "line-through opacity-60" : ""}`}>{it.t}</p>
            <p className="mt-1 truncate text-[11px] text-muted-foreground">{it.goal}{it.end ? ` · ${fmt(it.end)}` : ""}</p>
          </button></li>)}</ul>
        </Card>)}
      </div>}
    </div>
  );
}
