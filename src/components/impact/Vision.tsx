import { lazy, Suspense, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Plus, Trash2, ArrowRight } from "lucide-react";
import { Card, Label, Tap, inputCls } from "./ui";
import { type ImpactState, uid } from "@/lib/impact-store";

const VisionBoard = lazy(() => import("./VisionBoard").then((module) => ({ default: module.VisionBoard })));

const AREAS = ["Career", "Study", "Health", "Money", "Mind", "Relationships", "Creative"];

export function Vision({ s, set }: { s: ImpactState; set: (f: (s: ImpactState) => ImpactState) => void }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"board" | "goals">("board");
  const [f, setF] = useState({ title: "", area: "Career", scene: "", next: "", ms: "" });
  const save = () => {
    if (!f.title.trim()) return;
    set((x) => ({ ...x, goals: [...x.goals, { id: uid(), title: f.title, area: f.area, scene: f.scene, next: f.next, milestones: f.ms.split(",").map((t) => t.trim()).filter(Boolean).map((t) => ({ t, done: false })) }] }));
    setF({ title: "", area: "Career", scene: "", next: "", ms: "" }); setOpen(false);
  };
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between pt-2">
        <div><p className="font-mono text-xs text-muted-foreground">Your bigger picture</p><h2 className="text-3xl font-extrabold tracking-tight">Vision</h2></div>
        {view === "goals" && <Tap onClick={() => setOpen(!open)}><Plus className="h-4 w-4" /> Goal</Tap>}
      </div>
      <div role="tablist" aria-label="Vision views" className="flex gap-1 rounded-full border border-border bg-secondary/50 p-1">
        {([ ["board", "Vision board"], ["goals", "90-day goals"] ] as const).map(([id, label]) => <Tap key={id} role="tab" aria-selected={view === id} v={view === id ? "lime" : "soft"} className="flex-1 text-xs" onClick={() => setView(id)}>{label}</Tap>)}
      </div>
      {view === "board" && <ClientOnly fallback={<div className="h-[560px] animate-pulse bg-secondary/30" />}><Suspense fallback={<div className="h-[560px] animate-pulse bg-secondary/30" />}><VisionBoard s={s} set={set} /></Suspense></ClientOnly>}
      {view === "goals" && <>
      {open && (
        <Card className="space-y-3">
          <input className={inputCls} placeholder="Goal title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <div className="flex flex-wrap gap-2">{AREAS.map((a) => <Tap key={a} v={f.area === a ? "lime" : "soft"} className="px-3 py-1.5 text-xs" onClick={() => setF({ ...f, area: a })}>{a}</Tap>)}</div>
          <textarea className={inputCls} rows={2} placeholder="Picture the moment you've achieved it…" value={f.scene} onChange={(e) => setF({ ...f, scene: e.target.value })} />
          <input className={inputCls} placeholder="Next tiny action" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} />
          <input className={inputCls} placeholder="Milestones, comma separated" value={f.ms} onChange={(e) => setF({ ...f, ms: e.target.value })} />
          <Tap className="w-full" onClick={save}>Add to blueprint</Tap>
        </Card>
      )}
      {s.goals.map((g) => {
        const done = g.milestones.filter((m) => m.done).length; const pct = g.milestones.length ? (done / g.milestones.length) * 100 : 0;
        return (
          <Card key={g.id}>
            <div className="flex items-start justify-between">
              <span className="rounded-full bg-accent/15 px-2.5 py-1 font-mono text-[11px] text-accent">{g.area}</span>
              <button aria-label="delete goal" onClick={() => set((x) => ({ ...x, goals: x.goals.filter((y) => y.id !== g.id) }))}><Trash2 className="h-4 w-4 text-muted-foreground" /></button>
            </div>
            <h3 className="mt-3 text-xl font-bold">{g.title}</h3>
            {g.scene && <p className="mt-2 text-sm italic text-muted-foreground">"{g.scene}"</p>}
            {g.next && <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-primary"><ArrowRight className="h-4 w-4" /> {g.next}</p>}
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-secondary"><motion.div className="h-full bg-ember" animate={{ width: `${pct}%` }} /></div>
            <Label>{done}/{g.milestones.length} milestones</Label>
            <ul className="space-y-1.5">
              {g.milestones.map((m, i) => (
                <li key={i}><button className="flex items-center gap-2 text-sm" onClick={() => set((x) => ({ ...x, goals: x.goals.map((y) => y.id === g.id ? { ...y, milestones: y.milestones.map((z, j) => j === i ? { ...z, done: !z.done } : z) } : y) }))}>
                  <span className={`h-4 w-4 rounded border-2 ${m.done ? "border-accent bg-accent" : "border-muted-foreground"}`} />
                  <span className={m.done ? "text-muted-foreground line-through" : ""}>{m.t}</span>
                </button></li>
              ))}
            </ul>
          </Card>
        );
      })}
      </>}
    </div>
  );
}
