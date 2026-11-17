import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, ArrowRight } from "lucide-react";
import { Card, Label, Tap, inputCls } from "./ui";
import { GratitudeJournal } from "./Gratitude";
import { type ImpactState, uid } from "@/lib/impact-store";

const AREAS = ["Career", "Study", "Health", "Money", "Mind", "Relationships", "Creative"];

export function Vision({ s, set }: { s: ImpactState; set: (f: (s: ImpactState) => ImpactState) => void }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", area: "Career", scene: "", next: "", ms: "" });
  const save = () => {
    if (!f.title.trim()) return;
    set((x) => ({ ...x, goals: [...x.goals, { id: uid(), title: f.title, area: f.area, scene: f.scene, next: f.next, milestones: f.ms.split(",").map((t) => t.trim()).filter(Boolean).map((t) => ({ t, done: false })) }] }));
    setF({ title: "", area: "Career", scene: "", next: "", ms: "" }); setOpen(false);
  };
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between pt-2">
        <div><p className="font-mono text-xs text-muted-foreground">90‑day blueprint</p><h2 className="text-3xl font-extrabold tracking-tight">Vision</h2></div>
        <Tap onClick={() => setOpen(!open)}><Plus className="h-4 w-4" /> Goal</Tap>
      </div>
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
      <GratitudeJournal s={s} set={set} />
    </div>
  );
}
