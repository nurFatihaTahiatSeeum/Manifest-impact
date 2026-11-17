import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Star, Trash2, Play, Pause, RotateCcw, ImagePlus, Plus } from "lucide-react";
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
  useEffect(() => {
    if (!run) return;
    const t = setInterval(() => setLeft((l) => {
      const n = Math.max(0, l - 1);
      const mins = Math.floor((TOTAL - n) / 60);
      if (mins > counted.current) { const d = mins - counted.current; counted.current = mins; set((x) => patchDay(x, { focusMin: dayLog(x).focusMin + d })); }
      if (n === 0) setRun(false);
      return n;
    }), 1000);
    return () => clearInterval(t);
  }, [run, set, TOTAL]);
  const r = 88, c = 2 * Math.PI * r, pct = 1 - left / TOTAL;
  return (
    <Card>
      <Label>25‑min focus sprint</Label>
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
          <Tap v="ghost" onClick={() => { setRun(false); setLeft(TOTAL); counted.current = 0; }}><RotateCcw className="h-4 w-4" /></Tap>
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
    </Card>
  );
}

function Tasks({ s, set }: { s: ImpactState; set: Set }) {
  const [t, setT] = useState(""); const [stars, setStars] = useState<1 | 2 | 3>(2);
  const list = [...s.tasks].sort((a, b) => Number(a.done) - Number(b.done) || b.stars - a.stars);
  return (
    <Card>
      <Label>Task planner</Label>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; set((x) => ({ ...x, tasks: [...x.tasks, { id: uid(), text: t.trim(), stars, done: false, date: today() }] })); setT(""); }}>
        <input className={inputCls} value={t} onChange={(e) => setT(e.target.value)} placeholder="Add a task…" />
        <Tap type="submit" className="px-3"><Plus className="h-4 w-4" /></Tap>
      </form>
      <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">Significance:
        {[1, 2, 3].map((n) => <button key={n} type="button" onClick={() => setStars(n as 1 | 2 | 3)}><Star className={`h-4 w-4 ${n <= stars ? "fill-primary text-primary" : ""}`} /></button>)}
      </div>
      <ul className="mt-3 space-y-2">
        {list.map((k) => (
          <motion.li layout key={k.id} className="flex items-center gap-3 rounded-xl bg-secondary/60 px-3 py-2.5">
            <button aria-label="toggle" onClick={() => set((x) => patchDay({ ...x, tasks: x.tasks.map((y) => (y.id === k.id ? { ...y, done: !y.done } : y)) }, { tasksDone: Math.max(0, dayLog(x).tasksDone + (k.done ? -1 : 1)) }))}
              className={`h-5 w-5 shrink-0 rounded-full border-2 ${k.done ? "border-accent bg-accent" : "border-muted-foreground"}`} />
            <span className={`flex-1 text-sm ${k.done ? "text-muted-foreground line-through" : ""}`}>{k.text}</span>
            <span className="text-xs text-primary">{"★".repeat(k.stars)}</span>
            <button aria-label="delete" onClick={() => set((x) => ({ ...x, tasks: x.tasks.filter((y) => y.id !== k.id) }))}><Trash2 className="h-4 w-4 text-muted-foreground" /></button>
          </motion.li>
        ))}
        {!list.length && <p className="text-sm text-muted-foreground">Unfinished tasks roll over to tomorrow automatically.</p>}
      </ul>
    </Card>
  );
}

function GratitudeJ({ s, set }: { s: ImpactState; set: Set }) {
  const [t, setT] = useState(""); const [photo, setPhoto] = useState<string>();
  const onFile = (f?: File) => {
    if (!f) return;
    const img = new Image(); const url = URL.createObjectURL(f);
    img.onload = () => { const cv = document.createElement("canvas"); const sc = 480 / Math.max(img.width, img.height); cv.width = img.width * sc; cv.height = img.height * sc; cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height); setPhoto(cv.toDataURL("image/jpeg", 0.7)); };
    img.src = url;
  };
  return (
    <Card>
      <Label>Gratitude</Label>
      <div className="flex gap-2">
        <input className={inputCls} value={t} onChange={(e) => setT(e.target.value)} placeholder="Today I'm grateful for…" />
        <label className="flex cursor-pointer items-center rounded-xl bg-secondary px-3"><ImagePlus className="h-4 w-4" /><input type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} /></label>
      </div>
      {photo && <img src={photo} alt="preview" className="mt-2 h-20 rounded-lg object-cover" />}
      <Tap className="mt-3 w-full" disabled={!t.trim()} onClick={() => { set((x) => ({ ...x, gratitude: [{ id: uid(), text: t.trim(), photo, date: today() }, ...x.gratitude] })); setT(""); setPhoto(undefined); }}>Save moment</Tap>
      <div className="mt-4 flex snap-x gap-3 overflow-x-auto pb-1">
        {s.gratitude.slice(0, 12).map((g) => (
          <div key={g.id} className="w-40 shrink-0 snap-start overflow-hidden rounded-xl bg-secondary">
            {g.photo && <img src={g.photo} alt="" className="h-24 w-full object-cover" />}
            <p className="p-3 text-xs">{g.text}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Fuel({ s, set }: { s: ImpactState; set: Set }) {
  const [q, setQ] = useState(""); const [err, setErr] = useState("");
  const meals = s.meals.filter((m) => m.date === today());
  const tot = meals.reduce((a, m) => ({ kcal: a.kcal + m.kcal, p: a.p + m.p, c: a.c + m.c, f: a.f + m.f }), { kcal: 0, p: 0, c: 0, f: 0 });
  const goals = { kcal: 2000, p: 75, c: 250, f: 65 };
  return (
    <Card>
      <Label>Quick fuel</Label>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const r = estimate(q); if (!r) return setErr("Try: rice, dal, biryani, roti, tea, samosa…"); setErr(""); setQ(""); set((x) => ({ ...x, meals: [...x.meals, { id: uid(), name: r.name, kcal: r.kcal, p: r.p, c: r.c, f: r.f, date: today() }] })); }}>
        <input className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. 2 roti, 1 dal" />
        <Tap type="submit" className="px-3"><Plus className="h-4 w-4" /></Tap>
      </form>
      {err && <p className="mt-2 text-xs text-coral">{err}</p>}
      <p className="mt-4 font-mono text-3xl font-semibold">{tot.kcal}<span className="text-sm text-muted-foreground"> / {goals.kcal} kcal</span></p>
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

export function Routine({ s, set }: { s: ImpactState; set: Set }) {
  const log = dayLog(s);
  return (
    <div className="space-y-4">
      <h2 className="pt-2 text-3xl font-extrabold tracking-tight">Routine</h2>
      <Breath />
      <Tap v={log.routine ? "lime" : "ghost"} className="w-full" onClick={() => set((x) => patchDay(x, { routine: !log.routine }))}>
        {log.routine ? "✓ Morning routine done" : "Mark morning routine done"}
      </Tap>
      <Sprint s={s} set={set} />
      <Tasks s={s} set={set} />
      <GratitudeJ s={s} set={set} />
      <Fuel s={s} set={set} />
    </div>
  );
}
