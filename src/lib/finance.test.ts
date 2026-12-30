import { describe, expect, it } from "vitest";
import type { ImpactState } from "./impact-store";
import { addPurchaseToGratitude, dailyFinanceTotals, happinessPurchases } from "./finance";

const base: ImpactState = {
  name: "",
  priority: { text: "", done: false, date: "2026-12-30" },
  tasks: [], meals: [], finances: [], goals: [], gratitude: [], days: {}, reflection: {}, pro: false, forceNight: null,
};

describe("daily finance and gratitude handoff", () => {
  const entries = [
    { id: "pay", kind: "income" as const, label: "Tutoring", amount: 1500, date: "2026-12-30" },
    { id: "treat", kind: "expense" as const, label: "Book", amount: 450, date: "2026-12-30", starred: true },
    { id: "bus", kind: "expense" as const, label: "Bus", amount: 80, date: "2026-12-30", starred: false },
    { id: "old", kind: "income" as const, label: "Older pay", amount: 900, date: "2026-12-29" },
  ];

  it("totals only today's income and expenditure", () => {
    expect(dailyFinanceTotals(entries, "2026-12-30")).toEqual({ income: 1500, expenditure: 530 });
  });

  it("shows only starred expenses as happiness purchases", () => {
    expect(happinessPurchases(entries).map((entry) => entry.id)).toEqual(["treat"]);
  });

  it("adds a starred purchase once to today's gratitude without changing existing memories", () => {
    const existing = { id: "old-memory", title: "A kind note", text: "A friend checked in.", date: "2026-12-30", journal: "daily" as const };
    const state = { ...base, finances: entries, gratitude: [existing] };
    const added = addPurchaseToGratitude(state, "treat", "new-memory");
    expect(added.gratitude).toEqual([
      { id: "new-memory", title: "Book", text: "I'm grateful I could enjoy Book. It brought happiness to my day.", date: "2026-12-30", journal: "daily" },
      existing,
    ]);
    expect(added.finances.find((entry) => entry.id === "treat")?.gratitudeId).toBe("new-memory");
    expect(addPurchaseToGratitude(added, "treat", "duplicate")).toBe(added);
    expect(addPurchaseToGratitude(state, "bus", "not-starred")).toBe(state);
  });
});