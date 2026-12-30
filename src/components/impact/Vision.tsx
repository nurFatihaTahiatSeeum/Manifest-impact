import { lazy, Suspense, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Plus, Trash2, ArrowRight, Pencil, X, CalendarDays } from "lucide-react";
import { Card, Label, Tap, inputCls } from "./ui";
import { type ImpactState, type Goal, uid } from "@/lib/impact-store";
import { editVisionGoal } from "@/lib/vision-goals";
import { GoalTimeline } from "./GoalTimeline";

const VisionBoard = lazy(() => import("./VisionBoard").then((module) => ({ default: module.VisionBoard })));

const AREAS = ["Career", "Study", "Health", "Money", "Mind", "Relationships", "Creative"];

export function Vision({ s, set }: { s: ImpactState; set: (f: (s: ImpactState) => ImpactState) => void }) {
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [milestones, setMilestones] = useState<Goal["milestones"]>([]);
  const [view, setView] = useState<"board" | "goals" | "timeline">("board");
  const [f, setF] = useState({ title: "", area: "Career", scene: "", next: "", ms: "" });
  const save = () => {
    if (!f.title.trim()) return;
    const draft = { title: f.title.trim(), area: f.area, scene: f.scene, next: f.next, milestones: milestones.filter((m) => m.t.trim()).map((m) => ({ ...m, t: m.t.trim() })) };
    set((x) => ({ ...x, goals: editId ? editVisionGoal(x.goals, editId, draft) : [...x.goals, { id: uid(), ...draft }] }));
    setF({ title: "", area: "Career", scene: "", next: "", ms: "" }); setOpen(false);
    setEditId(null);
  };
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between pt-2">
        <div><p className="font-mono text-xs text-muted-foreground">Your bigger picture</p><h2 className="text-3xl font-extrabold tracking-tight">Vision Board</h2></div>
        {view === "goals" && <Tap onClick={() => { setEditId(null); setF({ title: "", area: "Career", scene: "", next: "", ms: "" }); setMilestones([{ t: "", done: false }]); setOpen(!open); }}>{open ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{open ? "Cancel" : "Goal"}</Tap>}
      </div>
      <div role="tablist" aria-label="Vision views" className="flex gap-1 rounded-full border border-border bg-secondary/50 p-1">
        {([ ["board", "Vision board"], ["goals", "90-day goals"], ["timeline", "Timeline"] ] as const).map(([id, label]) => <Tap key={id} role="tab" aria-selected={view === id} v={view === id ? "lime" : "soft"} className="flex-1 text-xs" onClick={() => setView(id)}>{label}</Tap>)}
      </div>
      {view === "board" && <ClientOnly fallback={<div className="h-[560px] animate-pulse bg-secondary/30" />}><Suspense fallback={<div className="h-[560px] animate-pulse bg-secondary/30" />}><VisionBoard s={s} set={set} /></Suspense></ClientOnly>}
      {view === "timeline" && <GoalTimeline s={s} set={set} />}
      {view === "goals" && <>
      {open && (
        <Card className="space-y-3">
          {editId && <h3 className="text-lg font-bold">Edit 90-day goal</h3>}
          <input aria-label="Goal title" className={inputCls} placeholder="Goal title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <div className="flex flex-wrap gap-2">{AREAS.map((a) => <Tap key={a} v={f.area === a ? "lime" : "soft"} className="px-3 py-1.5 text-xs" onClick={() => setF({ ...f, area: a })}>{a}</Tap>)}</div>
          <textarea aria-label="Goal vision" className={inputCls} rows={2} placeholder="Picture the moment you've achieved it…" value={f.scene} onChange={(e) => setF({ ...f, scene: e.target.value })} />
          <input aria-label="Next tiny action" className={inputCls} placeholder="Next tiny action" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} />
          <div className="space-y-3"><Label>Milestones</Label>{milestones.map((m, i) => <div key={i} className="space-y-2 border-b border-border pb-3">
            <div className="flex items-center gap-2"><input type="checkbox" aria-label={`Milestone ${i + 1} complete`} checked={m.done} onChange={(e) => setMilestones((items) => items.map((item, j) => j === i ? { ...item, done: e.target.checked } : item))} /><input aria-label={`Milestone ${i + 1}`} className={inputCls} placeholder="Milestone" value={m.t} onChange={(e) => setMilestones((items) => items.map((item, j) => j === i ? { ...item, t: e.target.value } : item))} /><Tap v="ghost" aria-label={`Remove milestone ${i + 1}`} title="Remove milestone" className="shrink-0 p-2" onClick={() => setMilestones((items) => items.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Tap></div>
            <label className="block text-xs text-muted-foreground">Deadline (optional)<input type="date" aria-label={`Milestone ${i + 1} deadline`} className={`${inputCls} mt-1 min-w-0 [color-scheme:dark]`} value={m.deadline ?? ""} onChange={(e) => setMilestones((items) => items.map((item, j) => { if (j !== i) return item; const { deadline: _deadline, ...rest } = item; return e.target.value ? { ...rest, deadline: e.target.value } : rest; }))} /></label>
          </div>)}<Tap v="soft" onClick={() => setMilestones((items) => [...items, { t: "", done: false }])}><Plus className="h-4 w-4" /> Milestone</Tap></div>
          <Tap className="w-full" disabled={!f.title.trim()} onClick={save}>{editId ? "Save changes" : "Add to blueprint"}</Tap>
        </Card>
      )}
      {s.goals.map((g) => {
        const done = g.milestones.filter((m) => m.done).length; const pct = g.milestones.length ? (done / g.milestones.length) * 100 : 0;
        return (
          <Card key={g.id}>
            <div className="flex items-start justify-between">
              <span className="rounded-full bg-accent/15 px-2.5 py-1 font-mono text-[11px] text-accent">{g.area}</span>
              <div className="flex gap-1"><Tap v="soft" aria-label={`Edit ${g.title}`} title="Edit goal" className="p-2" onClick={() => { setEditId(g.id); setF({ title: g.title, area: g.area, scene: g.scene, next: g.next, ms: "" }); setMilestones(g.milestones.map((m) => ({ ...m }))); setOpen(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}><Pencil className="h-4 w-4" /></Tap><Tap v="ghost" aria-label="delete goal" title="Delete goal" className="p-2" onClick={() => set((x) => ({ ...x, goals: x.goals.filter((y) => y.id !== g.id) }))}><Trash2 className="h-4 w-4 text-muted-foreground" /></Tap></div>
            </div>
            <h3 className="mt-3 text-xl font-bold">{g.title}</h3>
            {g.scene && <p className="mt-2 text-sm italic text-muted-foreground">"{g.scene}"</p>}
            {g.next && <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-primary"><ArrowRight className="h-4 w-4" /> {g.next}</p>}
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-secondary"><motion.div className="h-full bg-ember" animate={{ width: `${pct}%` }} /></div>
            <Label>{done}/{g.milestones.length} milestones</Label>
            <ul className="space-y-1.5">
              {g.milestones.map((m, i) => (
                <li key={i}><Tap v="ghost" aria-pressed={m.done} className="w-full justify-start rounded-lg border-0 px-0 py-1 text-left text-sm font-normal" onClick={() => set((x) => ({ ...x, goals: x.goals.map((y) => y.id === g.id ? { ...y, milestones: y.milestones.map((z, j) => j === i ? { ...z, done: !z.done } : z) } : y) }))}>
                  <span className={`h-4 w-4 shrink-0 rounded border-2 ${m.done ? "border-accent bg-accent" : "border-muted-foreground"}`} />
                  <span className="min-w-0"><span className={`block break-words ${m.done ? "text-muted-foreground line-through" : ""}`}>{m.t}</span>{m.deadline && <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><CalendarDays className="h-3 w-3 shrink-0" /><time dateTime={m.deadline}>{new Date(`${m.deadline}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</time></span>}</span>
                </Tap></li>
              ))}
            </ul>
          </Card>
        );
      })}
      </>}
    </div>
  );
}
