import type { FinanceEntry, Gratitude, ImpactState } from "./impact-store";

export function dailyFinanceTotals(entries: FinanceEntry[], date: string) {
  return entries.filter((entry) => entry.date === date).reduce(
    (totals, entry) => entry.kind === "income"
      ? { ...totals, income: totals.income + entry.amount }
      : { ...totals, expenditure: totals.expenditure + entry.amount },
    { income: 0, expenditure: 0 },
  );
}

export function happinessPurchases(entries: FinanceEntry[]) {
  return entries.filter((entry) => entry.kind === "expense" && entry.starred);
}

export function addPurchaseToGratitude(state: ImpactState, entryId: string, gratitudeId: string): ImpactState {
  const entry = state.finances.find((item) => item.id === entryId);
  if (!entry || entry.kind !== "expense" || !entry.starred || entry.gratitudeId) return state;

  const memory: Gratitude = {
    id: gratitudeId,
    title: entry.label,
    text: `I'm grateful I could enjoy ${entry.label}. It brought happiness to my day.`,
    date: entry.date,
    journal: "daily",
  };

  return {
    ...state,
    finances: state.finances.map((item) => item.id === entryId ? { ...item, gratitudeId } : item),
    gratitude: [memory, ...state.gratitude],
  };
}