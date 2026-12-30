import { describe, expect, it } from "vitest";
import { rollover, type ImpactState } from "./impact-store";

const base = (tasks: ImpactState["tasks"]): ImpactState => ({ name: "", priority: { text: "x", done: false, date: "2026-11-18" }, tasks, meals: [], finances: [], goals: [], gratitude: [], days: {}, reflection: {}, pro: false, forceNight: null });

describe("daily rollover", () => {
  it("moves earlier daily gratitude intact into Beautiful life without duplicating it", () => {
    const state = base([]);
    state.gratitude = [{ id: "memory", date: "2026-11-18", title: "Tea", text: "A quiet morning", photos: ["photo"], theme: 2 }, { id: "today", date: "2026-11-19", text: "Today", journal: "daily" }];
    const result = rollover(state, "2026-11-19");
    expect(result.gratitude[0]).toEqual({ ...state.gratitude[0], journal: "life" });
    expect(result.gratitude[1]?.journal).toBe("daily");
    expect(rollover(result, "2026-11-19").gratitude).toEqual(result.gratitude);
  });
  it("leaves existing little wins untouched", () => {
    const state = base([]);
    state.gratitude = [{ id: "wins", date: "2026-11-18", journal: "life", title: "Little wins", text: "✓ Gym" }];
    expect(rollover(state, "2026-11-19").gratitude).toEqual(state.gratitude);
  });
  it("keeps yesterday's unfinished tasks on hold with their original date", () => {
    const s = rollover(base([{ id: "a", text: "Read", stars: 2, done: false, date: "2026-11-18" }]), "2026-11-19");
    expect(s.tasks[0]?.date).toBe("2026-11-18");
  });
  it("moves yesterday's completed tasks into a dated Beautiful life entry", () => {
    const s = rollover(base([{ id: "a", text: "Gym", stars: 2, done: true, date: "2026-11-18" }]), "2026-11-19");
    expect(s.tasks).toHaveLength(0);
    expect(s.gratitude[0]).toMatchObject({ journal: "life", date: "2026-11-18", text: "✓ Gym" });
  });
  it("keeps today's completed tasks in the planner", () => {
    const s = rollover(base([{ id: "a", text: "Gym", stars: 2, done: true, date: "2026-11-19" }]), "2026-11-19");
    expect(s.tasks).toHaveLength(1);
    expect(s.gratitude).toHaveLength(0);
  });
});
