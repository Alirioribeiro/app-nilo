import type { FinancialGoal, GoalContribution } from '../types/nilo';

const monthIndex = (month: string) => {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return null;
  const [year, index] = month.split('-').map(Number);
  return year * 12 + index - 1;
};

export function calculateGoalProgress(goal: FinancialGoal, currentMonth: string) {
  const remaining = Math.max(0, Math.round(goal.targetAmount * 100) - Math.round(goal.currentAmount * 100));
  const current = monthIndex(currentMonth);
  const deadline = monthIndex(goal.deadline);
  const months = current === null || deadline === null || current > deadline ? null : Math.max(1, deadline - current);
  const plannedCents = Math.round(goal.monthlyContribution * 100);
  const monthsWithPlan = plannedCents > 0 ? Math.ceil(remaining / plannedCents) : null;
  let forecast = null;
  if (remaining > 0 && current !== null && monthsWithPlan !== null && monthsWithPlan <= 1200) {
    const end = current + monthsWithPlan;
    forecast = `${Math.floor(end / 12)}-${String(end % 12 + 1).padStart(2, '0')}`;
  }
  return {
    remaining: remaining / 100,
    monthlyRequired: remaining === 0 ? 0 : months === null ? null : Math.ceil(remaining / months) / 100,
    forecast,
  };
}

export function addGoalContribution(goal: FinancialGoal, contribution: GoalContribution): FinancialGoal {
  if (!Number.isFinite(contribution.amount) || contribution.amount < 0.01 ||
      goal.contributions?.some(({ id }) => id === contribution.id)) return goal;
  const amountCents = Math.round(contribution.amount * 100);
  const total = Math.round(goal.currentAmount * 100) + amountCents;
  if (!Number.isSafeInteger(total)) return goal;
  return {
    ...goal,
    currentAmount: total / 100,
    contributions: [...(goal.contributions ?? []), { ...contribution, amount: amountCents / 100 }],
  };
}

export function undoGoalContribution(goal: FinancialGoal, id: string): FinancialGoal {
  const contribution = goal.contributions?.find((entry) => entry.id === id);
  if (!contribution || contribution.reversed) return goal;
  return {
    ...goal,
    currentAmount: Math.max(0, Math.round(goal.currentAmount * 100) - Math.round(contribution.amount * 100)) / 100,
    contributions: goal.contributions?.map((entry) =>
      entry.id === id ? { ...entry, reversed: true } : entry),
  };
}
