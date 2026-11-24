import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { Star, Trash2, Play, Pause, RotateCcw, Plus, Target, X, ListPlus } from "lucide-react";
import { Card, Label, Tap, inputCls } from "./ui";
import { type ImpactState, dayLog, patchDay, today, uid } from "@/lib/impact-store";
import { estimate } from "@/lib/food";

type Set = (f: (s: ImpactState) => ImpactState) => void;

function Breath() {
  const [on, setOn] = useState(false);
  const [phase, setPhase] = useState<"in" | "out">("in");
  useEffect(() => {
    if (!on) return;
    setPhase("in");
    let p: "in" | "out" = "in";
    let t: ReturnType<typeof setTimeout>;
    const loop = () => { t = setTimeout(() => { p = p === "in" ? "out" : "in"; setPhase(p); loop(); }, p === "in" ? 4000 : 6000); };
    loop();
    return () => clearTimeout(t);
  }, [on]);
  return (
    <Card className="flex flex-col items-center">
      <Label>Breathe · 4 in / 6 out</Label>
      <div className="relative my-4 flex h-52 w-52 items-center justify-center">
        <motion.div
          className="absolute inset-0 rounded-full bg-ember opacity-30 blur-2xl"
          animate={{ scale: on ? (phase === "in" ? 1.15 : 0.6) : 0.7 }}
          transition={{ duration: phase === "in" ? 4 : 6, ease: "easeInOut" }}
        />
        <motion.button
          onClick={() => setOn(!on)}
          className="relative flex h-36 w-36 items-center justify-center rounded-full bg-ember font-bold text-primary-foreground shadow-glow"
          animate={{ scale: on ? (phase === "in" ? 1.3 : 0.85) : 1 }}
          transition={{ duration: on ? (phase === "in" ? 4 : 6) : 0.4, ease: "easeInOut" }}
        >
          {on ? (phase === "in" ? "Breathe in" : "Let go") : "Tap to start"}
        </motion.button>
      </div>
    </Card>
  );
}

const RADAR = ["Phone", "Social media", "Notifications", "Noise", "Hunger", "Overthinking"];
function Sprint({ s, set }: { s: ImpactState; set: Set }) {
  const TOTAL = 25 * 60;
  const [left, setLeft] = useState(TOTAL);
  const [run, setRun] = useState(false);
  const [prog, setProg] = useState(0);
  const counted = useRef(0);
  const log = dayLog(s);
  const [goal, setGoal] = useState("");
  const [notes, setNotes] = useState<{ id: string; text: string }[]>([]);
  const [note, setNote] = useState("");
  const [ended, setEnded] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [made, setMade] = useState<string | null>(null);
  const addToTodo = (items: { id: string; text: string }[]) => {
    if (!items.length) return;
    set((x) => ({ ...x, tasks: [...x.tasks, ...items.map((n) => ({ id: uid(), text: n.text, stars: 2 as const, done: false, date: today() }))] }));
    setNotes((l) => l.filter((n) => !items.some((i) => i.id === n.id)));
  };
  const reset = () => { setRun(false); setLeft(TOTAL); counted.current = 0; setEnded(false); setMade(null); };
  const another = () => { reset(); setGoal(""); setShowEnd(false); };
  useEffect(() => {
    if (!run) return;
    const t = setInterval(() => setLeft((l) => {
      const n = Math.max(0, l - 1);
      const mins = Math.floor((TOTAL - n) / 60);
      if (mins > counted.current) { const d = mins - counted.current; counted.current = mins; set((x) => patchDay(x, { focusMin: dayLog(x).focusMin + d })); }
      if (n === 0) { setRun(false); setEnded(true); setShowEnd(true); confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } }); }
      return n;
    }), 1000);
    return () => clearInterval(t);
  }, [run, set, TOTAL]);
  const r = 88, c = 2 * Math.PI * r, pct = 1 - left / TOTAL;
  return (
    <Card>
      <Label>25‑min focus sprint</Label>
      <div className="mb-4 rounded-2xl border border-border bg-secondary/40 p-3">
        <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-primary"><Target className="h-3.5 w-3.5" /> Sprint goal</p>
        <input className={inputCls} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="What will you finish in these 25 minutes?" />
      </div>
      <div className="flex flex-col items-center">
        <div className="relative h-56 w-56">
          <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
            <circle cx="100" cy="100" r={r} className="fill-none stroke-secondary" strokeWidth="10" />
            <motion.circle cx="100" cy="100" r={r} className="fill-none stroke-primary" strokeWidth="10" strokeLinecap="round"
              strokeDasharray={c} animate={{ strokeDashoffset: c * (1 - pct) }} transition={{ duration: 0.8 }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-5xl font-semibold">{String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}</span>
            <span className="text-xs text-muted-foreground">{run ? "deep work" : "ready"}</span>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <Tap onClick={() => setRun(!run)}>{run ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{run ? "Pause" : "Start"}</Tap>
          <Tap v="ghost" onClick={reset}><RotateCcw className="h-4 w-4" /></Tap>
        </div>
      </div>
      <div className="mt-5">
        <div className="mb-1 flex justify-between text-xs"><span className="text-muted-foreground">Task progress</span><span className="font-mono">{prog}%</span></div>
        <input type="range" min={0} max={100} value={prog} onChange={(e) => setProg(+e.target.value)} className="w-full accent-primary" />
      </div>
      <div className="mt-4">
        <p className="mb-2 text-xs text-muted-foreground">Distraction radar — tap what pulled you away</p>
        <div className="flex flex-wrap gap-2">
          {RADAR.map((d) => {
            const on = log.distractions.includes(d);
            return <Tap key={d} v={on ? "lime" : "soft"} className="px-3 py-1.5 text-xs"
              onClick={() => set((x) => { const l = dayLog(x).distractions; return patchDay(x, { distractions: on ? l.filter((y) => y !== d) : [...l, d] }); })}>{d}</Tap>;
          })}
        </div>
      </div>
      <div className="mt-4">
        <p className="mb-2 text-xs text-muted-foreground">Just remembered something? Park it here and keep focusing</p>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; setNotes((l) => [...l, { id: uid(), text: note.trim() }]); setNote(""); }}>
          <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Reply to Sara's email" />
          <Tap type="submit" className="px-3" aria-label="Park task"><Plus className="h-4 w-4" /></Tap>
        </form>
        <ul className="mt-2 space-y-1.5">
          {notes.map((n) => (
            <li key={n.id} className="flex items-center gap-2 rounded-xl bg-secondary/60 px-3 py-2 text-sm">
              <span className="flex-1">{n.text}</span>
              {ended && <button className="text-xs font-semibold text-accent" onClick={() => addToTodo([n])}>Add to to-do</button>}
              <button aria-label="Remove" onClick={() => setNotes((l) => l.filter((y) => y.id !== n.id))}><X className="h-4 w-4 text-muted-foreground" /></button>
            </li>
          ))}
        </ul>
        {ended && notes.length > 0 && <Tap v="lime" className="mt-2 w-full" onClick={() => addToTodo(notes)}><ListPlus className="h-4 w-4" /> Add all to to-do</Tap>}
      </div>
      <AnimatePresence>
        {showEnd && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-4 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="glass w-full max-w-sm rounded-3xl p-6 text-center" initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9 }}>
              <p className="text-4xl">🎉</p>
              <h3 className="mt-2 text-2xl font-extrabold">Sprint complete!</h3>
              <p className="mt-1 text-sm text-muted-foreground">25 minutes of real focus. That's how big things get built.</p>
              {goal && <p className="mt-3 rounded-xl bg-secondary/60 px-3 py-2 text-sm">"{goal}"</p>}
              <p className="mt-4 text-sm font-semibold">Did you make it?</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {["Crushed it! 🚀", "Made progress 💪"].map((m) => <Tap key={m} v={made === m ? "lime" : "soft"} className="text-xs" onClick={() => setMade(m)}>{m}</Tap>)}
              </div>
              {made && <p className="mt-2 text-xs text-accent">{made.startsWith("Crushed") ? "Amazing — you showed up and delivered!" : "Every step counts. Keep the momentum!"}</p>}
              {notes.length > 0 && <Tap v="ghost" className="mt-3 w-full text-xs" onClick={() => addToTodo(notes)}><ListPlus className="h-4 w-4" /> Add {notes.length} parked task{notes.length > 1 ? "s" : ""} to to-do</Tap>}
              <div className="mt-4 flex gap-2">
                <Tap className="flex-1" onClick={another}>Go for another sprint</Tap>
                <Tap v="ghost" onClick={() => setShowEnd(false)}>Done</Tap>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

function Tasks({ s, set }: { s: ImpactState; set: Set }) {
  const [t, setT] = useState(""); const [stars, setStars] = useState<1 | 2 | 3>(2);
  const [extra, setExtra] = useState(""); const [party, setParty] = useState(false);
  const d = today();
  const planned = s.tasks.filter((k) => k.date === d && !k.unplanned);
  const todo = planned.filter((k) => !k.done).sort((a, b) => b.stars - a.stars);
  const held = s.tasks.filter((k) => !k.done && k.date < d);
  const done = s.tasks.filter((k) => k.done && k.date === d);
  const pct = planned.length ? Math.round(((planned.length - todo.length) / planned.length) * 100) : 0;
  const toggle = (id: string) => {
    const k = s.tasks.find((y) => y.id === id); if (!k) return;
    const left = planned.filter((y) => !y.done && y.id !== id).length;
    set((x) => patchDay({ ...x, tasks: x.tasks.map((y) => (y.id === id ? { ...y, done: !y.done, date: d } : y)) }, { tasksDone: Math.max(0, dayLog(x).tasksDone + (k.done ? -1 : 1)) }));
    if (!k.done) {
      confetti({ particleCount: 40, spread: 50, origin: { y: 0.7 } });
      if (left === 0 && planned.some((y) => y.id === id)) { setParty(true); confetti({ particleCount: 220, spread: 120, origin: { y: 0.5 } }); }
    }
  };
  const del = (id: string) => set((x) => ({ ...x, tasks: x.tasks.filter((y) => y.id !== id) }));
  const Row = ({ k, children }: { k: ImpactState["tasks"][number]; children?: ReactNode }) => (
    <motion.li layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 rounded-xl bg-secondary/60 px-3 py-2.5">
      <button aria-label={`toggle ${k.text}`} onClick={() => toggle(k.id)} className={`h-5 w-5 shrink-0 rounded-full border-2 ${k.done ? "border-accent bg-accent" : "border-muted-foreground"}`} />
      <span className={`min-w-0 flex-1 break-words text-sm ${k.done ? "text-muted-foreground line-through" : ""}`}>{k.text}</span>
      {children}
      <span className="text-xs text-primary">{"★".repeat(k.stars)}</span>
      <button aria-label={`delete ${k.text}`} onClick={() => del(k.id)}><Trash2 className="h-4 w-4 text-muted-foreground" /></button>
    </motion.li>
  );
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-end justify-between"><Label>Today's plan</Label><span className="font-mono text-xs text-muted-foreground">{planned.length - todo.length}/{planned.length} done</span></div>
        <div className="mb-4 h-2 overflow-hidden rounded-full bg-secondary"><motion.div className="h-full bg-ember" animate={{ width: `${pct}%` }} /></div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; set((x) => ({ ...x, tasks: [...x.tasks, { id: uid(), text: t.trim(), stars, done: false, date: d }] })); setT(""); }}>
          <input aria-label="New task" className={inputCls} value={t} onChange={(e) => setT(e.target.value)} placeholder="Add a task…" />
          <Tap type="submit" aria-label="Add task" className="px-3"><Plus className="h-4 w-4" /></Tap>
        </form>
        <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">Significance:
          {[1, 2, 3].map((n) => <button key={n} type="button" aria-label={`${n} stars`} onClick={() => setStars(n as 1 | 2 | 3)}><Star className={`h-4 w-4 ${n <= stars ? "fill-primary text-primary" : ""}`} /></button>)}
        </div>
        <ul className="mt-3 space-y-2">
          {todo.map((k) => <Row key={k.id} k={k} />)}
          {!todo.length && <p className="text-sm text-muted-foreground">{planned.length ? "Everything planned is done. Legend. 🏆" : "Plan your day — one task at a time."}</p>}
        </ul>
      </Card>
      {held.length > 0 && <Card>
        <Label>On hold · from earlier days</Label>
        <ul className="space-y-2">{held.map((k) => <Row key={k.id} k={k}><Tap v="soft" className="shrink-0 px-2.5 py-1 text-xs" onClick={() => set((x) => ({ ...x, tasks: x.tasks.map((y) => y.id === k.id ? { ...y, date: d } : y) }))}><ListPlus className="h-3.5 w-3.5" /> Add to to-do</Tap></Row>)}</ul>
      </Card>}
      <Card>
        <Label>Have done ✓</Label>
        <ul className="space-y-2">
          {done.map((k) => <Row key={k.id} k={k}>{k.unplanned && <span className="rounded-full bg-accent/15 px-2 py-0.5 font-mono text-[10px] text-accent">bonus</span>}</Row>)}
          {!done.length && <p className="text-sm text-muted-foreground">Your wins land here. They become a Beautiful life memory at the end of the day.</p>}
        </ul>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!extra.trim()) return; set((x) => patchDay({ ...x, tasks: [...x.tasks, { id: uid(), text: extra.trim(), stars: 1, done: true, date: d, unplanned: true }] }, { tasksDone: dayLog(x).tasksDone + 1 })); setExtra(""); confetti({ particleCount: 50, spread: 60, origin: { y: 0.8 } }); }}>
          <input aria-label="Task completed without a plan" className={inputCls} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Tasks you completed without a plan…" />
          <Tap type="submit" v="lime" aria-label="Add completed task" className="px-3"><Plus className="h-4 w-4" /></Tap>
        </form>
      </Card>
      <AnimatePresence>{party && <motion.div role="dialog" aria-label="All tasks done" className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-6 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setParty(false)}>
        <motion.div initial={{ scale: 0.7, rotate: -4 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="glass max-w-sm space-y-3 p-7 text-center" onClick={(e) => e.stopPropagation()}>
          <p className="text-6xl">🏆</p>
          <h3 className="text-2xl font-extrabold">Plan conquered!</h3>
          <p className="text-muted-foreground">Every task you planned today is done. That's what showing up looks like.</p>
          <Tap className="w-full" onClick={() => setParty(false)}>Keep the streak alive</Tap>
        </motion.div>
      </motion.div>}</AnimatePresence>
    </div>
  );
}

function Fuel({ s, set }: { s: ImpactState; set: Set }) {
  const [q, setQ] = useState(""); const [err, setErr] = useState("");
  const meals = s.meals.filter((m) => m.date === today());
  const tot = meals.reduce((a, m) => ({ kcal: a.kcal + m.kcal, p: a.p + m.p, c: a.c + m.c, f: a.f + m.f }), { kcal: 0, p: 0, c: 0, f: 0 });
  const goals = { kcal: s.kcalGoal ?? 2000, p: 75, c: 250, f: 65 };
  return (
    <Card>
      <Label>Quick fuel</Label>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const r = estimate(q); if (!r) return setErr("Try: rice, dal, biryani, roti, tea, samosa…"); setErr(""); setQ(""); set((x) => ({ ...x, meals: [...x.meals, { id: uid(), name: r.name, kcal: r.kcal, p: r.p, c: r.c, f: r.f, date: today() }] })); }}>
        <input className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. 2 roti, 1 dal" />
        <Tap type="submit" className="px-3"><Plus className="h-4 w-4" /></Tap>
      </form>
      {err && <p className="mt-2 text-xs text-coral">{err}</p>}
      <p className="mt-4 font-mono text-3xl font-semibold">{tot.kcal}<span className="text-sm text-muted-foreground"> / {goals.kcal} kcal</span></p>
      <label className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">Daily calorie goal
        <input type="number" min={800} max={6000} step={50} aria-label="Daily calorie goal" className={`${inputCls} w-28 py-1.5`} value={goals.kcal} onChange={(e) => { const n = Math.round(+e.target.value); if (n > 0) set((x) => ({ ...x, kcalGoal: n })); }} /> kcal
      </label>
      <div className="mt-3 space-y-2">
        {([["Protein", "p", "bg-accent"], ["Carbs", "c", "bg-primary"], ["Fat", "f", "bg-coral"]] as const).map(([l, k, cls]) => (
          <div key={k}>
            <div className="flex justify-between text-xs"><span>{l}</span><span className="font-mono">{tot[k].toFixed(0)}g</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary"><motion.div className={`h-full ${cls}`} animate={{ width: `${Math.min(100, (tot[k] / goals[k]) * 100)}%` }} /></div>
          </div>
        ))}
      </div>
      <ul className="mt-3 space-y-1 text-sm">
        {meals.map((m) => <li key={m.id} className="flex justify-between text-muted-foreground"><span>{m.name}</span><span className="font-mono">{m.kcal}</span></li>)}
      </ul>
    </Card>
  );
}

const SUB = [
  { id: "breath", label: "Breath" },
  { id: "plan", label: "Plan" },
  { id: "focus", label: "Focus" },
  { id: "meals", label: "Meals" },
] as const;

export function Routine({ s, set }: { s: ImpactState; set: Set }) {
  const log = dayLog(s);
  const [sub, setSub] = useState<(typeof SUB)[number]["id"]>("breath");
  return (
    <div className="space-y-4">
      <h2 className="pt-2 text-3xl font-extrabold tracking-tight">Routine</h2>
      <div className="flex gap-1 rounded-full border border-border bg-secondary/50 p-1">
        {SUB.map((t) => (
          <button key={t.id} onClick={() => setSub(t.id)} className="relative flex-1 rounded-full py-2 text-xs font-semibold">
            {sub === t.id && <motion.span layoutId="subpill" className="absolute inset-0 rounded-full bg-accent" transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
            <span className={`relative ${sub === t.id ? "text-accent-foreground" : "text-muted-foreground"}`}>{t.label}</span>
          </button>
        ))}
      </div>
      {sub === "breath" && (<>
        <Breath />
        <Tap v={log.routine ? "lime" : "ghost"} className="w-full" onClick={() => set((x) => patchDay(x, { routine: !log.routine }))}>
          {log.routine ? "✓ Morning routine done" : "Mark morning routine done"}
        </Tap>
      </>)}
      {sub === "plan" && <Tasks s={s} set={set} />}
      {sub === "focus" && <Sprint s={s} set={set} />}
      {sub === "meals" && <Fuel s={s} set={set} />}
    </div>
  );
}
