import type { ExpenseCategory, Transaction } from '../types/nilo';

export function sumCategorySpending(
  transactions: readonly Transaction[], from: string, through: string
) {
  const totals = new Map<ExpenseCategory, { paidCents: number; plannedCents: number }>();
  for (const tx of transactions) {
    if (tx.type !== 'despesa' || tx.date < from || tx.date > through ||
        !Number.isFinite(tx.amount) || tx.amount < 0) continue;
    const amount = Math.round(tx.amount * 100);
    const category = totals.get(tx.category) ?? { paidCents: 0, plannedCents: 0 };
    category.plannedCents += amount;
    if (tx.paid) category.paidCents += amount;
    totals.set(tx.category, category);
  }
  return totals;
}

export function getBudgetWeek(date: string) {
  const monday = new Date(date + 'T00:00:00Z');
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
  const sunday = new Date(monday);
  sunday.setUTCDate(sunday.getUTCDate() + 6);
  return { from: monday.toISOString().slice(0, 10), through: sunday.toISOString().slice(0, 10) };
}
