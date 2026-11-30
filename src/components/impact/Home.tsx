import { useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { Flame, Lock, Check, Sparkles, Shuffle, Pencil, X, Trash2, Undo2 } from "lucide-react";
import { Card, Label, Tap, inputCls } from "./ui";
import { type ImpactState, dayLog, patchDay, streak, today } from "@/lib/impact-store";

import { updatePriority } from "@/lib/daily-actions";

const MOODS: [string, string, number][] = [
  ["Energized", "⚡", 5], ["Happy", "😀", 5], ["Calm", "😌", 4], ["Meh", "😶", 3],
  ["Tired", "😫", 2], ["Stressed", "🤯", 2], ["Sad", "😔", 1],
];
const PEP: Record<string, string> = {
  Energized: "Hold on tight — you'll ace it today! 🚀",
  Happy: "Love that energy. Ride it into your #1 priority! ✨",
  Calm: "Calm minds do great work. Steady and focused. 🌿",
  Meh: "Meh is fine. One small step and momentum follows. 👣",
  Tired: "Go gentle. Do the one thing, then rest guilt‑free. 🛌",
  Stressed: "Breathe. One task at a time — you've got this. 🫶",
  Sad: "Be kind to yourself today. Small wins still count. 💛",
};
const QUOTES: [string, string][] = [
  ["You do not rise to the level of your goals. You fall to the level of your systems.", "Atomic Habits — James Clear"],
  ["Every action you take is a vote for the type of person you wish to become.", "Atomic Habits — James Clear"],
  ["Habits are the compound interest of self‑improvement.", "Atomic Habits — James Clear"],
  ["The rich don't work for money. They make money work for them.", "Rich Dad Poor Dad — Robert Kiyosaki"],
  ["It's not how much money you make, but how much money you keep.", "Rich Dad Poor Dad — Robert Kiyosaki"],
  ["Clarity about what matters provides clarity about what does not.", "Deep Work — Cal Newport"],
  ["Begin with the end in mind.", "The 7 Habits of Highly Effective People — Stephen Covey"],
  ["If you don't prioritize your life, someone else will.", "Essentialism — Greg McKeown"],
  ["What is the ONE thing I can do such that by doing it everything else will be easier or unnecessary?", "The ONE Thing — Gary Keller"],
  ["The obstacle in the path becomes the path.", "The Obstacle Is the Way — Ryan Holiday"],
  ["Whether you think you can, or you think you can't — you're right.", "Henry Ford, via Mindset"],
  ["Lost time is never found again.", "Poor Richard's Almanack — Benjamin Franklin"],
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

export function Home({ s, set, name }: { s: ImpactState; set: (f: (s: ImpactState) => ImpactState) => void; name?: string }) {
  const h = new Date().getHours();
  const greet = h < 5 ? "Still up" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const st = streak(s);
  const log = dayLog(s);
  const [draft, setDraft] = useState("");
  const [editingPriority, setEditingPriority] = useState(false);
  const [moodOpen, setMoodOpen] = useState(false);
  const custom = s.identity?.date === today() ? s.identity : null;
  const id = custom?.text ?? IDS[new Date().getDate() % IDS.length] ?? "";
  const [pep, setPep] = useState<string | null>(null);
  const [editId, setEditId] = useState(false);
  const [idDraft, setIdDraft] = useState("");
  const setIdentity = (text: string, source?: string) => set((x) => ({ ...x, identity: { text, source, date: today() } }));
  const shuffle = () => { const q = QUOTES[Math.floor(Math.random() * QUOTES.length)]; if (q) setIdentity(q[0], q[1]); };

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
            <span className="text-ember">{name || s.name || "friend"}.</span>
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

      <div className="energy-checkin relative">
        <Tap v="soft" aria-expanded={moodOpen} onClick={() => setMoodOpen(!moodOpen)} className="glass flex w-full items-center justify-between rounded-full px-5 py-3 text-sm">
          <span className="text-muted-foreground">How's your energy?</span>
          <span className="font-semibold">{log.moodLabel ? `${MOODS.find((m) => m[0] === log.moodLabel)?.[1]} ${log.moodLabel}` : "Check in →"}</span>
        </Tap>
        <>
          {moodOpen && (
            <motion.div initial={false} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative z-10">
              <div className="flex flex-wrap gap-2 pt-3">
                {MOODS.map(([l, e, v]) => (
                  <Tap key={l} v={log.moodLabel === l ? "lime" : "soft"} onClick={() => { set((x) => patchDay(x, { mood: v, moodLabel: l })); setMoodOpen(false); setPep(PEP[l] ?? null); setTimeout(() => setPep(null), 3500); }}>
                    {e} {l}
                  </Tap>
                ))}
              </div>
            </motion.div>
          )}
        </>
      </div>

      <Card className="relative overflow-hidden">
        <div className="absolute inset-0 bg-glow opacity-80" />
        <div className="relative">
          <div className="flex items-center justify-between">
            <Label>Today's fuel</Label>
            <div className="flex gap-1">
              <button aria-label="Book quote" onClick={shuffle} className="rounded-full bg-secondary p-1.5"><Shuffle className="h-3.5 w-3.5" /></button>
              <button aria-label="Edit fuel" onClick={() => { setIdDraft(id ?? ""); setEditId(!editId); }} className="rounded-full bg-secondary p-1.5">{editId ? <X className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}</button>
            </div>
          </div>
          {editId ? (
            <form onSubmit={(e) => { e.preventDefault(); if (idDraft.trim()) setIdentity(idDraft.trim()); setEditId(false); }} className="mt-2 space-y-2">
              <input className={inputCls} value={idDraft} onChange={(e) => setIdDraft(e.target.value)} placeholder="Who do you choose to be today?" />
              <Tap type="submit" className="w-full">Save fuel</Tap>
            </form>
          ) : (
            <>
              <p className="text-xl font-bold leading-snug">"{id}"</p>
              {custom?.source && <p className="mt-2 font-mono text-xs text-muted-foreground">— {custom.source}</p>}
            </>
          )}
        </div>
      </Card>

      <Card className={s.priority.done ? "border-accent/50" : ""}>
        <div className="flex items-center justify-between">
          <Label>Non‑negotiable #1</Label>
          <div className="flex gap-1">
            {s.priority.text && <>
              <Tap v="ghost" aria-label="Edit priority" title="Edit priority" className="p-1.5" onClick={() => { setDraft(s.priority.text); setEditingPriority(true); }}><Pencil className="h-4 w-4" /></Tap>
              <Tap v="ghost" aria-label="Delete priority" title="Delete priority" className="p-1.5" onClick={() => { if (window.confirm("Delete today's priority?")) { set((state) => updatePriority(state, "")); setEditingPriority(false); setDraft(""); } }}><Trash2 className="h-4 w-4" /></Tap>
            </>}
            <Lock className="h-4 w-4 self-center text-primary" />
          </div>
        </div>
        {!s.priority.text || editingPriority ? (
          <form onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { set((x) => updatePriority(x, draft)); setEditingPriority(false); } }} className="space-y-3">
            <input aria-label="Today's priority" className={inputCls} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="The one thing that makes today a win…" />
            <Tap type="submit" disabled={!draft.trim()} className="w-full"><Lock className="h-4 w-4" /> {editingPriority ? "Save priority" : "Lock it in"}</Tap>
            {editingPriority && <Tap v="ghost" onClick={() => setEditingPriority(false)}>Cancel</Tap>}
          </form>
        ) : (
          <div className="space-y-4">
            <p className={`text-lg font-semibold ${s.priority.done ? "text-muted-foreground line-through" : ""}`}>{s.priority.text}</p>
            {s.priority.done ? (
              <div className="space-y-2"><p className="flex items-center gap-2 font-semibold text-accent"><Sparkles className="h-4 w-4" /> Done. Everything else is a bonus.</p><Tap v="ghost" onClick={() => set((state) => updatePriority(state, state.priority.text))}><Undo2 className="h-4 w-4" /> Undo completion</Tap></div>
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
      <section aria-label="Your gentle game plan" className="home-rhythm glass p-5">
        <div className="flex items-center justify-between gap-3"><Label>Your gentle game plan</Label><span className="font-mono text-[10px] uppercase tracking-wider text-primary">4 small wins</span></div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ["01", "Arrive", "Take a 2-minute breath"],
            ["02", "Choose", s.priority.done ? "Priority complete ✓" : "Finish your #1 priority"],
            ["03", "Focus", log.focusMin > 0 ? `${log.focusMin} focused minutes ✓` : "Start one focused sprint"],
            ["04", "Remember", "Save one little win tonight"],
          ].map(([number, title, detail]) => (
            <div key={number} className="rounded-2xl bg-secondary/55 p-3.5">
              <p className="font-mono text-[10px] font-semibold text-primary">{number}</p>
              <p className="mt-1.5 text-sm font-bold">{title}</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{detail}</p>
            </div>
          ))}
        </div>
      </section>
      <>
        {pep && (
          <motion.div initial={{ opacity: 0, y: 40, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 40 }} onClick={() => setPep(null)}
            className="fixed inset-x-4 bottom-28 z-50 mx-auto max-w-sm rounded-2xl bg-ember p-4 text-center font-semibold text-primary-foreground shadow-glow">
            {pep}
          </motion.div>
        )}
      </>
    </div>
  );
}
