import {
  Asset,
  DividendRecord,
  ExpenseCategory,
  NiloAppState,
  PortfolioTransaction,
  PrioritizationWeights,
  ValuationSettings,
  ValuationVerdict,
} from '../types/nilo';

function safeNum(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function safeNonNeg(v: unknown, fallback = 0): number {
  const n = safeNum(v, fallback);
  return n >= 0 ? n : fallback;
}

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export function formatBRL(value: number, hide = false): string {
  if (hide) return 'R$ •••••';
  if (!Number.isFinite(value)) return 'R$ 0,00';
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatPercent(value: number, withSign = false, hide = false): string {
  if (hide) return '••%';
  if (!Number.isFinite(value)) return '0,00%';
  const prefix = withSign && value > 0 ? '+' : '';
  return `${prefix}${value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

export function formatSalaryCommitment(value: number | null, digits = 1): string {
  return value !== null && Number.isFinite(value) ? `${formatNumber(value, digits)}%` : 'Indisponível';
}

export function formatNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCompactUserName(fullName: string): string {
  const first = fullName.trim().split(/\s+/).filter(Boolean)[0];
  return first ? first.slice(0, 20) : 'Investidor';
}

export function getLevelInfo(xp: number): {
  level: number;
  title: string;
  currentMinXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const cleanXp = safeNonNeg(xp, 0);
  const tiers = [
    { level: 1, title: 'Aprendiz', min: 0, next: 400 },
    { level: 2, title: 'Explorador', min: 400, next: 1000 },
    { level: 3, title: 'Investidor', min: 1000, next: 2000 },
    { level: 4, title: 'Estrategista', min: 2000, next: 3500 },
    { level: 5, title: 'Mestre Patrimonial', min: 3500, next: 6000 },
  ];
  const current = [...tiers].reverse().find((t) => cleanXp >= t.min) ?? tiers[0];
  const span = Math.max(1, current.next - current.min);
  const progressPct = Math.min(100, Math.max(0, ((cleanXp - current.min) / span) * 100));
  return {
    level: current.level,
    title: current.title,
    currentMinXp: current.min,
    nextLevelXp: current.next,
    progressPct,
  };
}

export interface PortfolioPosition {
  ticker: string;
  asset?: Asset;
  quantity: number;
  avgPrice: number;
  totalInvested: number;
  currentValue: number;
  profitLoss: number;
  profitLossPct: number;
  dividendsTotal: number;
  allocationPct: number;
}

export function computePortfolioSummary(
  assets: Asset[],
  transactions: PortfolioTransaction[],
  dividends: DividendRecord[],
  referenceMonthYYYYMM?: string
): {
  positions: PortfolioPosition[];
  totalInvested: number;
  totalMarketValue: number;
  totalProfitLoss: number;
  totalReturnPct: number;
  realizedProfitLoss: number;
  totalDividends: number;
  dividendsCurrentMonth: number;
  allocationByClass: { label: string; value: number; pct: number }[];
  allocationBySector: { label: string; value: number; pct: number }[];
} {
  const map = new Map<
    string,
    { qty: number; costBasis: number; realizedProfit: number }
  >();

  // Same-day tie-breaker: process 'compra' before 'venda' so intraday sells never run against zero balance
  const sorted = [...transactions].sort((a, b) => {
    const dateCmp = String(a.date ?? '').localeCompare(String(b.date ?? ''));
    if (dateCmp !== 0) return dateCmp;
    if (a.type === b.type) return 0;
    return a.type === 'compra' ? -1 : 1;
  });

  for (const tx of sorted) {
    const qty = safeNonNeg(tx.quantity, 0);
    const unitPrice = safeNonNeg(tx.unitPrice, 0);
    const costs = safeNonNeg(tx.costs, 0);
    if (!tx.ticker || qty <= 0) continue;

    const entry = map.get(tx.ticker) ?? { qty: 0, costBasis: 0, realizedProfit: 0 };
    if (tx.type === 'compra') {
      entry.qty += qty;
      entry.costBasis += qty * unitPrice + costs;
    } else if (tx.type === 'venda' && entry.qty > 1e-8) {
      const sellQty = Math.min(qty, entry.qty);
      const avg = entry.costBasis / entry.qty;
      const proceeds = sellQty * unitPrice - costs;
      entry.realizedProfit += proceeds - sellQty * avg;
      entry.qty -= sellQty;
      entry.costBasis = Math.max(0, entry.costBasis - sellQty * avg);
      if (entry.qty <= 1e-8) {
        entry.qty = 0;
        entry.costBasis = 0;
      }
    }
    map.set(tx.ticker, entry);
  }

  const divByTicker = new Map<string, number>();
  const nowMonth = referenceMonthYYYYMM || new Date().toISOString().slice(0, 7);
  let totalDividends = 0;
  let dividendsCurrentMonth = 0;
  for (const d of dividends) {
    const amount = safeNonNeg(d.amount, 0);
    if (!d.ticker || amount <= 0) continue;
    divByTicker.set(d.ticker, (divByTicker.get(d.ticker) ?? 0) + amount);
    totalDividends += amount;
    if (typeof d.date === 'string' && d.date.startsWith(nowMonth)) {
      dividendsCurrentMonth += amount;
    }
  }

  const rawPositions: Omit<PortfolioPosition, 'allocationPct'>[] = [];
  let totalInvested = 0;
  let totalMarketValue = 0;
  let realizedProfitLoss = 0;

  for (const [ticker, entry] of map.entries()) {
    realizedProfitLoss += entry.realizedProfit;
    if (entry.qty <= 1e-8) continue;
    const asset = assets.find((a) => a.ticker === ticker);
    const fallbackAvg = entry.costBasis / entry.qty;
    const currentPrice = asset && isFiniteNum(asset.price) && asset.price >= 0 ? asset.price : fallbackAvg;
    const currentValue = entry.qty * currentPrice;
    const avgPrice = entry.qty > 0 ? entry.costBasis / entry.qty : 0;
    const profitLoss = currentValue - entry.costBasis;
    const profitLossPct = entry.costBasis > 0 ? (profitLoss / entry.costBasis) * 100 : 0;

    totalInvested += entry.costBasis;
    totalMarketValue += currentValue;

    rawPositions.push({
      ticker,
      asset,
      quantity: entry.qty,
      avgPrice,
      totalInvested: entry.costBasis,
      currentValue,
      profitLoss,
      profitLossPct,
      dividendsTotal: divByTicker.get(ticker) ?? 0,
    });
  }

  const positions: PortfolioPosition[] = rawPositions
    .map((p) => ({
      ...p,
      allocationPct: totalMarketValue > 0 ? (p.currentValue / totalMarketValue) * 100 : 0,
    }))
    .sort((a, b) => b.currentValue - a.currentValue);

  const classMap = new Map<string, number>();
  const sectorMap = new Map<string, number>();
  for (const p of positions) {
    const cls = p.asset?.assetClass ?? 'Outros';
    const sec = p.asset?.sector ?? 'Outros';
    classMap.set(cls, (classMap.get(cls) ?? 0) + p.currentValue);
    sectorMap.set(sec, (sectorMap.get(sec) ?? 0) + p.currentValue);
  }

  const allocationByClass = Array.from(classMap.entries())
    .map(([label, value]) => ({
      label,
      value,
      pct: totalMarketValue > 0 ? (value / totalMarketValue) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);

  const allocationBySector = Array.from(sectorMap.entries())
    .map(([label, value]) => ({
      label,
      value,
      pct: totalMarketValue > 0 ? (value / totalMarketValue) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);

  const totalProfitLoss = totalMarketValue - totalInvested;
  const totalReturnPct = totalInvested > 0 ? (totalProfitLoss / totalInvested) * 100 : 0;

  return {
    positions,
    totalInvested,
    totalMarketValue,
    totalProfitLoss,
    totalReturnPct,
    realizedProfitLoss,
    totalDividends,
    dividendsCurrentMonth,
    allocationByClass,
    allocationBySector,
  };
}

export interface ValuationResult {
  grahamPrice: number | null;
  grahamNote: string;
  bazinCeilingPrice: number | null;
  bazinNote: string;
  dcfPrice: number | null;
  dcfNote: string;
  fiiPatrimonialPrice: number | null;
  fairPrice: number | null;
  opportunityPrice: number | null;
  maxAcceptablePrice: number | null;
  upsidePct: number | null;
  verdict: ValuationVerdict;
  assumptions: string[];
  limitations: string[];
}

export function evaluateAssetValuation(
  asset: Asset,
  settings: ValuationSettings
): ValuationResult {
  const assumptions: string[] = [];
  const limitations: string[] = [
    'Estimativas de valuation são referências educativas e não representam garantia de retorno ou recomendação de compra/venda.',
  ];

  const cleanBazinMinPct = Math.max(1, safeNum(settings.bazinMinYieldPct, 6));
  const cleanSafetyPct = Math.min(60, Math.max(0, safeNum(settings.safetyMarginPct, 20)));
  const cleanDcfDiscountPct = Math.max(1, safeNum(settings.dcfDiscountRatePct, 12));
  const cleanDcfGrowthPct = Math.max(0, safeNum(settings.dcfGrowthRatePct, 3));
  const assetPrice = isFiniteNum(asset.price) && asset.price > 0 ? asset.price : 0;

  let grahamPrice: number | null = null;
  let grahamNote = 'Não aplicável a esta classe de ativo.';

  const isEquity = asset.assetClass === 'Ações' || asset.assetClass === 'Units';
  const isFiiLike = asset.assetClass === 'FIIs' || asset.assetClass === 'FIAGROs';

  if (isEquity) {
    if (asset.isBankOrInsurer) {
      grahamNote =
        'Método Graham não recomendado para bancos/seguradoras devido à estrutura de alavancagem e capital regulatório (Basileia).';
    } else if (
      isFiniteNum(asset.lpa) &&
      isFiniteNum(asset.vpa) &&
      asset.lpa > 0 &&
      asset.vpa > 0
    ) {
      grahamPrice = Math.sqrt(22.5 * asset.lpa * asset.vpa);
      grahamNote = `√(22,5 × LPA R$ ${formatNumber(asset.lpa)} × VPA R$ ${formatNumber(asset.vpa)})`;
      assumptions.push('Graham assume múltiplos máximos de P/L 15 e P/VP 1,5.');
    } else {
      grahamNote = 'Dados de LPA ou VPA positivos insuficientes para aplicar Graham.';
    }
  }

  let bazinCeilingPrice: number | null = null;
  let bazinNote = 'Sem histórico de dividendos recorrentes para Bazin.';
  const minYield = cleanBazinMinPct / 100;
  if (
    isFiniteNum(asset.sustainableDividendPerShare) &&
    asset.sustainableDividendPerShare > 0
  ) {
    bazinCeilingPrice = asset.sustainableDividendPerShare / minYield;
    bazinNote = `Dividendo sustentável R$ ${formatNumber(asset.sustainableDividendPerShare)} ÷ ${formatNumber(cleanBazinMinPct, 1)}%`;
    assumptions.push(
      `Bazin considera dividendo anual sustentável (excluindo extraordinários) com retorno mínimo de ${formatNumber(cleanBazinMinPct, 1)}% a.a.`
    );
  }

  let dcfPrice: number | null = null;
  let dcfNote = 'FCD simplificado requer lucro/provento positivo e taxa de desconto > crescimento.';
  const ke = cleanDcfDiscountPct / 100;
  const g = cleanDcfGrowthPct / 100;
  if (
    isEquity &&
    isFiniteNum(asset.lpa) &&
    asset.lpa > 0 &&
    ke > g + 0.01
  ) {
    const cleanPayout = isFiniteNum(asset.payout) ? asset.payout : 50;
    const payoutRatio = Math.min(0.85, Math.max(0.25, cleanPayout / 100));
    const baseDist = asset.lpa * payoutRatio;
    dcfPrice = (baseDist * (1 + g)) / (ke - g);
    dcfNote = `Modelo de desconto perpétuo conservador (Ke ${formatNumber(cleanDcfDiscountPct, 1)}% · g ${formatNumber(cleanDcfGrowthPct, 1)}%)`;
    assumptions.push(
      `FCD utiliza taxa de desconto de ${formatNumber(cleanDcfDiscountPct, 1)}% e crescimento perpétuo de ${formatNumber(cleanDcfGrowthPct, 1)}%.`
    );
  }

  let fiiPatrimonialPrice: number | null = null;
  if (
    isFiiLike &&
    isFiniteNum(asset.patrimonialValuePerShare) &&
    asset.patrimonialValuePerShare > 0
  ) {
    fiiPatrimonialPrice = asset.patrimonialValuePerShare;
    assumptions.push(
      `Avaliação patrimonial de ${asset.assetClass} compara a cotação com o Valor Patrimonial por Cota (R$ ${formatNumber(fiiPatrimonialPrice)}).`
    );
  }

  const candidates: number[] = [];
  if (isFiiLike) {
    if (fiiPatrimonialPrice !== null && fiiPatrimonialPrice > 0) candidates.push(fiiPatrimonialPrice);
    if (bazinCeilingPrice !== null && bazinCeilingPrice > 0) candidates.push(bazinCeilingPrice);
  } else {
    if (grahamPrice !== null && grahamPrice > 0) candidates.push(grahamPrice);
    if (bazinCeilingPrice !== null && bazinCeilingPrice > 0) candidates.push(bazinCeilingPrice);
    if (dcfPrice !== null && dcfPrice > 0) candidates.push(dcfPrice);
  }

  const fairPrice =
    candidates.length > 0
      ? candidates.reduce((acc, v) => acc + v, 0) / candidates.length
      : null;

  const margin = cleanSafetyPct / 100;
  const opportunityPrice = fairPrice !== null ? fairPrice * (1 - margin) : null;
  const maxAcceptablePrice = fairPrice !== null ? fairPrice * 1.05 : null;
  const upsidePct =
    fairPrice !== null && assetPrice > 0
      ? ((fairPrice - assetPrice) / assetPrice) * 100
      : null;

  let verdict: ValuationVerdict = 'Dados insuficientes';
  if (fairPrice !== null && opportunityPrice !== null && maxAcceptablePrice !== null && assetPrice > 0) {
    if (assetPrice <= opportunityPrice) {
      verdict = 'Oportunidade';
    } else if (assetPrice <= maxAcceptablePrice) {
      verdict = 'Faixa aceitável';
    } else {
      verdict = 'Aguardar';
    }
  }

  if (
    asset.assetClass === 'ETFs' ||
    asset.assetClass === 'BDRs' ||
    asset.assetClass === 'Renda Fixa' ||
    asset.assetClass === 'Internacional'
  ) {
    limitations.push(
      'ETFs, BDRs, Renda Fixa e ativos não integrados seguem métricas de taxa/índice e não utilizam preço justo por múltiplos Graham/Bazin.'
    );
  }

  return {
    grahamPrice,
    grahamNote,
    bazinCeilingPrice,
    bazinNote,
    dcfPrice,
    dcfNote,
    fiiPatrimonialPrice,
    fairPrice,
    opportunityPrice,
    maxAcceptablePrice,
    upsidePct,
    verdict,
    assumptions,
    limitations,
  };
}

export interface AporteCandidateScore {
  asset: Asset;
  totalScore: number; // 0-100
  breakdown: {
    quality: number;
    valuation: number;
    portfolioFit: number;
    incomeGrowth: number;
    risk: number;
  };
  valuation: ValuationResult;
  currentAllocationPct: number;
  suggestedShares: number;
  suggestedAmount: number;
  reasons: string[];
  warnings: string[];
}

export function scoreAssetsForAporte(
  assets: Asset[],
  positions: PortfolioPosition[],
  pausedTickers: string[],
  weights: PrioritizationWeights,
  valuationSettings: ValuationSettings,
  availableCash: number,
  emergencyReserveMonths: number
): {
  reserveAlert: string | null;
  candidates: AporteCandidateScore[];
  weightSum: number;
} {
  const cleanWeights: PrioritizationWeights = {
    quality: safeNonNeg(weights.quality, 0),
    valuation: safeNonNeg(weights.valuation, 0),
    portfolioFit: safeNonNeg(weights.portfolioFit, 0),
    incomeGrowth: safeNonNeg(weights.incomeGrowth, 0),
    risk: safeNonNeg(weights.risk, 0),
  };

  const weightSum =
    cleanWeights.quality +
    cleanWeights.valuation +
    cleanWeights.portfolioFit +
    cleanWeights.incomeGrowth +
    cleanWeights.risk;
  const norm = weightSum > 0 ? weightSum : 1;

  const cleanCash = safeNonNeg(availableCash, 0);
  const cleanReserveMonths = safeNonNeg(emergencyReserveMonths, 0);

  const reserveAlert =
    cleanReserveMonths < 6
      ? `Sua reserva de emergência cobre ${formatNumber(cleanReserveMonths, 1)} meses de despesas essenciais (meta sugerida: 6 meses). Antes de alocar em renda variável, avalie direcionar parte do aporte para liquidez e reserva.`
      : null;

  const eligible = assets.filter(
    (a) =>
      a.isIntegrated &&
      isFiniteNum(a.price) &&
      a.price > 0 &&
      !pausedTickers.includes(a.ticker) &&
      (a.assetClass === 'Ações' || a.assetClass === 'Units' || a.assetClass === 'FIIs' || a.assetClass === 'FIAGROs')
  );

  const candidates: AporteCandidateScore[] = eligible.map((asset) => {
    const val = evaluateAssetValuation(asset, valuationSettings);
    const pos = positions.find((p) => p.ticker === asset.ticker);
    const currentAllocationPct = safeNonNeg(pos?.allocationPct, 0);
    const warnings: string[] = [];

    // 1. Quality (0-100) normalized by sector (explicit finite check so 0 or negative ROE/ROIC is penalized, never treated as missing)
    let quality = 55;
    if (asset.assetClass === 'Ações' || asset.assetClass === 'Units') {
      const roeScore = isFiniteNum(asset.roe)
        ? Math.min(100, Math.max(10, asset.roe <= 0 ? 10 : asset.roe * 4.2))
        : 50;
      const roicScore = asset.isBankOrInsurer
        ? isFiniteNum(asset.basileiaIndex)
          ? Math.min(100, Math.max(15, asset.basileiaIndex * 5.5))
          : 65
        : isFiniteNum(asset.roic)
        ? Math.min(100, Math.max(10, asset.roic <= 0 ? 10 : asset.roic * 4.5))
        : 50;
      const marginScore = isFiniteNum(asset.netMargin)
        ? Math.min(100, Math.max(10, asset.netMargin <= 0 ? 10 : asset.netMargin * 3.5))
        : 50;
      quality = (roeScore + roicScore + marginScore) / 3;
      if ((isFiniteNum(asset.roe) && asset.roe <= 0) || (isFiniteNum(asset.lpa) && asset.lpa <= 0)) {
        warnings.push('Rentabilidade negativa ou nula nos indicadores recentes.');
      }
    } else if (asset.assetClass === 'FIIs' || asset.assetClass === 'FIAGROs') {
      const vacPenalty = isFiniteNum(asset.vacancyFinancialPct)
        ? Math.max(0, asset.vacancyFinancialPct) * 3
        : 0;
      const liqBonus = isFiniteNum(asset.dailyLiquidityMi) && asset.dailyLiquidityMi > 2 ? 15 : 0;
      const divBonus = isFiniteNum(asset.propertiesCount) && asset.propertiesCount >= 8 ? 15 : 5;
      quality = Math.min(100, Math.max(25, 72 + liqBonus + divBonus - vacPenalty));
    }

    // 2. Valuation (0-100)
    let valuation = 50;
    if (val.upsidePct !== null && Number.isFinite(val.upsidePct)) {
      valuation = Math.min(100, Math.max(10, 55 + val.upsidePct * 1.1));
    } else if (isFiniteNum(asset.pvp) && asset.pvp > 0) {
      valuation = Math.min(100, Math.max(15, 110 - asset.pvp * 35));
    }

    // 3. Portfolio Fit (0-100) — penalizes >20% concentration, rewards underweight
    let portfolioFit = 75;
    if (currentAllocationPct >= 25) {
      portfolioFit = 20;
      warnings.push(`Concentração elevada na carteira (${formatNumber(currentAllocationPct, 1)}%).`);
    } else if (currentAllocationPct >= 15) {
      portfolioFit = 48;
      warnings.push(`Posição relevante (${formatNumber(currentAllocationPct, 1)}%). Atenção à diversificação.`);
    } else if (currentAllocationPct === 0) {
      portfolioFit = 88;
    } else {
      portfolioFit = 82;
    }

    // 4. Income & Growth (0-100)
    const dyPart = isFiniteNum(asset.dy12m)
      ? Math.min(100, Math.max(10, asset.dy12m <= 0 ? 15 : asset.dy12m * 8.5))
      : 40;
    const growthPart = isFiniteNum(asset.earningsGrowth5y)
      ? Math.min(100, Math.max(15, 50 + asset.earningsGrowth5y * 2.5))
      : 50;
    const incomeGrowth = (dyPart + growthPart) / 2;

    // 5. Risk (0-100 — higher is safer)
    let risk = 75;
    if ((asset.assetClass === 'Ações' || asset.assetClass === 'Units') && !asset.isBankOrInsurer) {
      const debt = isFiniteNum(asset.netDebtToEbitda) ? asset.netDebtToEbitda : 1.5;
      if (debt > 3.5) {
        risk = 35;
        warnings.push(`Endividamento alto (Dív. Líq./EBITDA ${formatNumber(debt)}x).`);
      } else if (debt <= 1.5) {
        risk = 90;
      } else {
        risk = 68;
      }
    } else if (asset.isBankOrInsurer) {
      risk = isFiniteNum(asset.basileiaIndex) && asset.basileiaIndex >= 14 ? 85 : 65;
    } else if (asset.assetClass === 'FIIs' || asset.assetClass === 'FIAGROs') {
      const defaultRate = safeNonNeg(asset.defaultRatePct, 0);
      const tenantConc = safeNonNeg(asset.topTenantSharePct, 15);
      risk = Math.max(25, Math.min(95, 88 - defaultRate * 10 - Math.max(0, tenantConc - 20)));
      if (tenantConc > 30) warnings.push(`Concentração relevante em inquilino (${tenantConc}%).`);
    }

    const totalScore =
      weightSum > 0
        ? (quality * cleanWeights.quality +
            valuation * cleanWeights.valuation +
            portfolioFit * cleanWeights.portfolioFit +
            incomeGrowth * cleanWeights.incomeGrowth +
            risk * cleanWeights.risk) /
          norm
        : (quality + valuation + portfolioFit + incomeGrowth + risk) / 5;

    const reasons: string[] = [];
    if (val.verdict === 'Oportunidade') reasons.push('Negociado abaixo do preço de oportunidade.');
    else if (val.verdict === 'Faixa aceitável') reasons.push('Preço dentro da faixa aceitável estimada.');
    if (quality >= 75) reasons.push('Indicadores de rentabilidade e eficiência sólidos no setor.');
    if (currentAllocationPct < 10) reasons.push('Contribui para equilibrar a diversificação da carteira.');
    if (isFiniteNum(asset.dy12m) && asset.dy12m >= 7) {
      reasons.push(`Dividend Yield de ${formatNumber(asset.dy12m)}% em 12 meses.`);
    }

    const priceCents = Math.round(asset.price * 100);
    const roundedCashCents = Math.round(cleanCash * 100);
    const useCents = priceCents > 0 && priceCents / 100 === asset.price &&
      Number.isSafeInteger(priceCents) && Number.isSafeInteger(roundedCashCents);
    const cashCents = roundedCashCents / 100 > cleanCash ? roundedCashCents - 1 : roundedCashCents;
    const suggestedShares = useCents
      ? Math.floor(cashCents / priceCents)
      : Math.floor(cleanCash / asset.price);
    const suggestedAmount = useCents ? (suggestedShares * priceCents) / 100 : suggestedShares * asset.price;

    return {
      asset,
      totalScore: Math.round(totalScore * 10) / 10,
      breakdown: {
        quality: Math.round(quality),
        valuation: Math.round(valuation),
        portfolioFit: Math.round(portfolioFit),
        incomeGrowth: Math.round(incomeGrowth),
        risk: Math.round(risk),
      },
      valuation: val,
      currentAllocationPct,
      suggestedShares,
      suggestedAmount,
      reasons,
      warnings,
    };
  });

  candidates.sort((a, b) => b.totalScore - a.totalScore);
  return { reserveAlert, candidates, weightSum };
}

export function computeBudgetCategoryBreakdown(
  transactions: NiloAppState['transactions'],
  categoryLimits: NiloAppState['budget']['categoryLimits'],
  categories: readonly ExpenseCategory[],
  monthYYYYMM: string,
  consumptionMode: 'despesa' | 'receita' | 'aporte',
  expenseKindFilter: 'todas' | 'fixas' | 'variaveis'
) {
  const totals: Record<string, number> = {};
  for (const cat of categories) totals[cat] = 0;
  for (const t of transactions) {
    if (typeof t.date !== 'string' || !t.date.startsWith(monthYYYYMM)) continue;
    if (consumptionMode === 'despesa' && t.type === 'despesa') {
      if (expenseKindFilter === 'fixas' && !t.recurring) continue;
      if (expenseKindFilter === 'variaveis' && t.recurring) continue;
      totals[t.category] = (totals[t.category] ?? 0) + safeNonNeg(t.amount, 0);
    } else if (consumptionMode === 'receita' && t.type === 'receita') {
      totals[t.category] = (totals[t.category] ?? 0) + safeNonNeg(t.amount, 0);
    } else if (consumptionMode === 'aporte' && (t.type === 'aporte' || t.type === 'reserva')) {
      totals[t.category] = (totals[t.category] ?? 0) + safeNonNeg(t.amount, 0);
    }
  }
  const totalVal = Object.values(totals).reduce((a, b) => a + b, 0);
  return categories.map((cat) => ({
    category: cat,
    spent: totals[cat] ?? 0,
    limit: categoryLimits[cat] ?? 0,
    sharePct: totalVal > 0 ? ((totals[cat] ?? 0) / totalVal) * 100 : 0,
  }))
    .filter((c) => c.spent > 0 || (consumptionMode === 'despesa' && c.limit > 0))
    .sort((a, b) => b.spent - a.spent);
}

export function computeMonthlyCashflow(state: NiloAppState, monthYYYYMM: string) {
  const monthTx = state.transactions.filter(
    (t) => typeof t.date === 'string' && t.date.startsWith(monthYYYYMM)
  );
  const netSalary = safeNonNeg(state.payslip.netSalary, 0);
  const benefits = safeNonNeg(state.payslip.benefits, 0);
  const otherIncome = safeNonNeg(state.payslip.otherIncome, 0);

  const salaryExpected =
    state.payslip.referenceMonth === monthYYYYMM
      ? netSalary + benefits + otherIncome
      : 0;

  const extraIncomePlanned = monthTx
    .filter((t) => t.type === 'receita')
    .reduce((acc, t) => acc + safeNonNeg(t.amount, 0), 0);
  const extraIncomeRealized = monthTx
    .filter((t) => t.type === 'receita' && t.paid)
    .reduce((acc, t) => acc + safeNonNeg(t.amount, 0), 0);

  const expensesPlanned = monthTx
    .filter((t) => t.type === 'despesa')
    .reduce((acc, t) => acc + safeNonNeg(t.amount, 0), 0);
  const expensesRealized = monthTx
    .filter((t) => t.type === 'despesa' && t.paid)
    .reduce((acc, t) => acc + safeNonNeg(t.amount, 0), 0);

  const aportesPlanned = monthTx
    .filter((t) => t.type === 'aporte' || t.type === 'reserva')
    .reduce((acc, t) => acc + safeNonNeg(t.amount, 0), 0);
  const aportesRealized = monthTx
    .filter((t) => (t.type === 'aporte' || t.type === 'reserva') && t.paid)
    .reduce((acc, t) => acc + safeNonNeg(t.amount, 0), 0);

  const totalIncomePlanned = salaryExpected + extraIncomePlanned;
  const totalIncomeRealized = salaryExpected + extraIncomeRealized;
  const projectedBalance = totalIncomePlanned - expensesPlanned - aportesPlanned;
  const realizedMovement = totalIncomeRealized - expensesRealized - aportesRealized;

  const isInCompetencia = state.payslip.referenceMonth === monthYYYYMM;
  const salaryBase = isInCompetencia ? netSalary + otherIncome : 0;
  const salaryCommitmentPct: number | null =
    salaryBase > 0 ? (expensesPlanned / salaryBase) * 100 : null;

  const essentialCategories = new Set([
    'Moradia',
    'Alimentação',
    'Transporte',
    'Saúde',
    'Dívidas',
  ]);
  const essentialExpenses = monthTx
    .filter((t) => t.type === 'despesa' && essentialCategories.has(t.category))
    .reduce((acc, t) => acc + safeNonNeg(t.amount, 0), 0);

  const emergencyGoal = state.goals.find((g) => g.isEmergencyReserve);
  const emergencyAmount = safeNonNeg(emergencyGoal?.currentAmount, 0);
  // Never divide by 1 when expenses are 0 — return 0 months cleanly if no expenses exist
  const monthlyEssentialBase = essentialExpenses > 0 ? essentialExpenses : expensesPlanned;
  const emergencyMonths = monthlyEssentialBase > 0 ? emergencyAmount / monthlyEssentialBase : 0;

  return {
    salaryExpected,
    totalIncomePlanned,
    totalIncomeRealized,
    expensesPlanned,
    expensesRealized,
    aportesPlanned,
    aportesRealized,
    projectedBalance,
    realizedMovement,
    salaryCommitmentPct,
    essentialExpenses,
    emergencyAmount,
    emergencyMonths,
  };
}

// Pure audited calculator helpers (shared between UI & automated test suite)

export function calcFisherRealRate(nominalAnnualPct: number, inflationAnnualPct: number): number {
  const nom = Math.max(-99, safeNum(nominalAnnualPct, 0)) / 100;
  const inf = Math.max(-99, safeNum(inflationAnnualPct, 0)) / 100;
  return ((1 + nom) / Math.max(0.01, 1 + inf) - 1) * 100;
}

export function calcCompoundInterest(
  initialCapital: number,
  monthlyAporte: number | readonly number[],
  annualRatePct: number,
  years: number,
  aporteTiming: 'inicio' | 'fim' = 'fim'
): { finalBalance: number; totalInvested: number; totalInterest: number } {
  const initial = safeNonNeg(initialCapital, 0);
  const schedule = typeof monthlyAporte === 'number' ? undefined : monthlyAporte;
  const fixedAporte = safeNonNeg(monthlyAporte, 0);
  const cleanYears = Math.max(1, Math.round(safeNonNeg(years, 1)));
  const cleanRate = Math.max(-99, safeNum(annualRatePct, 0));
  const monthlyRate = Math.pow(1 + cleanRate / 100, 1 / 12) - 1;
  const months = cleanYears * 12;

  let bal = initial;
  let variableContributions = 0;
  for (let i = 0; i < months; i++) {
    // A série começa no primeiro mês. Meses omitidos têm aporte zero.
    const contribution = schedule ? safeNonNeg(schedule[i], 0) : fixedAporte;
    if (schedule) variableContributions += contribution;
    bal = aporteTiming === 'inicio'
      ? (bal + contribution) * (1 + monthlyRate)
      : bal * (1 + monthlyRate) + contribution;
  }
  const totalInvested = initial + (schedule ? variableContributions : fixedAporte * months);
  return {
    finalBalance: bal,
    totalInvested,
    totalInterest: bal - totalInvested,
  };
}

export function calcPassiveIncomeCapital(
  targetMonthlyIncome: number,
  annualYieldPct: number
): { neededCapital: number | null; annualIncome: number; reachable: boolean } {
  const income = safeNonNeg(targetMonthlyIncome, 0);
  const dy = safeNum(annualYieldPct, 0);
  const annualIncome = income * 12;
  if (dy <= 0) {
    return {
      neededCapital: income > 0 ? null : 0,
      annualIncome,
      reachable: income <= 0,
    };
  }
  const neededCapital = annualIncome / (dy / 100);
  return { neededCapital, annualIncome, reachable: true };
}

export function calcFinancialIndependence(
  targetMonthlyExpense: number,
  safeWithdrawalRatePct: number,
  currentEquity: number,
  monthlyAporte: number,
  realAnnualRatePct: number
): { neededCapital: number | null; months: number; reachable: boolean } {
  const target = safeNonNeg(targetMonthlyExpense, 0);
  const swr = safeNum(safeWithdrawalRatePct, 0);
  if (swr <= 0) {
    return { neededCapital: target > 0 ? null : 0, months: 0, reachable: false };
  }
  const neededCapital = (target * 12) / (swr / 100);
  const initial = safeNonNeg(currentEquity, 0);
  const aporte = safeNonNeg(monthlyAporte, 0);

  if (neededCapital <= initial) {
    return { neededCapital, months: 0, reachable: true };
  }

  const cleanRealAnnual = safeNum(realAnnualRatePct, 0);
  if (cleanRealAnnual <= 0 && aporte <= 0) {
    return { neededCapital, months: 0, reachable: false };
  }

  const realMonthlyRate = Math.pow(1 + cleanRealAnnual / 100, 1 / 12) - 1;
  let months = 0;
  let acc = initial;
  while (acc < neededCapital && months < 720) {
    const next = acc * (1 + realMonthlyRate) + aporte;
    if (next <= acc && acc < neededCapital && realMonthlyRate <= 0) {
      return { neededCapital, months: 0, reachable: false };
    }
    acc = next;
    months++;
  }
  return {
    neededCapital,
    months,
    reachable: acc >= neededCapital,
  };
}

export function calcRequiredMonthlyAporte(
  targetEquity: number,
  initialCapital: number,
  years: number,
  realAnnualRatePct: number
): { requiredMonthly: number; fvInitial: number } {
  const target = safeNonNeg(targetEquity, 0);
  const initial = safeNonNeg(initialCapital, 0);
  const n = Math.max(1, Math.round(safeNonNeg(years, 1)) * 12);
  const cleanRealAnnual = Math.max(-99, safeNum(realAnnualRatePct, 0));
  const r = Math.pow(1 + cleanRealAnnual / 100, 1 / 12) - 1;

  const fvInitial = initial * Math.pow(1 + r, n);
  const remaining = Math.max(0, target - fvInitial);
  if (remaining === 0) {
    return { requiredMonthly: 0, fvInitial };
  }

  if (Math.abs(r) < 1e-9) {
    return { requiredMonthly: remaining / n, fvInitial };
  }
  const factor = (Math.pow(1 + r, n) - 1) / r;
  const requiredMonthly = factor > 0 ? remaining / factor : remaining / n;
  return { requiredMonthly, fvInitial };
}

export function calcEmergencyReservePlan(
  essentialMonthlyExpense: number,
  monthsTarget: number,
  monthlyContribution: number
): { idealReserve: number; monthsToBuild: number } {
  const essential = safeNonNeg(essentialMonthlyExpense, 0);
  const months = Math.max(1, safeNonNeg(monthsTarget, 6));
  const aporte = safeNonNeg(monthlyContribution, 0);
  const idealReserve = essential * months;
  const monthsToBuild = aporte > 0 ? Math.ceil(idealReserve / aporte) : 0;
  return { idealReserve, monthsToBuild };
}

export function calcROE(netIncome: number, shareholdersEquity: number): number | null {
  if (
    !isFiniteNum(netIncome) ||
    !isFiniteNum(shareholdersEquity) ||
    shareholdersEquity <= 0
  ) {
    return null;
  }
  return (netIncome / shareholdersEquity) * 100;
}

export function calcROIC(nopat: number, investedCapital: number): number | null {
  if (
    !isFiniteNum(nopat) ||
    !isFiniteNum(investedCapital) ||
    investedCapital <= 0
  ) {
    return null;
  }
  return (nopat / investedCapital) * 100;
}

export function calcGrahamFairPrice(lpa: number, vpa: number): number | null {
  if (!isFiniteNum(lpa) || !isFiniteNum(vpa) || lpa <= 0 || vpa <= 0) return null;
  return Math.sqrt(22.5 * lpa * vpa);
}

export function calcBazinCeilingPrice(
  sustainableAnnualDiv: number,
  minYieldPct: number
): number | null {
  if (!isFiniteNum(sustainableAnnualDiv) || sustainableAnnualDiv <= 0) return null;
  const cleanYield = safeNonNeg(minYieldPct, 0);
  if (cleanYield <= 0) return null;
  return sustainableAnnualDiv / (cleanYield / 100);
}

export function calcSafetyMarginPrice(
  fairPrice: number,
  currentPrice: number,
  desiredMarginPct: number
): { opportunityPrice: number; currentMarginPct: number } {
  const fair = safeNonNeg(fairPrice, 0);
  const curr = safeNonNeg(currentPrice, 0);
  const margin = Math.min(90, Math.max(0, safeNum(desiredMarginPct, 0)));
  const opportunityPrice = fair * (1 - margin / 100);
  const currentMarginPct = fair > 0 ? ((fair - curr) / fair) * 100 : 0;
  return { opportunityPrice, currentMarginPct };
}

export function calcAnnualDividends(
  sharesCount: number,
  annualDivPerShare: number
): { annualTotal: number; monthlyAverage: number } {
  const shares = safeNonNeg(sharesCount, 0);
  const div = safeNonNeg(annualDivPerShare, 0);
  const annualTotal = shares * div;
  return { annualTotal, monthlyAverage: annualTotal / 12 };
}

export function calcPrivatePension(
  initialCapital: number,
  monthlyAporte: number,
  grossAnnualRatePct: number,
  adminFeeAnnualPct: number,
  years: number
): { netBalance: number; grossBalance: number; feeImpact: number } {
  const grossRate = Math.max(-99, safeNum(grossAnnualRatePct, 0));
  const fee = safeNonNeg(adminFeeAnnualPct, 0);
  const netRate = Math.max(-99, grossRate - fee);
  const gross = calcCompoundInterest(initialCapital, monthlyAporte, grossRate, years);
  const net = calcCompoundInterest(initialCapital, monthlyAporte, netRate, years);
  return {
    netBalance: net.finalBalance,
    grossBalance: gross.finalBalance,
    feeImpact: gross.finalBalance - net.finalBalance,
  };
}

export function calcPortfolioRebalance(
  currentAcoes: number,
  currentFiis: number,
  currentRf: number,
  newAporte: number,
  metaAcoesPct: number,
  metaFiisPct: number,
  metaRfPct: number
): {
  totalAfterAporte: number;
  sumWeights: number;
  targetAcoes: number;
  targetFiis: number;
  targetRf: number;
  diffAcoes: number;
  diffFiis: number;
  diffRf: number;
} {
  const curA = safeNonNeg(currentAcoes, 0);
  const curF = safeNonNeg(currentFiis, 0);
  const curR = safeNonNeg(currentRf, 0);
  const aporte = safeNonNeg(newAporte, 0);
  const totalAfterAporte = curA + curF + curR + aporte;

  const wA = safeNonNeg(metaAcoesPct, 0);
  const wF = safeNonNeg(metaFiisPct, 0);
  const wR = safeNonNeg(metaRfPct, 0);
  const sumWeights = wA + wF + wR;

  if (sumWeights <= 0) {
    return {
      totalAfterAporte,
      sumWeights: 0,
      targetAcoes: curA,
      targetFiis: curF,
      targetRf: curR,
      diffAcoes: 0,
      diffFiis: 0,
      diffRf: 0,
    };
  }

  const targetAcoes = (totalAfterAporte * wA) / sumWeights;
  const targetFiis = (totalAfterAporte * wF) / sumWeights;
  const targetRf = (totalAfterAporte * wR) / sumWeights;

  return {
    totalAfterAporte,
    sumWeights,
    targetAcoes,
    targetFiis,
    targetRf,
    diffAcoes: targetAcoes - curA,
    diffFiis: targetFiis - curF,
    diffRf: targetRf - curR,
  };
}

export function calcCashVsInstallments(
  cashPrice: number,
  installmentTotalPrice: number,
  installmentsCount: number,
  opportunityMonthlyRatePct: number
): {
  installmentValue: number;
  presentValue: number;
  betterCash: boolean;
  difference: number;
} {
  const cash = safeNonNeg(cashPrice, 0);
  const totalInst = safeNonNeg(installmentTotalPrice, 0);
  const count = Math.max(1, Math.round(safeNonNeg(installmentsCount, 1)));
  const rM = Math.max(-0.99, safeNum(opportunityMonthlyRatePct, 0) / 100);
  const installmentValue = totalInst / count;

  let pv = 0;
  for (let k = 1; k <= count; k++) {
    pv += installmentValue / Math.pow(1 + rM, k);
  }
  const betterCash = cash <= pv;
  return {
    installmentValue,
    presentValue: pv,
    betterCash,
    difference: Math.abs(pv - cash),
  };
}

export function runRuleBasedAssistant(query: string, state: NiloAppState): {
  title: string;
  answer: string;
  disclaimer: string;
} {
  const q = query.toLowerCase().trim();
  const currentMonth = new Date().toISOString().slice(0, 7);
  const cashflow = computeMonthlyCashflow(state, currentMonth);
  const portfolio = computePortfolioSummary(
    state.assets,
    state.portfolioTransactions,
    state.dividends
  );
  const ranking = scoreAssetsForAporte(
    state.assets,
    portfolio.positions,
    state.pausedTickers,
    state.prioritizationWeights,
    state.valuationSettings,
    1000,
    cashflow.emergencyMonths
  );

  const disclaimer =
    'Resposta gerada pelo motor educativo por regras locais do Nilo (sem conexão com IA generativa externa). Não constitui recomendação de compra ou venda.';

  if (q.includes('reserva') || q.includes('emergência') || q.includes('emergencia')) {
    return {
      title: 'Diagnóstico da Reserva de Emergência',
      answer: `Sua reserva atual registrada é de ${formatBRL(cashflow.emergencyAmount)}, equivalente a ${formatNumber(cashflow.emergencyMonths, 1)} meses das suas despesas essenciais mensais (${formatBRL(cashflow.essentialExpenses)}). A referência educativa costuma ser de 6 a 12 meses em ativos com liquidez diária e baixo risco (como Tesouro Selic ou CDB 100% CDI de banco sólido).`,
      disclaimer,
    };
  }

  if (q.includes('p/vp') || q.includes('pvp') || q.includes('graham') || q.includes('bazin') || q.includes('indicador')) {
    return {
      title: 'Guia Rápido de Indicadores e Valuation',
      answer:
        '• P/VP compara o preço de mercado ao valor patrimonial por ação/cota (abaixo de 1,0 indica desconto sobre o patrimônio contábil, mas exige checar ROE e vacância).\n• Fórmula de Graham: √(22,5 × LPA × VPA), indicada apenas para empresas não financeiras com lucros consistentes.\n• Método Bazin: Dividendo Anual Sustentável ÷ Retorno Mínimo (ex.: 6% a.a.), evitando usar proventos extraordinários como recorrentes.\n• ROIC e ROE medem eficiência no uso de capital; para bancos, observe Basileia e P/VP em vez de ROIC.',
      disclaimer,
    };
  }

  if (q.includes('carteira') || q.includes('aporte') || q.includes('ranking') || q.includes('melhor')) {
    const top = ranking.candidates[0];
    const maxPos = portfolio.positions[0];
    return {
      title: 'Leitura da Sua Carteira e Priorização de Aportes',
      answer: `Seu patrimônio em carteira registrado está em ${formatBRL(portfolio.totalMarketValue)} (rentabilidade sobre custo de ${formatPercent(portfolio.totalReturnPct, true)}). ${maxPos ? `Maior posição atual: ${maxPos.ticker} (${formatNumber(maxPos.allocationPct, 1)}% da carteira). ` : ''}${top ? `No motor de pontuação configurável, ${top.asset.ticker} lidera atualmente com ${top.totalScore}/100 pontos (${top.valuation.verdict}).` : ''} ${ranking.reserveAlert ?? ''}`,
      disclaimer,
    };
  }

  if (q.includes('finanças') || q.includes('financas') || q.includes('salário') || q.includes('salario') || q.includes('orçamento') || q.includes('orcamento')) {
    const commitmentText =
      cashflow.salaryCommitmentPct !== null
        ? `${formatNumber(cashflow.salaryCommitmentPct, 1)}%`
        : 'indisponível sem salário na competência';
    return {
      title: 'Organização Financeira do Mês',
      answer: `No mês ${currentMonth}, suas receitas previstas somam ${formatBRL(cashflow.totalIncomePlanned)} e despesas previstas totalizam ${formatBRL(cashflow.expensesPlanned)}, resultando em comprometimento salarial de ${commitmentText}. Saldo projetado após aportes previstos (${formatBRL(cashflow.aportesPlanned)}): ${formatBRL(cashflow.projectedBalance)}. Lembre-se que a movimentação registrada não substitui o saldo real do seu banco.`,
      disclaimer,
    };
  }

  if (q.includes('risco') || q.includes('concentra')) {
    const concentrated = portfolio.positions.filter((p) => p.allocationPct > 20);
    return {
      title: 'Análise de Riscos e Concentração',
      answer: concentrated.length
        ? `Atenção: você possui ${concentrated.map((c) => `${c.ticker} (${formatNumber(c.allocationPct, 1)}%)`).join(', ')} acima de 20% da carteira. Diversificar entre setores descorrelacionados e classes de ativos ajuda a reduzir o risco específico de um único emissor.`
        : 'Sua carteira atual não apresenta ativos individuais acima de 20% de concentração. Continue monitorando endividamento das empresas, vacância de FIIs e mantenha sua reserva de emergência atualizada.',
      disclaimer,
    };
  }

  const commitmentLabel =
    cashflow.salaryCommitmentPct !== null
      ? `${formatNumber(cashflow.salaryCommitmentPct, 1)}% comprometido`
      : 'sem salário informado na competência';

  return {
    title: 'Assistente Educativo Nilo (Motor por Regras)',
    answer: `Posso ajudar você a interpretar sua reserva (${formatNumber(cashflow.emergencyMonths, 1)} meses), orçamento mensal (${commitmentLabel}), indicadores fundamentalistas (Graham, Bazin, ROE, ROIC, P/VP), riscos da carteira (${formatBRL(portfolio.totalMarketValue)}) ou funcionamento das calculadoras. Experimente perguntar sobre "reserva", "carteira", "indicadores", "orçamento" ou "riscos".`,
    disclaimer,
  };
}

export function validateNewPortfolioOperation(
  transaction: PortfolioTransaction,
  previous: PortfolioTransaction[],
  today: string
): string | null {
  if (!transaction.ticker.trim() || !isFiniteNum(transaction.quantity) || transaction.quantity <= 0 ||
      !isFiniteNum(transaction.unitPrice) || transaction.unitPrice <= 0 ||
      !isFiniteNum(transaction.costs) || transaction.costs < 0) {
    return 'Informe ativo, quantidade e preço positivos e custos não negativos.';
  }
  const date = new Date(transaction.date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(transaction.date) || !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== transaction.date) return 'Informe uma data válida.';
  if (transaction.date > today) return 'A data da operação não pode estar no futuro.';
  if (transaction.type === 'venda') {
    const validation = validatePortfolioSellTransactions([...previous, transaction]);
    if (!validation.valid) return validation.error ?? 'A venda excede a posição disponível.';
  }
  return null;
}

export function validatePortfolioTransactions(transactions: PortfolioTransaction[]): boolean {
  return validatePortfolioSellTransactions(transactions).valid;
}

export function validatePortfolioSellTransactions(transactions: PortfolioTransaction[]): {
  valid: boolean;
  error?: string;
  offendingTransactionId?: string;
} {
  const sorted = [...transactions].sort((a, b) => {
    const dateCmp = String(a.date ?? '').localeCompare(String(b.date ?? ''));
    if (dateCmp !== 0) return dateCmp;
    if (a.type === b.type) return 0;
    return a.type === 'compra' ? -1 : 1;
  });

  const holdingMap = new Map<string, number>();

  for (const tx of sorted) {
    const qty = safeNonNeg(tx.quantity, 0);
    if (!tx.ticker || qty <= 0) continue;
    const currentQty = holdingMap.get(tx.ticker) ?? 0;

    if (tx.type === 'compra') {
      holdingMap.set(tx.ticker, currentQty + qty);
    } else if (tx.type === 'venda') {
      if (qty > currentQty + 1e-8) {
        return {
          valid: false,
          error: `Venda de ${qty} unidades de ${tx.ticker} excede o saldo disponível em estoque (${currentQty}) na data ${tx.date}.`,
          offendingTransactionId: tx.id,
        };
      }
      holdingMap.set(tx.ticker, currentQty - qty);
    }
  }

  return { valid: true };
}

export function validateBackupState(data: unknown): {
  valid: boolean;
  error?: string;
  state?: NiloAppState;
} {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'O backup deve ser um objeto JSON válido.' };
  }
  const obj = data as Record<string, unknown>;
  const stateCandidate = obj.state && typeof obj.state === 'object' ? obj.state : obj;

  const st = stateCandidate as Partial<NiloAppState>;
  if (!st.assets || !Array.isArray(st.assets)) {
    return {
      valid: false,
      error: 'Estrutura de backup inválida: lista de ativos (assets) ausente ou malformada.',
    };
  }
  if (!st.portfolioTransactions || !Array.isArray(st.portfolioTransactions)) {
    return {
      valid: false,
      error:
        'Estrutura de backup inválida: lista de transações (portfolioTransactions) ausente ou malformada.',
    };
  }
  if (!st.transactions || !Array.isArray(st.transactions)) {
    return {
      valid: false,
      error:
        'Estrutura de backup inválida: lista de orçamento (transactions) ausente ou malformada.',
    };
  }

  return { valid: true, state: st as NiloAppState };
}

export function calcYieldOnCost(annualDividendPerShare: number, avgPurchasePrice: number): number {
  const div = safeNonNeg(annualDividendPerShare, 0);
  const avg = safeNonNeg(avgPurchasePrice, 0);
  if (avg <= 0) return 0;
  return (div / avg) * 100;
}

export function calcSharesMissingForTargetIncome(
  targetMonthlyIncome: number,
  currentShares: number,
  annualDividendPerShare: number,
  currentPrice: number
): {
  targetAnnual: number;
  currentAnnualIncome: number;
  missingAnnualIncome: number;
  sharesNeededForMissing: number;
  missingCapital: number;
} {
  const targetMonthly = safeNonNeg(targetMonthlyIncome, 0);
  const shares = safeNonNeg(currentShares, 0);
  const annualDiv = safeNonNeg(annualDividendPerShare, 0);
  const price = safeNonNeg(currentPrice, 0);

  const targetAnnual = targetMonthly * 12;
  const currentAnnualIncome = shares * annualDiv;
  const missingAnnualIncome = Math.max(0, targetAnnual - currentAnnualIncome);
  const sharesNeededForMissing = annualDiv > 0 ? Math.ceil(missingAnnualIncome / annualDiv) : 0;
  const missingCapital = sharesNeededForMissing * price;

  return {
    targetAnnual,
    currentAnnualIncome,
    missingAnnualIncome,
    sharesNeededForMissing,
    missingCapital,
  };
}

export function calcSyntheticCoveredCall(
  stockPrice: number,
  strikePrice: number,
  premium: number
): {
  rocPct: number;
  effectiveBuyPrice: number;
  breakEven: number;
  maxProfit: number;
  riskNote: string;
} {
  const s = safeNonNeg(stockPrice, 0);
  const strike = safeNonNeg(strikePrice, s);
  const p = safeNonNeg(premium, 0);

  const rocPct = s > 0 ? (p / s) * 100 : 0;
  const effectiveBuyPrice = Math.max(0, s - p);
  const breakEven = Math.max(0, s - p);
  const maxProfit = strike > s ? strike - s + p : p;
  const riskNote =
    'Risco: Obrigação de entregar o ativo no preço de exercício (strike) caso a cotação suba acima dele, limitando o ganho de capital na alta. Em forte queda, o prêmio reduz parcialmente a perda, mas não protege o capital total investido.';

  return {
    rocPct,
    effectiveBuyPrice,
    breakEven,
    maxProfit,
    riskNote,
  };
}

export function calcSecuredPut(
  strikePrice: number,
  premium: number
): {
  rocPct: number;
  effectiveBuyPrice: number;
  breakEven: number;
  riskNote: string;
} {
  const strike = safeNonNeg(strikePrice, 0);
  const p = safeNonNeg(premium, 0);

  const rocPct = strike > 0 ? (p / strike) * 100 : 0;
  const effectiveBuyPrice = Math.max(0, strike - p);
  const breakEven = Math.max(0, strike - p);
  const riskNote =
    'Risco: Obrigação de comprar o ativo pelo preço de exercício (strike) se o mercado cair abaixo dele, podendo resultar em compra acima da cotação de mercado atual. Exige capital total provisionado (cash-secured).';

  return {
    rocPct,
    effectiveBuyPrice,
    breakEven,
    riskNote,
  };
}

export function calcTargetPriceForTargetYield(
  annualDividend: number,
  targetYieldPct: number
): number | null {
  const div = safeNonNeg(annualDividend, 0);
  const tY = safeNonNeg(targetYieldPct, 0);
  if (tY <= 0 || div <= 0) return null;
  return div / (tY / 100);
}

/**
 * ALT-415: Calcula a data da ocorrência mensal preservando o dia-âncora original.
 * Se o mês não possuir o dia-âncora (ex.: dia 31 em fevereiro), ajusta para o último dia
 * do mês (28 ou 29 em bissexto) e restaura o dia 31 nos meses que o possuem (ex.: março).
 */
export function getRecurrenceOccurrenceDate(
  anchorDay: number,
  year: number,
  monthIndex0: number
): string {
  const cleanYear = Math.trunc(safeNonNeg(year, new Date().getFullYear()));
  const cleanMonth0 = Math.min(11, Math.max(0, Math.trunc(safeNonNeg(monthIndex0, 0))));
  const cleanAnchor = Math.min(31, Math.max(1, Math.trunc(safeNonNeg(anchorDay, 1))));
  const daysInMonth = new Date(cleanYear, cleanMonth0 + 1, 0).getDate();
  const clampedDay = Math.min(cleanAnchor, daysInMonth);
  const mm = String(cleanMonth0 + 1).padStart(2, '0');
  const dd = String(clampedDay).padStart(2, '0');
  return `${cleanYear}-${mm}-${dd}`;
}

/**
 * ALT-415: Divide um valor total em reais por N parcelas usando inteiros em centavos,
 * distribuindo os centavos restantes (+R$ 0,01) nas primeiras parcelas para que a soma
 * seja exatamente igual ao total informado.
 */
export function splitInstallmentsExactCents(totalReais: number, count: number): number[] {
  const n = Math.max(1, Math.trunc(safeNonNeg(count, 1)));
  const totalCents = Math.round(safeNonNeg(totalReais, 0) * 100);
  const baseCents = Math.floor(totalCents / n);
  const remainder = totalCents % n;
  const result: number[] = [];
  for (let i = 0; i < n; i++) {
    const cents = baseCents + (i < remainder ? 1 : 0);
    result.push(cents / 100);
  }
  return result;
}



