import type { NiloAppState, PortfolioDailySnapshot } from '../types/nilo';
import { computePortfolioSummary } from './finance.ts';

export function recordDailyPortfolio(state: NiloAppState, date: string, freshTickers: ReadonlySet<string>) {
  const transactions = state.portfolioTransactions.filter((tx) => tx.date <= date);
  const dividends = state.dividends.filter((entry) => entry.date <= date);
  const summary = computePortfolioSummary(state.assets, transactions, dividends, date.slice(0, 7));
  if (!summary.positions.length || summary.positions.some(({ asset }) =>
    !asset || asset.price <= 0 || (asset.assetClass !== 'Renda Fixa' && !freshTickers.has(asset.ticker))
  )) return state;

  const netFlows = transactions.reduce((sum, tx) => {
    const value = tx.quantity * tx.unitPrice;
    return sum + (tx.type === 'compra' ? value + tx.costs : -value + tx.costs);
  }, 0) - summary.totalDividends;
  const snapshot = { date, marketValue: summary.totalMarketValue, cost: summary.totalInvested, netFlows };
  const history = state.portfolioDailyHistory ?? [];
  const existing = history.find((entry) => entry.date === date);
  if (existing && existing.marketValue === snapshot.marketValue && existing.cost === snapshot.cost && existing.netFlows === snapshot.netFlows) {
    return state;
  }
  return { ...state, portfolioDailyHistory: [...history.filter((entry) => entry.date !== date), snapshot] };
}

export function getPortfolioHistory(snapshots: readonly PortfolioDailySnapshot[], days: number | null) {
  const ordered = [...snapshots].sort((a, b) => a.date.localeCompare(b.date));
  const last = ordered.at(-1);
  const cutoff = last && days !== null ? new Date(Date.parse(last.date) - days * 86400000).toISOString().slice(0, 10) : '';
  const selected = ordered.filter((point) => point.date >= cutoff);
  let multiplier: number | null = 1;
  return selected.map((point, index) => {
    const previous = selected[index - 1];
    if (previous && multiplier !== null) {
      const adjustedValue = point.marketValue - (point.netFlows - previous.netFlows);
      multiplier = previous.marketValue > 0 && adjustedValue >= 0
        ? multiplier * adjustedValue / previous.marketValue : null;
    }
    return { ...point, returnPct: multiplier === null ? null : (multiplier - 1) * 100 };
  });
}
