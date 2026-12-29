import { dayLog, today, uid, type DayLog, type ImpactState, type Task } from "./impact-store";

export type RoutineSub = "breath" | "plan" | "focus" | "meals";
export type Destination = { tab: "home" | "routine" | "vision" | "gratitude" | "unwind" | "insights"; sub?: RoutineSub };
export type BalanceItem = { id: string; label: string; done: boolean; to: Destination };
export type Suggestion = { title: string; detail: string; cta: string; to: Destination };
export type GoalStep = { goalId: string; goal: string; area: string; step: string; milestone?: string; deadline?: string; planned: boolean };

/** More open tasks than this in one day gets a gentle "what can wait?" nudge. */
export const COMFORTABLE_TASKS = 5;
export const FOCUS_AREAS = ["Study", "Career", "Health", "Mind", "Balance"] as const;

const isActive = (log: DayLog | undefined) => Boolean(log && (log.focusMin > 0 || log.tasksDone > 0 || log.mood || log.routine));

/** Days shown up in the last seven. A missed day lowers the count by one; it never resets it. */
export function activeDaysThisWeek(s: ImpactState, now = new Date()): number {
  let count = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    if (isActive(s.days[today(d)])) count++;
  }
  return count;
}

export function openTasksToday(s: ImpactState, d = today()): Task[] {
  return s.tasks.filter((t) => t.date === d && !t.done && !t.unplanned).sort((a, b) => b.stars - a.stars);
}

/** Productivity and well-being each get three equally weighted signals. */
export function dayBalance(s: ImpactState, d = today()): { doing: BalanceItem[]; being: BalanceItem[] } {
  const log = dayLog(s, d);
  const isToday = s.priority.date === d;
  const noted = s.gratitude.some((g) => g.date === d) || Boolean(s.reflection[d]?.trim());
  return {
    doing: [
      { id: "priority", label: "Finish your #1 priority", done: isToday && s.priority.done, to: { tab: "home" } },
      { id: "task", label: "Complete a planned task", done: s.tasks.some((t) => t.done && t.date === d), to: { tab: "routine", sub: "plan" } },
      { id: "focus", label: "Do one focus sprint", done: log.focusMin > 0, to: { tab: "routine", sub: "focus" } },
    ],
    being: [
      { id: "energy", label: "Check in with your energy", done: Boolean(log.mood), to: { tab: "home" } },
      { id: "breath", label: "Take a calm breath", done: Boolean(log.routine), to: { tab: "routine", sub: "breath" } },
      { id: "good", label: "Note something good", done: noted, to: { tab: "gratitude" } },
    ],
  };
}

export function balanceNote(doing: number, being: number): string {
  if (doing === 0 && being === 0) return "Start anywhere. One small thing is enough.";
  if (doing - being >= 2) return "You've been getting things done. A small pause would balance the day.";
  if (being - doing >= 2) return "You've looked after yourself. One small step forward would round out the day.";
  return "Doing and being are in step today.";
}

/** One suggested next step, shaped by time of day, energy and what is already done. */
export function suggestNext(s: ImpactState, hour: number, d = today()): Suggestion {
  const log = dayLog(s, d);
  const evening = hour >= 19 || hour < 5;
  const open = openTasksToday(s, d);
  const lowEnergy = log.mood !== undefined && log.mood <= 2;
  if (evening && !s.reflection[d]?.trim()) return { title: "Close the day gently", detail: "A few lines of reflection help tomorrow start lighter.", cta: "Open Unwind", to: { tab: "unwind" } };
  if (lowEnergy && !log.routine) return { title: "Go gentle first", detail: "Your energy is low. Two minutes of slow breathing before anything else.", cta: "Breathe for 2 minutes", to: { tab: "routine", sub: "breath" } };
  if (hour < 12 && !log.routine) return { title: "Arrive before you start", detail: "A short breath settles the mind for the morning.", cta: "Start with a breath", to: { tab: "routine", sub: "breath" } };
  if (!s.priority.text) return { title: "Choose your one thing", detail: "Pick the single task that would make today feel like a win.", cta: "Set my priority", to: { tab: "home" } };
  if (!s.priority.done && log.focusMin === 0) return { title: "Give your priority one sprint", detail: `Protected time for: ${s.priority.text}`, cta: "Start a focus sprint", to: { tab: "routine", sub: "focus" } };
  if (!evening && hour >= 17 && !s.gratitude.some((g) => g.date === d)) return { title: "Catch one good moment", detail: "Write down something from today you're glad about.", cta: "Open Gratitude", to: { tab: "gratitude" } };
  const top = open[0];
  if (top) return { title: "Next up", detail: top.text, cta: "Open today's plan", to: { tab: "routine", sub: "plan" } };
  return { title: "You've done enough for now", detail: "Rest is part of the work. Come back when you're ready.", cta: "Unwind", to: { tab: "unwind" } };
}

/** The next concrete step for each goal: its tiny action, else its first open milestone. */
export function goalNextSteps(s: ImpactState, d = today()): GoalStep[] {
  return s.goals.flatMap((g) => {
    const milestone = g.milestones.find((m) => !m.done && m.t.trim());
    const step = g.next.trim() || milestone?.t.trim() || "";
    if (!step) return [];
    const item: GoalStep = { goalId: g.id, goal: g.title, area: g.area, step, planned: s.tasks.some((t) => t.date === d && t.text.trim().toLowerCase() === step.toLowerCase()) };
    if (milestone && milestone.t.trim() !== step) item.milestone = milestone.t.trim();
    if (milestone?.deadline) item.deadline = milestone.deadline;
    return [item];
  }).sort((a, b) => Number(b.area === s.focus) - Number(a.area === s.focus) || (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"));
}

/** Puts a goal step on today's list once; repeated taps never duplicate it. */
export function planGoalStep(s: ImpactState, step: string, d = today()): ImpactState {
  const text = step.trim();
  if (!text || s.tasks.some((t) => t.date === d && t.text.trim().toLowerCase() === text.toLowerCase())) return s;
  return { ...s, tasks: [...s.tasks, { id: uid(), text, stars: 3, done: false, date: d }] };
}
