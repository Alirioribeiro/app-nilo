import type { NiloAppState, Transaction } from '../types/nilo';
import { getRecurrenceOccurrenceDate } from './finance.ts';

export const FIXED_BILL_PREFIX = 'fixed_bill:';

export function fixedBillEntries(state: NiloAppState, month: string): Transaction[] {
  const [year, monthNumber] = month.split('-').map(Number);
  const existing = new Set(state.transactions.map(({ id }) => id));
  const skipped = new Set(state.skippedFixedBills);
  const entries: Transaction[] = [];
  for (const bill of state.fixedBills ?? []) {
    const id = `${FIXED_BILL_PREFIX}${bill.id}:${month}`;
    if (!bill.active || month < bill.startsOn.slice(0, 7) || existing.has(id) || skipped.has(id)) continue;
    const dueDate = getRecurrenceOccurrenceDate(bill.dueDay, year, monthNumber - 1);
    if (dueDate < bill.startsOn) continue;
    entries.push({
      id, date: dueDate, dueDate, title: bill.title, category: bill.category,
      type: 'despesa', amount: bill.amount, paid: false, recurring: true,
    });
  }
  return entries;
}
