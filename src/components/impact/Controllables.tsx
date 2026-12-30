import { useState } from "react";
import { Heart, Plus, Star, Trash2 } from "lucide-react";
import { Card, Label, Tap, inputCls } from "./ui";
import { Fuel } from "./Routine";
import { type FinanceEntry, type ImpactState, today, uid } from "@/lib/impact-store";
import { addPurchaseToGratitude, dailyFinanceTotals, happinessPurchases } from "@/lib/finance";

type Set = (f: (s: ImpactState) => ImpactState) => void;
type ControlTab = "meals" | "finances" | "happiness";

const money = (amount: number) => `৳${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

function FinanceForm({ kind, s, set }: { kind: FinanceEntry["kind"]; s: ImpactState; set: Set }) {
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const isIncome = kind === "income";
  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = Number(amount);
    if (!label.trim() || !Number.isFinite(value) || value <= 0) return;
    const entry: FinanceEntry = { id: uid(), kind, label: label.trim(), amount: value, date: today() };
    set((state) => ({ ...state, finances: [...state.finances, entry] }));
    setLabel(""); setAmount("");
  };
  const entries = s.finances.filter((entry) => entry.date === today() && entry.kind === kind);
  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div><Label>{isIncome ? "Today's income" : "Today's expenditure"}</Label><p className="font-mono text-2xl font-bold">{money(entries.reduce((sum, item) => sum + item.amount, 0))}</p></div>
      </div>
      <form className="grid grid-cols-[minmax(0,1fr)_112px_auto] gap-2" onSubmit={save}>
        <input aria-label={isIncome ? "Income description" : "Expenditure description"} className={inputCls} placeholder={isIncome ? "e.g. tutoring" : "e.g. coffee with a friend"} value={label} onChange={(event) => setLabel(event.target.value)} required />
        <input aria-label={isIncome ? "Income amount in taka" : "Expenditure amount in taka"} className={inputCls} type="number" min="0.01" step="0.01" placeholder="৳ amount" value={amount} onChange={(event) => setAmount(event.target.value)} required />
        <Tap type="submit" aria-label={isIncome ? "Add income" : "Add expenditure"} className="px-3"><Plus className="h-4 w-4" /></Tap>
      </form>
      <ul className="space-y-1">
        {entries.map((entry) => (
          <li key={entry.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 rounded-xl bg-secondary/45 px-3 py-2 text-sm">
            <span className="min-w-0 break-words">{entry.label}</span>
            <span className="font-mono">{money(entry.amount)}</span>
            {!isIncome ? <Tap v="ghost" aria-label={entry.starred ? `Unstar ${entry.label}` : `Star ${entry.label}`} aria-pressed={Boolean(entry.starred)} title={entry.starred ? "Remove from Happiness purchase" : "Add to Happiness purchase"} className="p-1.5" onClick={() => set((state) => ({ ...state, finances: state.finances.map((item) => item.id === entry.id ? { ...item, starred: !item.starred } : item) }))}><Star className={`h-4 w-4 ${entry.starred ? "fill-primary text-primary" : ""}`} /></Tap> : <span aria-hidden="true" />}
            <Tap v="ghost" aria-label={`Delete ${entry.label}`} title="Delete entry" className="p-1.5" onClick={() => { if (window.confirm(`Delete ${entry.label}?`)) set((state) => ({ ...state, finances: state.finances.filter((item) => item.id !== entry.id) })); }}><Trash2 className="h-4 w-4" /></Tap>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Finances({ s, set }: { s: ImpactState; set: Set }) {
  const totals = dailyFinanceTotals(s.finances, today());
  return <div className="space-y-4">
    <Card className="bg-gradient-to-br from-secondary/80 to-primary/10">
      <Label>Your day in money</Label>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div><p className="text-xs text-muted-foreground">Income</p><p className="font-mono text-xl font-bold">{money(totals.income)}</p></div>
        <div><p className="text-xs text-muted-foreground">Expenditure</p><p className="font-mono text-xl font-bold">{money(totals.expenditure)}</p></div>
        <div className="col-span-2 border-t border-border pt-2 sm:col-span-1 sm:border-0 sm:pt-0"><p className="text-xs text-muted-foreground">Left today</p><p className="font-mono text-xl font-bold">{money(totals.income - totals.expenditure)}</p></div>
      </div>
    </Card>
    <div className="grid gap-4 lg:grid-cols-2">
      <FinanceForm kind="income" s={s} set={set} />
      <FinanceForm kind="expense" s={s} set={set} />
    </div>
  </div>;
}

function Happiness({ s, set }: { s: ImpactState; set: Set }) {
  const purchases = happinessPurchases(s.finances);
  return <div className="space-y-4">
    <Card>
      <Label>Little joys, remembered</Label>
      <h3 className="text-xl font-bold">Happiness purchase</h3>
      <p className="mt-1 text-sm text-muted-foreground">Star an expense in Finances to keep its happy moment here.</p>
    </Card>
    {purchases.map((entry) => (
      <Card key={entry.id} className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/15 text-primary"><Heart className="h-5 w-5" /></span>
          <div className="min-w-0"><p className="break-words font-bold">{entry.label}</p><p className="text-xs text-muted-foreground">{entry.date} · {money(entry.amount)}</p></div>
        </div>
        {entry.gratitudeId ? <span className="text-xs font-semibold text-muted-foreground">Added to Perks of life ✨</span> : <Tap onClick={() => set((state) => addPurchaseToGratitude(state, entry.id, uid()))}>Add to gratitude Board</Tap>}
      </Card>
    ))}
    {!purchases.length && <p className="py-10 text-center text-sm text-muted-foreground">No starred purchases yet. Add a little joy from Finances.</p>}
  </div>;
}

const TABS: { id: ControlTab; label: string }[] = [
  { id: "meals", label: "Meals" },
  { id: "finances", label: "Finances" },
  { id: "happiness", label: "Happiness purchase" },
];

export function Controllables({ s, set }: { s: ImpactState; set: Set }) {
  const [tab, setTab] = useState<ControlTab>("meals");
  return <div className="mx-auto max-w-6xl space-y-4">
    <header className="pt-2"><p className="font-mono text-xs text-muted-foreground">Care for what you can shape</p><h2 className="mt-1 text-3xl font-extrabold">Controllables</h2></header>
    <div role="tablist" aria-label="Controllables sections" className="grid grid-cols-3 gap-1 rounded-full border border-border bg-secondary/50 p-1">
      {TABS.map(({ id, label }) => <Tap key={id} role="tab" aria-selected={tab === id} v={tab === id ? "lime" : "soft"} className="min-h-10 px-2 text-xs" onClick={() => setTab(id)}>{label}</Tap>)}
    </div>
    <div role="tabpanel" aria-label={TABS.find((item) => item.id === tab)?.label}>
      {tab === "meals" && <Fuel s={s} set={set} />}
      {tab === "finances" && <Finances s={s} set={set} />}
      {tab === "happiness" && <Happiness s={s} set={set} />}
    </div>
  </div>;
}