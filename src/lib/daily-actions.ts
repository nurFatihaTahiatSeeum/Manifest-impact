import { dayLog, patchDay, today, type ImpactState, type Meal } from "./impact-store";

export function updatePriority(state: ImpactState, text: string, done = false): ImpactState {
  const clean = text.trim();
  const completed = Boolean(clean) && done;
  return patchDay({ ...state, priority: { ...state.priority, text: clean, done: completed } }, {
    tasksDone: Math.max(0, dayLog(state).tasksDone + Number(completed) - Number(state.priority.done)),
  });
}

export function editMeal(meals: Meal[], id: string, draft: Omit<Meal, "id" | "date">): Meal[] {
  if (!draft.name.trim() || [draft.kcal, draft.p, draft.c, draft.f].some((value) => !Number.isFinite(value) || value < 0)) return meals;
  return meals.map((meal) => meal.id === id ? { ...meal, ...draft, name: draft.name.trim() } : meal);
}

export function breathingPhase(elapsed: number): "in" | "out" {
  return elapsed % 10 < 4 ? "in" : "out";
}
export function toggleTask(state: ImpactState, id: string, d = today()): ImpactState {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return state;
  return patchDay({ ...state, tasks: state.tasks.map((item) => (item.id === id ? { ...item, done: !item.done, date: d } : item)) }, {
    tasksDone: Math.max(0, dayLog(state).tasksDone + (task.done ? -1 : 1)),
  });
}
