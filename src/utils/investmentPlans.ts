import type { Asset, PriceAlert } from '../types/nilo';
import type { PortfolioPosition } from './finance';

export const ALLOCATION_GROUPS = ['Ações', 'FIIs', 'Renda Fixa', 'Outros'] as const;

export function planAllocation(positions: readonly PortfolioPosition[], target: readonly number[], cash: number) {
  const portfolio = [0, 0, 0, 0];
  let incomplete = false;
  for (const position of positions) {
    const asset = position.asset;
    if (!asset || !Number.isFinite(asset.price) || asset.price <= 0) {
      incomplete = true;
      continue;
    }
    const group = asset.assetClass === 'Ações' || asset.assetClass === 'Units' ? 0 :
      asset.assetClass === 'FIIs' ? 1 : asset.assetClass === 'Renda Fixa' ? 2 : 3;
    portfolio[group] += Math.round(position.currentValue * 100);
  }
  const total = portfolio.reduce((sum, value) => sum + value, 0);
  const valid = target.length === 4 && target.every((weight) => Number.isFinite(weight) && weight >= 0) &&
    Math.abs(target.reduce((sum, weight) => sum + weight, 0) - 100) < 1e-9;
  const available = Number.isFinite(cash) && cash > 0 ? Math.round(cash * 100) : 0;
  const gaps = portfolio.map((value, index) => valid ? Math.max(0, (total + available) * target[index] / 100 - value) : 0);
  const totalGap = gaps.reduce((sum, gap) => sum + gap, 0);
  const allocations = gaps.map((gap) => valid && !incomplete && totalGap > 0 ? Math.floor(available * gap / totalGap) : 0);
  const remaining = available - allocations.reduce((sum, value) => sum + value, 0);
  return {
    valid, incomplete, remaining: remaining / 100,
    groups: portfolio.map((value, index) => ({
      name: ALLOCATION_GROUPS[index],
      current: total > 0 ? value / total * 100 : 0,
      gap: valid ? (total * target[index] / 100 - value) / 100 : 0,
      suggestion: allocations[index] / 100,
    })),
  };
}

type Quote = Pick<Asset, 'price' | 'dayChangePct' | 'updatedAt'> & { stale?: boolean };

export function triggerPriceAlerts(alerts: readonly PriceAlert[], quotes: Record<string, Quote>, today: string) {
  return alerts.map((alert): PriceAlert => {
    const quote = quotes[alert.ticker];
    if (!alert.active || alert.triggeredAt || !quote || quote.stale ||
        !quote.updatedAt.startsWith(today + ' ') || quote.updatedAt <= alert.startedAt) return alert;
    const value = alert.metric === 'price' ? quote.price : quote.dayChangePct;
    const reached = alert.direction === 'above' ? value >= alert.target : value <= alert.target;
    return Number.isFinite(value) && reached ? { ...alert, triggeredAt: quote.updatedAt, triggerValue: value } : alert;
  });
}
