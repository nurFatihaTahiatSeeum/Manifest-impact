import { describe, expect, it } from "vitest";
import { rollover, type ImpactState } from "./impact-store";

const base = (tasks: ImpactState["tasks"]): ImpactState => ({ name: "", priority: { text: "x", done: false, date: "2026-11-18" }, tasks, meals: [], goals: [], gratitude: [], days: {}, reflection: {}, pro: false, forceNight: null });

describe("daily rollover", () => {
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
