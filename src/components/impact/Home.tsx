import { useRef, useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { Leaf, Lock, Check, Sparkles, Shuffle, Pencil, X, Trash2, Undo2, ArrowRight, Compass, ListPlus, Target, CalendarDays } from "lucide-react";
import { Card, Label, Tap, inputCls } from "./ui";
import { type ImpactState, dayLog, patchDay, today } from "@/lib/impact-store";
import { toggleTask, updatePriority } from "@/lib/daily-actions";
import { activeDaysThisWeek, balanceNote, COMFORTABLE_TASKS, dayBalance, FOCUS_AREAS, goalNextSteps, openTasksToday, planGoalStep, suggestNext, type BalanceItem, type Destination } from "@/lib/command-center";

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

export function Home({ s, set, name, go }: { s: ImpactState; set: (f: (s: ImpactState) => ImpactState) => void; name?: string; go: (to: Destination) => void }) {
  const h = new Date().getHours();
  const greet = h < 5 ? "Still up" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const week = activeDaysThisWeek(s);
  const log = dayLog(s);
  const [draft, setDraft] = useState("");
  const [nameDraft, setNameDraft] = useState("");
  const [editingPriority, setEditingPriority] = useState(false);
  const [moodOpen, setMoodOpen] = useState(false);
  const priorityInput = useRef<HTMLInputElement>(null);
  const custom = s.identity?.date === today() ? s.identity : null;
  const id = custom?.text ?? IDS[new Date().getDate() % IDS.length] ?? "";
  const [pep, setPep] = useState<string | null>(null);
  const [editId, setEditId] = useState(false);
  const [idDraft, setIdDraft] = useState("");
  const setIdentity = (text: string, source?: string) => set((x) => ({ ...x, identity: { text, source, date: today() } }));
  const shuffle = () => { const q = QUOTES[Math.floor(Math.random() * QUOTES.length)]; if (q) setIdentity(q[0], q[1]); };

  const next = suggestNext(s, h);
  const balance = dayBalance(s);
  const doingDone = balance.doing.filter((item) => item.done).length;
  const beingDone = balance.being.filter((item) => item.done).length;
  const open = openTasksToday(s);
  const steps = goalNextSteps(s);
  const act = (to: Destination, itemId?: string) => {
    if (to.tab !== "home") { go(to); return; }
    if (itemId === "energy") { setMoodOpen(true); return; }
    if (s.priority.text) return;
    priorityInput.current?.focus();
  };

  const complete = () => {
    confetti({ particleCount: 140, spread: 80, origin: { y: 0.6 }, colors: ["#f4a63a", "#ff7a59", "#c6f45a", "#fff3dc"] });
    set((x) => patchDay({ ...x, priority: { ...x.priority, done: true } }, { tasksDone: dayLog(x).tasksDone + 1 }));
  };

  const balanceList = ({ title, hint, items, done }: { title: string; hint: string; items: BalanceItem[]; done: number }) => (
    <div key={title} className="min-w-0">
      <div className="flex items-baseline justify-between gap-2"><p className="text-sm font-bold">{title}</p><p className="font-mono text-xs text-muted-foreground">{done} of {items.length}</p></div>
      <p className="text-xs text-muted-foreground">{hint}</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label={`${title} progress`} aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={done}><div className="h-full rounded-full bg-ember transition-all" style={{ width: `${(done / items.length) * 100}%` }} /></div>
      <ul className="mt-3 space-y-1.5">
        {items.map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => act(item.to, item.id)} className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm hover:bg-secondary">
              <span aria-hidden="true" className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${item.done ? "border-accent bg-accent text-accent-foreground" : "border-muted-foreground"}`}>{item.done && <Check className="h-3 w-3" />}</span>
              <span className={`min-w-0 ${item.done ? "text-muted-foreground line-through" : ""}`}>{item.label}</span>
              <span className="sr-only">{item.done ? "(done)" : "(not yet)"}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="space-y-4">
      <header className="flex items-start justify-between gap-3 pt-2">
        <div className="min-w-0">
          <p className="font-mono text-xs text-muted-foreground">
            {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            {greet},<br />
            <span className="text-ember">{name || s.name || "friend"}.</span>
          </h1>
        </div>
        <div title="Days you showed up in the last 7. Missing a day never resets your progress." className="flex shrink-0 items-center gap-1.5 rounded-full bg-ember px-3 py-1.5 font-mono text-sm font-semibold text-primary-foreground shadow-glow">
          <Leaf aria-hidden="true" className="h-4 w-4" /> <span aria-label={`${week} of the last 7 days active`}>{week}/7 days</span>
        </div>
      </header>

      {!s.focus && (
        <section aria-label="Welcome" className="home-wide glass p-5">
          <Label>Welcome · 10 seconds</Label>
          <h2 className="text-lg font-bold">What matters most to you right now?</h2>
          <p className="mt-1 text-sm text-muted-foreground">ImpAct will bring those goals to the top of your day. You can change this any time by adding goals in Vision Board.</p>
          {!(name || s.name) && <input aria-label="Your first name" className={`${inputCls} mt-3`} value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} placeholder="Your first name (optional)" />}
          <div className="mt-3 flex flex-wrap gap-2">
            {FOCUS_AREAS.map((area) => <Tap key={area} v="soft" onClick={() => set((x) => ({ ...x, focus: area, name: x.name || nameDraft.trim() }))}>{area}</Tap>)}
          </div>
        </section>
      )}

      <div className="energy-checkin relative">
        <Tap v="soft" aria-expanded={moodOpen} onClick={() => setMoodOpen(!moodOpen)} className="glass flex w-full items-center justify-between rounded-full px-5 py-3 text-sm">
          <span className="text-muted-foreground">How's your energy?</span>
          <span className="font-semibold">{log.moodLabel ? `${MOODS.find((m) => m[0] === log.moodLabel)?.[1]} ${log.moodLabel}` : "Check in →"}</span>
        </Tap>
        {moodOpen && (
          <div className="relative z-10 flex flex-wrap gap-2 pt-3">
            {MOODS.map(([l, e, v]) => (
              <Tap key={l} v={log.moodLabel === l ? "lime" : "soft"} onClick={() => { set((x) => patchDay(x, { mood: v, moodLabel: l })); setMoodOpen(false); setPep(PEP[l] ?? null); setTimeout(() => setPep(null), 3500); }}>
                {e} {l}
              </Tap>
            ))}
          </div>
        )}
      </div>

      <section aria-label="Suggested next step" className="home-wide glass grid grid-cols-[minmax(0,1fr)] items-center gap-4 p-5 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/15 text-primary"><Compass aria-hidden="true" className="h-5 w-5" /></span>
          <div className="min-w-0">
            <Label>Right now</Label>
            <p className="text-lg font-bold leading-snug">{next.title}</p>
            <p className="mt-1 break-words text-sm text-muted-foreground">{next.detail}</p>
          </div>
        </div>
        <Tap onClick={() => act(next.to)} className="w-full sm:w-auto">{next.cta} <ArrowRight className="h-4 w-4" /></Tap>
      </section>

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
            <input ref={priorityInput} aria-label="Today's priority" className={inputCls} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="The one thing that makes today a win…" />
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

      <section aria-label="Today in balance" className="glass p-5">
        <Label>Today in balance</Label>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {balanceList({ title: "Doing", hint: "Progress on what matters", items: balance.doing, done: doingDone })}
          {balanceList({ title: "Being", hint: "Looking after yourself", items: balance.being, done: beingDone })}
        </div>
        <p role="status" className="mt-4 border-t border-border pt-3 text-sm text-muted-foreground">{balanceNote(doingDone, beingDone)}</p>
      </section>

      <section aria-label="Today's plan" className="glass p-5">
        <div className="flex items-center justify-between gap-3"><Label>Today's plan</Label><span className="font-mono text-[11px] text-muted-foreground">{open.length} open · {log.tasksDone} done · {log.focusMin}m focus</span></div>
        {open.length ? (
          <ul className="space-y-2">
            {open.slice(0, 4).map((task) => (
              <li key={task.id}>
                <button type="button" aria-label={`Complete ${task.text}`} onClick={() => set((x) => toggleTask(x, task.id))} className="flex w-full items-center gap-3 rounded-xl bg-secondary/60 px-3 py-2.5 text-left text-sm hover:bg-secondary">
                  <span aria-hidden="true" className="h-5 w-5 shrink-0 rounded-full border-2 border-muted-foreground" />
                  <span className="min-w-0 flex-1 break-words">{task.text}</span>
                  <span aria-hidden="true" className="shrink-0 font-mono text-xs text-primary">{"★".repeat(task.stars)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted-foreground">Nothing planned yet. Add two or three tasks — a short list is easier to finish.</p>}
        {open.length > 4 && <p className="mt-2 text-xs text-muted-foreground">+ {open.length - 4} more in your plan</p>}
        {open.length > COMFORTABLE_TASKS && <p role="note" className="mt-3 rounded-xl bg-primary/10 p-3 text-sm">That's a full day. What could wait until tomorrow without any harm?</p>}
        <Tap v="ghost" className="mt-3 w-full" onClick={() => go({ tab: "routine", sub: "plan" })}><ListPlus className="h-4 w-4" /> {open.length ? "Open full plan" : "Plan my day"}</Tap>
      </section>

      <section aria-label="Goals into action" className="home-wide glass p-5">
        <div className="flex items-center justify-between gap-3"><Label>Goals into action</Label><Target aria-hidden="true" className="h-4 w-4 text-primary" /></div>
        {steps.length ? (
          <ul className="grid gap-3 lg:grid-cols-2">
            {steps.slice(0, 4).map((step) => (
              <li key={step.goalId} className="grid grid-cols-[minmax(0,1fr)] items-center gap-3 rounded-2xl bg-secondary/55 p-3.5 sm:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-primary">{step.area} · {step.goal}</p>
                  <p className="mt-1 break-words text-sm font-bold">{step.step}</p>
                  {(step.milestone || step.deadline) && <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">{step.milestone && <span>Toward: {step.milestone}</span>}{step.deadline && <span className="inline-flex items-center gap-1"><CalendarDays aria-hidden="true" className="h-3 w-3" />by {new Date(`${step.deadline}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>}</p>}
                </div>
                {step.planned
                  ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent"><Check aria-hidden="true" className="h-4 w-4" /> On today's list</span>
                  : <Tap v="lime" aria-label={`Add to today: ${step.step}`} className="px-3 py-2 text-xs" onClick={() => set((x) => planGoalStep(x, step.step))}><ListPlus className="h-4 w-4" /> Add to today</Tap>}
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted-foreground">Add a goal with a next tiny action and it will appear here, ready for today.</p>}
        <Tap v="ghost" className="mt-3" onClick={() => go({ tab: "vision" })}>Open Vision Board <ArrowRight className="h-4 w-4" /></Tap>
      </section>

      {pep && (
        <motion.div initial={{ opacity: 0, y: 40, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} onClick={() => setPep(null)}
          className="fixed inset-x-4 bottom-28 z-50 mx-auto max-w-sm rounded-2xl bg-ember p-4 text-center font-semibold text-primary-foreground shadow-glow">
          {pep}
        </motion.div>
      )}
    </div>
  );
}
