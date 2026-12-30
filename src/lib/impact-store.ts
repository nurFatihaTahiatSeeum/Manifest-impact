import { useCallback, useEffect, useState } from "react";

export type Task = { id: string; text: string; stars: 1 | 2 | 3; done: boolean; date: string; unplanned?: boolean };
export type Meal = { id: string; name: string; kcal: number; p: number; c: number; f: number; date: string };
export type FinanceEntry = { id: string; kind: "income" | "expense"; label: string; amount: number; date: string; starred?: boolean; gratitudeId?: string };
export type Goal = { id: string; title: string; area: string; scene: string; next: string; milestones: { t: string; done: boolean; deadline?: string }[] };
export type DayLog = { mood?: number; moodLabel?: string; routine?: boolean; focusMin: number; tasksDone: number; distractions: string[] };
export type Gratitude = { id: string; text: string; photo?: string | undefined; date: string; title?: string | undefined; photos?: string[] | undefined; theme?: number | undefined; journal?: "daily" | "life" };
export type VisionTile = { id: string; position: { x: number; y: number }; data: { title: string; text: string; photo?: string; tone: "primary" | "accent" | "sky" | "coral"; doneBy?: string } };
export type Story = { id: string; title: string; text: string; date: string };
export type VisionStroke = { id: string; points: number[][]; tone: "primary" | "sky" | "coral" };
export type VisionBoardState = { nodes: VisionTile[]; edges: { id: string; source: string; target: string }[]; strokes?: VisionStroke[] };

export type ImpactState = {
  name: string;
  priority: { text: string; done: boolean; date: string };
  tasks: Task[];
  meals: Meal[];
  finances: FinanceEntry[];
  goals: Goal[];
  gratitude: Gratitude[];
  visionBoard?: VisionBoardState;
  stories?: Story[];
  days: Record<string, DayLog>;
  reflection: Record<string, string>;
  pro: boolean;
  licenseCode?: string;
  kcalGoal?: number;
  /** Life area chosen in the welcome step; orders goal steps on Home. */
  focus?: string;
  forceNight: boolean | null;
  identity?: { text: string; source?: string | undefined; date: string };
};

export const today = (d = new Date()) => d.toISOString().slice(0, 10);
export const uid = () => Math.random().toString(36).slice(2, 10);

const initial = (): ImpactState => ({
  name: "",
  priority: { text: "", done: false, date: today() },
  tasks: [],
  meals: [],
  finances: [],
  goals: [
    {
      id: uid(),
      title: "Ship my first portfolio project",
      area: "Career",
      scene: "I open my laptop, the site is live, and recruiters are replying.",
      next: "Sketch the homepage in 20 minutes",
      milestones: [
        { t: "Pick the project idea", done: true },
        { t: "Build the MVP", done: false },
        { t: "Share it publicly", done: false },
      ],
    },
  ],
  gratitude: [],
  days: {},
  reflection: {},
  pro: false,
  forceNight: null,
});

const KEY = "impact-os-v2";
let mem: ImpactState | null = null;
const subs = new Set<(s: ImpactState) => void>();

function load(): ImpactState {
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(KEY);
    mem = raw ? { ...initial(), ...JSON.parse(raw) } : initial();
  } catch {
    mem = initial();
  }
  mem = rollover(mem ?? initial());
  const state = mem;
  return state;
}

/** New day: reset priority, keep unfinished tasks "on hold" with their original date,
 * and turn each past day's completed tasks into a dated "Little wins" Beautiful life entry. */
export function rollover(state: ImpactState, t = today()): ImpactState {
  const next = { ...state };
  next.gratitude = state.gratitude.map((entry) =>
    (entry.journal ?? "daily") === "daily" && entry.date < t
      ? { ...entry, journal: "life" as const }
      : entry,
  );
  if (next.priority.date !== t) next.priority = { text: "", done: false, date: t };
  const old = next.tasks.filter((x) => x.done && x.date < t);
  if (old.length) {
    const byDate = new Map<string, Task[]>();
    old.forEach((x) => byDate.set(x.date, [...(byDate.get(x.date) ?? []), x]));
    const wins: Gratitude[] = [...byDate].map(([date, items]) => ({ id: uid(), date, journal: "life", theme: 1, title: `Little wins · ${date}`, text: items.map((i) => `✓ ${i.text}`).join("\n") }));
    next.gratitude = [...wins, ...next.gratitude];
    next.tasks = next.tasks.filter((x) => !(x.done && x.date < t));
  }
  return next;
}

export function setImpact(fn: (s: ImpactState) => ImpactState) {
  mem = fn(load());
  localStorage.setItem(KEY, JSON.stringify(mem));
  const state = mem;
  subs.forEach((s) => s(state));
}

export function getImpact() { return load(); }
export function subscribeImpact(fn: (s: ImpactState) => void) { subs.add(fn); return () => { subs.delete(fn); }; }

export function useImpact() {
  const [s, setS] = useState<ImpactState | null>(null);
  useEffect(() => {
    setS(load());
    subs.add(setS);
    const checkDay = () => {
      const state = load();
      const date = today();
      if (state.priority.date !== date || state.tasks.some((task) => task.done && task.date < date) || state.gratitude.some((entry) => (entry.journal ?? "daily") === "daily" && entry.date < date)) {
        setImpact((current) => rollover(current, date));
      }
    };
    checkDay();
    const timer = window.setInterval(checkDay, 60_000);
    window.addEventListener("focus", checkDay);
    return () => {
      subs.delete(setS);
      window.clearInterval(timer);
      window.removeEventListener("focus", checkDay);
    };
  }, []);
  const update = useCallback(setImpact, []);
  return [s, update] as const;
}

export function dayLog(s: ImpactState, d = today()): DayLog {
  return s.days[d] ?? { focusMin: 0, tasksDone: 0, distractions: [] };
}
export function patchDay(s: ImpactState, p: Partial<DayLog>, d = today()): ImpactState {
  return { ...s, days: { ...s.days, [d]: { ...dayLog(s, d), ...p } } };
}
export function streak(s: ImpactState) {
  let n = 0;
  const d = new Date();
  for (;;) {
    const l = s.days[today(d)];
    const active = l && (l.focusMin > 0 || l.tasksDone > 0 || l.mood || l.routine);
    if (!active) {
      if (n === 0 && today(d) === today()) { d.setDate(d.getDate() - 1); continue; }
      break;
    }
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
export function isNightHour(h = new Date().getHours()) {
  return h >= 19 || h < 5;
}
