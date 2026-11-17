import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { Flame, Lock, Check, Sparkles } from "lucide-react";
import { Card, Label, Tap, inputCls } from "./ui";
import { type ImpactState, dayLog, patchDay, streak } from "@/lib/impact-store";

const MOODS: [string, string, number][] = [
  ["Energized", "⚡", 5], ["Happy", "😀", 5], ["Calm", "😌", 4], ["Meh", "😶", 3],
  ["Tired", "😫", 2], ["Stressed", "🤯", 2], ["Sad", "😔", 1],
];
const IDS = [
  "I take one meaningful step at a time.",
  "I learn without needing to be perfect.",
  "My worth isn't measured by my output.",
  "I can be ambitious and still rest.",
  "I build habits that support the life I want.",
  "Today, my attention goes to what matters.",
  "Small actions, done daily, change a life.",
];

export function Home({ s, set }: { s: ImpactState; set: (f: (s: ImpactState) => ImpactState) => void }) {
  const h = new Date().getHours();
  const greet = h < 5 ? "Still up" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const st = streak(s);
  const log = dayLog(s);
  const [draft, setDraft] = useState("");
  const [moodOpen, setMoodOpen] = useState(false);
  const id = IDS[new Date().getDate() % IDS.length];

  const complete = () => {
    confetti({ particleCount: 140, spread: 80, origin: { y: 0.6 }, colors: ["#f4a63a", "#ff7a59", "#c6f45a", "#fff3dc"] });
    set((x) => patchDay({ ...x, priority: { ...x.priority, done: true } }, { tasksDone: dayLog(x).tasksDone + 1 }));
  };

  return (
    <div className="space-y-4">
      <header className="flex items-start justify-between pt-2">
        <div>
          <p className="font-mono text-xs text-muted-foreground">
            {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            {greet},<br />
            <span className="text-ember">{s.name || "operator"}.</span>
          </h1>
        </div>
        <motion.div
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ repeat: Infinity, duration: 2.4 }}
          className="flex items-center gap-1.5 rounded-full bg-ember px-3 py-1.5 font-mono text-sm font-semibold text-primary-foreground shadow-glow"
        >
          <Flame className="h-4 w-4" /> {st}
        </motion.div>
      </header>

      <div className="relative">
        <button onClick={() => setMoodOpen(!moodOpen)} className="glass flex w-full items-center justify-between rounded-full px-5 py-3 text-sm">
          <span className="text-muted-foreground">How's your energy?</span>
          <span className="font-semibold">{log.moodLabel ? `${MOODS.find((m) => m[0] === log.moodLabel)?.[1]} ${log.moodLabel}` : "Check in →"}</span>
        </button>
        <AnimatePresence>
          {moodOpen && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div className="flex flex-wrap gap-2 pt-3">
                {MOODS.map(([l, e, v]) => (
                  <Tap key={l} v={log.moodLabel === l ? "lime" : "soft"} onClick={() => { set((x) => patchDay(x, { mood: v, moodLabel: l })); setMoodOpen(false); }}>
                    {e} {l}
                  </Tap>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Card className="relative overflow-hidden">
        <div className="absolute inset-0 bg-glow opacity-80" />
        <div className="relative">
          <Label>Today's identity</Label>
          <p className="text-xl font-bold leading-snug">"{id}"</p>
        </div>
      </Card>

      <Card className={s.priority.done ? "border-accent/50" : ""}>
        <div className="flex items-center justify-between">
          <Label>Non‑negotiable #1</Label>
          <Lock className="h-4 w-4 text-primary" />
        </div>
        {!s.priority.text ? (
          <form onSubmit={(e) => { e.preventDefault(); if (draft.trim()) set((x) => ({ ...x, priority: { ...x.priority, text: draft.trim() } })); }} className="space-y-3">
            <input className={inputCls} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="The one thing that makes today a win…" />
            <Tap type="submit" className="w-full"><Lock className="h-4 w-4" /> Lock it in</Tap>
          </form>
        ) : (
          <div className="space-y-4">
            <p className={`text-lg font-semibold ${s.priority.done ? "text-muted-foreground line-through" : ""}`}>{s.priority.text}</p>
            {s.priority.done ? (
              <p className="flex items-center gap-2 font-semibold text-accent"><Sparkles className="h-4 w-4" /> Done. Everything else is a bonus.</p>
            ) : (
              <Tap v="lime" className="w-full" onClick={complete}><Check className="h-4 w-4" /> Mark complete</Tap>
            )}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-3 gap-3">
        {[["Focus", `${log.focusMin}m`], ["Done", log.tasksDone], ["Open", s.tasks.filter((t) => !t.done).length]].map(([k, v]) => (
          <div key={k as string} className="glass p-4 text-center">
            <p className="font-mono text-2xl font-semibold">{v}</p>
            <p className="text-xs text-muted-foreground">{k}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
