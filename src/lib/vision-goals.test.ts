import { describe, expect, it } from "vitest";
import { editVisionGoal } from "./vision-goals";
import type { Goal } from "./impact-store";

const original: Goal = { id: "goal", title: "Portfolio", area: "Career", scene: "Launch day", next: "Design", milestones: [{ t: "Pick idea", done: true }, { t: "Build", done: false }] };
describe("saved 90-day goal editing", () => {
  it("updates the goal in place without replacing its identity or other goals", () => {
    const other = { ...original, id: "other" };
    const result = editVisionGoal([original, other], "goal", { ...original, title: " New portfolio ", area: "Study", scene: "New scene", next: "Publish" });
    expect(result[0]).toEqual({ ...original, title: "New portfolio", area: "Study", scene: "New scene", next: "Publish" });
    expect(result[1]).toBe(other);
  });
  it("preserves completion when renaming milestones and allows adding and removing milestones", () => {
    const result = editVisionGoal([original], "goal", { ...original, milestones: [{ t: "Choose topic", done: true }, { t: "Share", done: false }] });
    expect(result[0]?.milestones).toEqual([{ t: "Choose topic", done: true }, { t: "Share", done: false }]);
  });
  it("rejects an empty title", () => { const goals = [original]; expect(editVisionGoal(goals, "goal", { ...original, title: " " })).toBe(goals); });
  it("saves individual milestone deadlines without resetting completion", () => {
    const result = editVisionGoal([original], "goal", { ...original, milestones: [{ t: "Pick idea", done: true, deadline: "2026-11-25" }, { t: "Build", done: false, deadline: "2026-12-10" }] });
    expect(result[0]?.milestones).toEqual([{ t: "Pick idea", done: true, deadline: "2026-11-25" }, { t: "Build", done: false, deadline: "2026-12-10" }]);
  });
  it("allows changing and clearing deadlines while keeping legacy undated milestones", () => {
    const dated = { ...original, milestones: [{ t: "Pick idea", done: true, deadline: "2026-11-25" }, { t: "Build", done: false, deadline: "2026-12-10" }] };
    const result = editVisionGoal([dated], "goal", { ...dated, milestones: [{ t: "Pick idea", done: true, deadline: "2026-11-28" }, { t: "Build", done: false }] });
    expect(result[0]?.milestones[0]?.deadline).toBe("2026-11-28");
    expect(result[0]?.milestones[1]).toEqual({ t: "Build", done: false });
    expect(editVisionGoal([original], "goal", original)[0]?.milestones).toEqual(original.milestones);
  });
});