import type { Goal } from "./impact-store";

export function editVisionGoal(goals: Goal[], id: string, draft: Omit<Goal, "id">): Goal[] {
  if (!draft.title.trim()) return goals;
  return goals.map((goal) => goal.id === id ? {
    ...goal, ...draft, title: draft.title.trim(), scene: draft.scene.trim(), next: draft.next.trim(),
    milestones: draft.milestones.filter((m) => m.t.trim()).map((m) => ({ ...m, t: m.t.trim() })),
  } : goal);
}