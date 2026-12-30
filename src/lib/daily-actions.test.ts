import { describe, expect, it } from "vitest";
import { breathingPhase, editMeal, updatePriority } from "./daily-actions";
import { dayLog, today, type ImpactState } from "./impact-store";

describe("daily controls", () => {
  it("undoes priority completion without removing other wins", () => {
    const state: ImpactState = { name: "", priority: { text: "Read", done: true, date: today() }, tasks: [], meals: [], finances: [], goals: [], gratitude: [], days: { [today()]: { focusMin: 0, tasksDone: 3, distractions: [] } }, reflection: {}, pro: false, forceNight: null };
    const result = updatePriority(state, "Write");
    expect(result.priority).toEqual({ text: "Write", done: false, date: today() });
    expect(dayLog(result).tasksDone).toBe(2);
    expect(dayLog(updatePriority(result, "")).tasksDone).toBe(2);
  });
  it("edits a meal without changing its ID or date", () => {
    const meals = [{ id: "meal", date: "2026-11-30", name: "Rice", kcal: 200, p: 4, c: 40, f: 1 }];
    expect(editMeal(meals, "meal", { name: "Tea", kcal: 50, p: 1, c: 10, f: 0 })[0]).toEqual({ id: "meal", date: "2026-11-30", name: "Tea", kcal: 50, p: 1, c: 10, f: 0 });
    expect(editMeal(meals, "meal", { name: "Tea", kcal: -1, p: 1, c: 10, f: 0 })).toBe(meals);
  });
  it("uses four seconds in and six seconds out", () => {
    expect(breathingPhase(0)).toBe("in");
    expect(breathingPhase(3)).toBe("in");
    expect(breathingPhase(4)).toBe("out");
    expect(breathingPhase(9)).toBe("out");
    expect(breathingPhase(10)).toBe("in");
  });
});