import { describe, expect, it } from "vitest";
import { activeDaysThisWeek, balanceNote, COMFORTABLE_TASKS, dayBalance, goalNextSteps, openTasksToday, planGoalStep, suggestNext } from "./command-center";
import { toggleTask } from "./daily-actions";
import { dayLog, today, type ImpactState } from "./impact-store";

const d = today();
const base = (patch: Partial<ImpactState> = {}): ImpactState => ({ name: "", priority: { text: "", done: false, date: d }, tasks: [], meals: [], finances: [], goals: [], gratitude: [], days: {}, reflection: {}, pro: false, forceNight: null, ...patch });
const ago = (n: number) => { const x = new Date(); x.setDate(x.getDate() - n); return today(x); };

describe("daily command center", () => {
  it("weighs productivity and well-being equally", () => {
    const { doing, being } = dayBalance(base());
    expect(doing).toHaveLength(3);
    expect(being).toHaveLength(3);
    const full = dayBalance(base({ priority: { text: "Read", done: true, date: d }, gratitude: [{ id: "g", text: "Tea", date: d }], days: { [d]: { focusMin: 25, tasksDone: 1, distractions: [], mood: 4, routine: true } }, tasks: [{ id: "t", text: "A", stars: 1, done: true, date: d }] }));
    expect(full.doing.every((item) => item.done)).toBe(true);
    expect(full.being.every((item) => item.done)).toBe(true);
    expect(balanceNote(3, 0)).toMatch(/pause/);
    expect(balanceNote(0, 3)).toMatch(/step forward/);
  });

  it("never resets progress after a missed day", () => {
    const log = { focusMin: 10, tasksDone: 0, distractions: [] };
    const state = base({ days: { [ago(1)]: log, [ago(3)]: log, [ago(4)]: log, [ago(9)]: log } });
    expect(activeDaysThisWeek(state)).toBe(3);
  });

  it("puts a goal's next step on today's list only once", () => {
    const goals = [{ id: "g", title: "Portfolio", area: "Career", scene: "", next: "", milestones: [{ t: "Pick idea", done: true }, { t: "Build the MVP", done: false, deadline: "2027-01-10" }] }];
    const state = base({ goals });
    expect(goalNextSteps(state)[0]).toMatchObject({ step: "Build the MVP", deadline: "2027-01-10", planned: false });
    const planned = planGoalStep(state, "Build the MVP");
    expect(openTasksToday(planned).map((t) => t.text)).toEqual(["Build the MVP"]);
    expect(planGoalStep(planned, "build the mvp ")).toBe(planned);
    expect(goalNextSteps(planned)[0]?.planned).toBe(true);
    expect(planned.goals).toBe(goals);
  });

  it("lists goals in the chosen focus area first", () => {
    const goal = (id: string, area: string) => ({ id, title: id, area, scene: "", next: `Step ${id}`, milestones: [] });
    expect(goalNextSteps(base({ focus: "Health", goals: [goal("a", "Career"), goal("b", "Health")] })).map((x) => x.goalId)).toEqual(["b", "a"]);
  });

  it("adapts the suggestion to energy and time of day", () => {
    expect(suggestNext(base({ days: { [d]: { focusMin: 0, tasksDone: 0, distractions: [], mood: 1 } } }), 14).to).toEqual({ tab: "routine", sub: "breath" });
    expect(suggestNext(base(), 21).to).toEqual({ tab: "unwind" });
    expect(suggestNext(base(), 14).to).toEqual({ tab: "home" });
    expect(suggestNext(base({ priority: { text: "Read", done: false, date: d } }), 14).to).toEqual({ tab: "routine", sub: "focus" });
  });

  it("completes and reopens a task while keeping the day's count honest", () => {
    const state = base({ tasks: [{ id: "t", text: "A", stars: 2, done: false, date: d }] });
    const done = toggleTask(state, "t");
    expect(done.tasks[0]?.done).toBe(true);
    expect(dayLog(done).tasksDone).toBe(1);
    expect(dayLog(toggleTask(done, "t")).tasksDone).toBe(0);
    expect(COMFORTABLE_TASKS).toBe(5);
  });
});
