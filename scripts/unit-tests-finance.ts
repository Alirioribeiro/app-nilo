import { estimateMonthlyEquityTax } from "../src/utils/monthlyEquityTax.ts";
import { validateNewPortfolioOperation } from "../src/utils/finance.ts";
import { addGoalContribution, calculateGoalProgress, undoGoalContribution } from "../src/utils/financialGoals.ts";
import { getPortfolioHistory, recordDailyPortfolio } from "../src/utils/portfolioHistory.ts";
import { fetchMarketBenchmarks } from "../src/services/marketBenchmarks.ts";
import { planAllocation, triggerPriceAlerts } from "../src/utils/investmentPlans.ts";
import { fixedBillEntries } from "../src/utils/fixedBills.ts";
import { getBudgetWeek, sumCategorySpending } from "../src/utils/budgetSpending.ts";
import { exportTransactionsCsv, parseBackup, serializeBackup } from "../src/utils/backup.ts";
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_STATE } from '../src/data/initialState.ts';
import type { Asset, PortfolioTransaction, ValuationSettings } from '../src/types/nilo.ts';
import {
  calcROIC,
  calcROE,
  calcPassiveIncomeCapital,
  calcFinancialIndependence,
  computePortfolioSummary,
  formatBRL,
  computeMonthlyCashflow,
  computeBudgetCategoryBreakdown,
  evaluateAssetValuation,
  scoreAssetsForAporte,
  validatePortfolioSellTransactions,
  validateBackupState,
  calcYieldOnCost,
  calcSharesMissingForTargetIncome,
  calcSyntheticCoveredCall,
  calcSecuredPut,
  calcTargetPriceForTargetYield,
  calcCompoundInterest,
  calcGrahamFairPrice,
  calcBazinCeilingPrice,
  getRecurrenceOccurrenceDate,
  splitInstallmentsExactCents,
} from '../src/utils/finance.ts';
import { localRuleBasedEngine } from '../src/services/assistant.ts';
import { generateDiagnosticReport } from '../src/services/logger.ts';

function assertApprox(actual: number, expected: number, tolerance = 1e-4, label = 'Valor') {
  assert.ok(
    Number.isFinite(actual),
    `${label}: esperado número finito (~${expected}), recebido ${actual}`
  );
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: esperado ${expected} ± ${tolerance}, recebido ${actual}`
  );
}

function getSeedAsset(ticker: string): Asset {
  const found = INITIAL_STATE.assets.find((a) => a.ticker === ticker);
  assert.ok(found, `Ativo ${ticker} deve existir em INITIAL_STATE.assets`);
  return found;
}

const ITSA4 = getSeedAsset('ITSA4');
const WEGE3 = getSeedAsset('WEGE3');
const BBAS3 = getSeedAsset('BBAS3');

const DEFAULT_VALUATION: ValuationSettings = {
  bazinMinYieldPct: 6.0,
  safetyMarginPct: 20.0,
  dcfDiscountRatePct: 12.0,
  dcfGrowthRatePct: 3.0,
};

describe('1. Preço Médio Ponderado (ITSA4 e WEGE3)', () => {
  it('calcula preço médio ponderado com múltiplos aportes e custos operacionais', () => {
    // ITSA4:
    // Lote 1: 100 * 10,00 + 5,00 taxas = R$ 1.005,00
    // Lote 2: 200 * 11,50 + 5,00 taxas = R$ 2.305,00
    // Total = 300 ações | Custo = R$ 3.310,00 | PM = 3310 / 300 = R$ 11,033333...
    // WEGE3:
    // Lote 1: 50 * 40,00 + 10,00 taxas = R$ 2.010,00
    // Lote 2: 50 * 48,00 + 10,00 taxas = R$ 2.410,00
    // Total = 100 ações | Custo = R$ 4.420,00 | PM = 4420 / 100 = R$ 44,20
    const txs: PortfolioTransaction[] = [
      { id: 't1', ticker: 'ITSA4', type: 'compra', quantity: 100, unitPrice: 10.0, costs: 5.0, date: '2026-01-10' },
      { id: 't2', ticker: 'ITSA4', type: 'compra', quantity: 200, unitPrice: 11.5, costs: 5.0, date: '2026-02-15' },
      { id: 't3', ticker: 'WEGE3', type: 'compra', quantity: 50, unitPrice: 40.0, costs: 10.0, date: '2026-01-20' },
      { id: 't4', ticker: 'WEGE3', type: 'compra', quantity: 50, unitPrice: 48.0, costs: 10.0, date: '2026-03-05' },
    ];

    const summary = computePortfolioSummary([ITSA4, WEGE3], txs, [], '2026-03');
    const posItsa = summary.positions.find((p) => p.ticker === 'ITSA4');
    const posWege = summary.positions.find((p) => p.ticker === 'WEGE3');

    assert.ok(posItsa && posWege);
    assert.equal(posItsa.quantity, 300);
    assertApprox(posItsa.totalInvested, 3310, 1e-6, 'Custo total ITSA4');
    assertApprox(posItsa.avgPrice, 3310 / 300, 1e-6, 'Preço médio ITSA4');

    assert.equal(posWege.quantity, 100);
    assertApprox(posWege.totalInvested, 4420, 1e-6, 'Custo total WEGE3');
    assertApprox(posWege.avgPrice, 44.2, 1e-6, 'Preço médio WEGE3');
  });

  it('mantém o preço médio inalterado em venda parcial e calcula lucro realizado líquido', () => {
    // WEGE3: 100 ações a PM R$ 44,20 -> venda parcial de 40 ações a R$ 55,00 (custos R$ 6,00)
    // Restam 60 ações a PM R$ 44,20 (custo restante = 60 * 44,20 = R$ 2.652,00)
    // Lucro realizado = (40 * 55,00 - 6,00) - (40 * 44,20) = 2194 - 1768 = R$ 426,00
    const txs: PortfolioTransaction[] = [
      { id: 'w1', ticker: 'WEGE3', type: 'compra', quantity: 50, unitPrice: 40.0, costs: 10.0, date: '2026-01-20' },
      { id: 'w2', ticker: 'WEGE3', type: 'compra', quantity: 50, unitPrice: 48.0, costs: 10.0, date: '2026-03-05' },
      { id: 'w3', ticker: 'WEGE3', type: 'venda', quantity: 40, unitPrice: 55.0, costs: 6.0, date: '2026-04-10' },
    ];

    const summary = computePortfolioSummary([WEGE3], txs, [], '2026-04');
    assert.equal(summary.positions.length, 1);

    const pos = summary.positions[0];
    assert.equal(pos.quantity, 60);
    assertApprox(pos.avgPrice, 44.2, 1e-6, 'PM WEGE3 após venda parcial');
    assertApprox(pos.totalInvested, 2652, 1e-6, 'Custo remanescente WEGE3');
    assertApprox(summary.realizedProfitLoss, 426, 1e-6, 'Lucro realizado WEGE3');
  });

  it('processa compra antes de venda na mesma data e zera posição encerrada', () => {
    const txs: PortfolioTransaction[] = [
      // Ordem propositalmente invertida no array para testar ordenação por data + desempate compra->venda
      { id: 's1', ticker: 'ITSA4', type: 'venda', quantity: 100, unitPrice: 12.0, costs: 0, date: '2026-05-15' },
      { id: 'c1', ticker: 'ITSA4', type: 'compra', quantity: 100, unitPrice: 10.0, costs: 0, date: '2026-05-15' },
    ];

    const summary = computePortfolioSummary([ITSA4], txs, [], '2026-05');
    assert.equal(summary.positions.length, 0, 'Posição totalmente vendida não deve permanecer aberta');
    assertApprox(summary.realizedProfitLoss, 200, 1e-6, 'Lucro realizado day-trade/mesma data ITSA4');
  });

  it('reinicia o preço médio na recompra após venda total', () => {
    const txs: PortfolioTransaction[] = [
      { id: 'buy', ticker: 'ITSA4', type: 'compra', quantity: 100, unitPrice: 10, costs: 5, date: '2026-05-01' },
      { id: 'sell', ticker: 'ITSA4', type: 'venda', quantity: 100, unitPrice: 12, costs: 3, date: '2026-05-02' },
      { id: 'rebuy', ticker: 'ITSA4', type: 'compra', quantity: 40, unitPrice: 8, costs: 4, date: '2026-05-03' },
    ];

    const summary = computePortfolioSummary([ITSA4], txs, [], '2026-05');

    // Venda: R$ 1.197 líquidos − R$ 1.005 de custo = R$ 192 realizados.
    // Recompra: 40 × R$ 8 + R$ 4 = R$ 324, ou R$ 8,10 por ação.
    assert.equal(summary.positions.length, 1);
    assert.equal(summary.positions[0].quantity, 40);
    assert.equal(summary.positions[0].avgPrice, 8.1);
    assert.equal(summary.totalInvested, 324);
    assertApprox(summary.realizedProfitLoss, 192, 1e-6);
  });

  it('ignora operações com quantidade zero, negativa ou não finita', () => {
    const valid: PortfolioTransaction = {
      id: 'valid', ticker: 'ITSA4', type: 'compra', quantity: 5,
      unitPrice: 10, costs: 0, date: '2026-05-01',
    };
    for (const quantity of [0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      const invalid = { ...valid, id: 'invalid', quantity, costs: 4 };
      const summary = computePortfolioSummary([ITSA4], [valid, invalid], [], '2026-05');

      // Só a compra válida de 5 × R$ 10 entra no custo.
      assert.equal(summary.positions.length, 1);
      assert.equal(summary.positions[0].quantity, 5);
      assert.equal(summary.positions[0].avgPrice, 10);
      assert.equal(summary.totalInvested, 50);
    }
  });

  it('usa zero para preço ou custos inválidos no cálculo defensivo', () => {
    const buy: PortfolioTransaction = {
      id: 'buy', ticker: 'ITSA4', type: 'compra', quantity: 5,
      unitPrice: 10, costs: 3, date: '2026-05-01',
    };
    for (const invalid of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const invalidPrice = computePortfolioSummary([ITSA4], [{ ...buy, unitPrice: invalid }], [], '2026-05');
      const invalidCosts = computePortfolioSummary([ITSA4], [{ ...buy, costs: invalid }], [], '2026-05');

      // Preço inválido: só entram R$ 3 de taxa. Taxa inválida: entram 5 × R$ 10.
      assert.equal(invalidPrice.totalInvested, 3);
      assert.equal(invalidCosts.totalInvested, 50);
    }
  });
});

describe('2. Patrimônio Total, Rentabilidade e Alocação (ITSA4, WEGE3 e Carteira Inicial)', () => {
  it('calcula patrimônio total, lucro não realizado e alocação exatos para ITSA4 + WEGE3', () => {
    // Usando preços oficiais do catálogo:
    // ITSA4: 300 un. * R$ 11,57 = R$ 3.471,00 | Custo R$ 3.310,00 -> Lucro +R$ 161,00
    // WEGE3:  60 un. * R$ 51,80 = R$ 3.108,00 | Custo R$ 2.652,00 -> Lucro +R$ 456,00
    // Patrimônio Total = R$ 6.579,00 | Custo Total = R$ 5.962,00 | Lucro Total = +R$ 617,00
    const txs: PortfolioTransaction[] = [
      { id: 'i1', ticker: 'ITSA4', type: 'compra', quantity: 100, unitPrice: 10.0, costs: 5.0, date: '2026-01-10' },
      { id: 'i2', ticker: 'ITSA4', type: 'compra', quantity: 200, unitPrice: 11.5, costs: 5.0, date: '2026-02-15' },
      { id: 'w1', ticker: 'WEGE3', type: 'compra', quantity: 50, unitPrice: 40.0, costs: 10.0, date: '2026-01-20' },
      { id: 'w2', ticker: 'WEGE3', type: 'compra', quantity: 50, unitPrice: 48.0, costs: 10.0, date: '2026-03-05' },
      { id: 'w3', ticker: 'WEGE3', type: 'venda', quantity: 40, unitPrice: 55.0, costs: 6.0, date: '2026-04-10' },
    ];

    const summary = computePortfolioSummary([ITSA4, WEGE3], txs, [
      { id: 'd1', ticker: 'ITSA4', amount: 120, date: '2026-04-02', kind: 'JCP' },
      { id: 'd2', ticker: 'WEGE3', amount: 45, date: '2026-04-20', kind: 'Dividendo' },
    ], '2026-04');

    const expectedItsaVal = 300 * ITSA4.price; // 3471.00
    const expectedWegeVal = 60 * WEGE3.price;  // 3108.00
    const expectedTotalMarket = expectedItsaVal + expectedWegeVal; // 6579.00
    const expectedTotalCost = 3310 + 2652; // 5962.00
    const expectedProfit = expectedTotalMarket - expectedTotalCost; // 617.00
    const expectedReturnPct = (expectedProfit / expectedTotalCost) * 100;

    assertApprox(summary.totalMarketValue, expectedTotalMarket, 1e-4, 'Patrimônio Total (ITSA4 + WEGE3)');
    assertApprox(summary.totalInvested, expectedTotalCost, 1e-4, 'Capital Investido Total');
    assertApprox(summary.totalProfitLoss, expectedProfit, 1e-4, 'Lucro Não Realizado Total');
    assertApprox(summary.totalReturnPct, expectedReturnPct, 1e-4, 'Rentabilidade Percentual Total');
    assertApprox(summary.realizedProfitLoss, 426, 1e-4, 'Lucro Realizado');
    assertApprox(summary.totalDividends, 165, 1e-6, 'Total de Proventos');

    const posItsa = summary.positions.find((p) => p.ticker === 'ITSA4')!;
    const posWege = summary.positions.find((p) => p.ticker === 'WEGE3')!;
    assertApprox(posItsa.allocationPct, (expectedItsaVal / expectedTotalMarket) * 100, 1e-4, '% ITSA4');
    assertApprox(posWege.allocationPct, (expectedWegeVal / expectedTotalMarket) * 100, 1e-4, '% WEGE3');
    assertApprox(posItsa.allocationPct + posWege.allocationPct, 100, 1e-4, 'Soma das alocações = 100%');
    assert.equal(summary.allocationByClass[0].label, 'Ações');
    assertApprox(summary.allocationByClass[0].pct, 100, 1e-4);
  });

  it('valida o patrimônio total e proventos da carteira padrão INITIAL_STATE', () => {
    const summary = computePortfolioSummary(
      INITIAL_STATE.assets,
      INITIAL_STATE.portfolioTransactions,
      INITIAL_STATE.dividends
    );

    const expectedInvested =
      310 * 10.25 + 80 * 25.9 + 320 * 7.8 + 10 * 154.0 + 5 * 118.4; // 10.223,50
    const expectedMarket = INITIAL_STATE.portfolioTransactions.reduce((acc, tx) => {
      const asset = getSeedAsset(tx.ticker);
      return acc + tx.quantity * asset.price;
    }, 0);

    assertApprox(summary.totalInvested, expectedInvested, 1e-4, 'Custo total INITIAL_STATE');
    assertApprox(summary.totalMarketValue, expectedMarket, 1e-4, 'Patrimônio total INITIAL_STATE');
    assertApprox(summary.totalDividends, 142.6 + 22.4 + 11.0 + 136.4, 1e-4, 'Proventos INITIAL_STATE');

    const sumClassPct = summary.allocationByClass.reduce((acc, c) => acc + c.pct, 0);
    assertApprox(sumClassPct, 100, 1e-4, 'Soma da alocação por classe = 100%');
  });

  it('estima pelo custo quando a cotação está indisponível e mantém a variação dos ativos cotados', () => {
    const txs: PortfolioTransaction[] = [
      { id: 'itsa', ticker: 'ITSA4', type: 'compra', quantity: 10, unitPrice: 9, costs: 2, date: '2026-05-01' },
      { id: 'wege', ticker: 'WEGE3', type: 'compra', quantity: 2, unitPrice: 40, costs: 0, date: '2026-05-01' },
    ];
    const quotedAsset = { ...WEGE3, price: 44.3 };
    const unavailableQuotes = [
      [quotedAsset],
      [quotedAsset, { ...ITSA4, price: Number.NaN }],
    ];

    for (const assets of unavailableQuotes) {
      const summary = computePortfolioSummary(assets, txs, [], '2026-05');
      const unquoted = summary.positions.find((position) => position.ticker === 'ITSA4');
      assert.ok(unquoted);

      // ITSA4: 10 × R$ 9 + R$ 2 = R$ 92 de custo, sem ganho imputado.
      // WEGE3: 2 × R$ 44,30 = R$ 88,60. Total R$ 180,60, ganho R$ 8,60.
      assertApprox(unquoted.currentValue, 92, 1e-6);
      assertApprox(unquoted.profitLoss, 0, 1e-6);
      assertApprox(summary.totalMarketValue, 180.6, 1e-6);
      assertApprox(summary.totalProfitLoss, 8.6, 1e-6);
      assertApprox(summary.totalReturnPct, 5, 1e-6); // R$ 8,60 ÷ R$ 172 = 5%
    }
  });

  it('soma os valores das posições antes de arredondar o total exibido em centavos', () => {
    const assets = [{ ...ITSA4, price: 10.004 }, { ...WEGE3, price: 20.004 }];
    const txs: PortfolioTransaction[] = [
      { id: 'itsa', ticker: 'ITSA4', type: 'compra', quantity: 1, unitPrice: 10, costs: 0, date: '2026-05-01' },
      { id: 'wege', ticker: 'WEGE3', type: 'compra', quantity: 1, unitPrice: 20, costs: 0, date: '2026-05-01' },
    ];

    const summary = computePortfolioSummary(assets, txs, [], '2026-05');

    // R$ 10,004 + R$ 20,004 = R$ 30,008, exibido como R$ 30,01.
    assertApprox(summary.totalMarketValue, 30.008, 1e-6);
    assert.equal(formatBRL(summary.totalMarketValue).replace(/\s+/g, ' '), 'R$ 30,01');
  });

  it('mantém ganho de mercado zero quando um aporte compra ações à mesma cotação', () => {
    const assets = [{ ...ITSA4, price: 10 }];
    const firstBuy: PortfolioTransaction = {
      id: 'first', ticker: 'ITSA4', type: 'compra', quantity: 10,
      unitPrice: 10, costs: 0, date: '2026-05-01',
    };
    const newBuy: PortfolioTransaction = { ...firstBuy, id: 'aporte', quantity: 5, date: '2026-05-02' };
    const before = computePortfolioSummary(assets, [firstBuy], [], '2026-05');
    const after = computePortfolioSummary(assets, [firstBuy, newBuy], [], '2026-05');

    // Patrimônio e custo sobem de R$ 100 para R$ 150. A cotação permanece em R$ 10.
    assert.equal(before.totalMarketValue, 100);
    assert.equal(after.totalMarketValue, 150);
    assert.equal(after.totalInvested, 150);
    assert.equal(before.totalProfitLoss, 0);
    assert.equal(after.totalProfitLoss, 0);
    assert.equal(after.totalReturnPct, 0);
  });
});

describe('3. ROE, ROIC e Pontuação Fundamentalista (ITSA4 e WEGE3)', () => {
  it('calcula ROE e ROIC teóricos corretamente e rejeita bases nulas/negativas', () => {
    // WEGE3 referência teórica:
    // Lucro Líquido = R$ 6.000 mi, PL = R$ 18.518,52 mi -> ROE ≈ 32,40%
    const wegeRoe = calcROE(6000, 18518.5185);
    assert.ok(wegeRoe !== null);
    assertApprox(wegeRoe, WEGE3.roe!, 0.01, 'ROE teórico WEGE3');

    // NOPAT = R$ 5.450 mi, Capital Investido = R$ 18.474,58 mi -> ROIC ≈ 29,50%
    const wegeRoic = calcROIC(5450, 18474.5763);
    assert.ok(wegeRoic !== null);
    assertApprox(wegeRoic, WEGE3.roic!, 0.01, 'ROIC teórico WEGE3');

    // ITSA4 via LPA / VPA: 1.46 / 8.32 = 17,548% (consistente com faixa de 17,2% no catálogo)
    const itsaRoeFromPerShare = calcROE(ITSA4.lpa!, ITSA4.vpa!);
    assert.ok(itsaRoeFromPerShare !== null);
    assertApprox(itsaRoeFromPerShare, (1.46 / 8.32) * 100, 1e-4, 'ROE por LPA/VPA ITSA4');

    // Casos extremos inválidos
    assert.equal(calcROE(500, 0), null, 'PL = 0 não permite calcular ROE');
    assert.equal(calcROE(500, -100), null, 'PL negativo invalida ROE');
    assert.equal(calcROIC(500, 0), null, 'Capital investido = 0 invalida ROIC');
    assert.equal(calcROIC(Number.NaN, 1000), null, 'NOPAT NaN invalida ROIC');
  });

  it('valida pontuação de Qualidade (ROE/ROIC/Basileia) e Valuation de WEGE3 vs ITSA4 no motor Nilo', () => {
    const result = scoreAssetsForAporte(
      [ITSA4, WEGE3, BBAS3],
      [],
      [],
      INITIAL_STATE.prioritizationWeights,
      DEFAULT_VALUATION,
      2000,
      8
    );

    assert.equal(result.reserveAlert, null, 'Reserva de 8 meses não deve disparar alerta');

    const wegeCandidate = result.candidates.find((c) => c.asset.ticker === 'WEGE3')!;
    const itsaCandidate = result.candidates.find((c) => c.asset.ticker === 'ITSA4')!;
    const bbasCandidate = result.candidates.find((c) => c.asset.ticker === 'BBAS3')!;

    assert.ok(wegeCandidate && itsaCandidate && bbasCandidate);

    // WEGE3 (não financeira):
    // roeScore = min(100, 32.4 * 4.2) = 100
    // roicScore = min(100, 29.5 * 4.5) = 100
    // marginScore = min(100, 16.9 * 3.5) = 59.15
    // quality = round((100 + 100 + 59.15) / 3) = 86
    assert.equal(wegeCandidate.breakdown.quality, 86, 'Quality score teórico WEGE3');

    // ITSA4 (holding financeira: isBankOrInsurer = true -> substitui ROIC por Basileia):
    // roeScore = min(100, 17.2 * 4.2) = 72.24
    // basileiaScore = min(100, 15.8 * 5.5) = 86.9
    // marginScore = min(100, 78.4 * 3.5) = 100
    // quality = round((72.24 + 86.9 + 100) / 3) = 86
    assert.equal(itsaCandidate.breakdown.quality, 86, 'Quality score teórico ITSA4');

    // BBAS3 (banco comercial sem ROIC, usando Basileia 15.2%):
    // roeScore = 19.6 * 4.2 = 82.32; basileiaScore = 15.2 * 5.5 = 83.6; marginScore = 21.5 * 3.5 = 75.25
    // quality = round((82.32 + 83.6 + 75.25) / 3) = 80
    assert.equal(bbasCandidate.breakdown.quality, 80, 'Quality score teórico BBAS3');

    // Valuation de WEGE3 vs ITSA4
    const wegeVal = evaluateAssetValuation(WEGE3, DEFAULT_VALUATION);
    assertApprox(wegeVal.grahamPrice!, Math.sqrt(22.5 * 1.56 * 4.88), 1e-4, 'Graham WEGE3');
    assertApprox(wegeVal.bazinCeilingPrice!, 0.72 / 0.06, 1e-4, 'Bazin WEGE3');
    assert.equal(wegeVal.verdict, 'Aguardar', 'WEGE3 a R$ 51,80 supera preço justo conservador');

    const itsaVal = evaluateAssetValuation(ITSA4, DEFAULT_VALUATION);
    assert.equal(itsaVal.grahamPrice, null, 'Holding/Banco ITSA4 não aplica Graham');
    assertApprox(itsaVal.bazinCeilingPrice!, 0.85 / 0.06, 1e-4, 'Bazin ITSA4');
  });

  it('penaliza empresa industrial com ROE e ROIC zerados/negativos em comparação à WEGE3', () => {
    const weakWegeLike: Asset = {
      ...WEGE3,
      ticker: 'FRACA3',
      name: 'Industrial Deteriorada S.A.',
      roe: -4.5,
      roic: 0,
      netMargin: -2.0,
      lpa: -0.5,
      dy12m: 0,
      sustainableDividendPerShare: 0,
    };

    const result = scoreAssetsForAporte(
      [weakWegeLike, WEGE3],
      [],
      [],
      INITIAL_STATE.prioritizationWeights,
      DEFAULT_VALUATION,
      1000,
      8
    );

    assert.equal(result.candidates[0].asset.ticker, 'WEGE3');
    assert.equal(result.candidates[1].breakdown.quality, 10, 'ROE<=0, ROIC=0 e Margem<=0 => qualidade mínima 10');
    assert.ok(result.candidates[1].warnings.length >= 1, 'Deve emitir alerta de rentabilidade negativa/nula');
  });
});

describe('4. Testes de Regressão (Venda Acima do Saldo, Taxa Zero, Competência do Holerite e Backup Inválido)', () => {
  it('rejeita venda acima do saldo na data ou saldo insuficiente', () => {
    const txsValid: PortfolioTransaction[] = [
      { id: '1', ticker: 'ITSA4', type: 'compra', quantity: 100, unitPrice: 10, costs: 0, date: '2026-01-01' },
      { id: '2', ticker: 'ITSA4', type: 'venda', quantity: 50, unitPrice: 12, costs: 0, date: '2026-01-02' },
    ];
    const resValid = validatePortfolioSellTransactions(txsValid);
    assert.equal(resValid.valid, true, 'Venda parcial válida deve ser aceita');

    const txsOverSell: PortfolioTransaction[] = [
      { id: '1', ticker: 'ITSA4', type: 'compra', quantity: 100, unitPrice: 10, costs: 0, date: '2026-01-01' },
      { id: '2', ticker: 'ITSA4', type: 'venda', quantity: 150, unitPrice: 12, costs: 0, date: '2026-01-02' },
    ];
    const resInvalid = validatePortfolioSellTransactions(txsOverSell);
    assert.equal(resInvalid.valid, false, 'Venda acima do saldo deve ser rejeitada');
  });

  it('exige taxa positiva para meta positiva em renda passiva e independência financeira', () => {
    const piZeroRate = calcPassiveIncomeCapital(2000, 0);
    assert.equal(piZeroRate.reachable, false, 'Taxa zero não pode indicar meta atingida para renda positiva');
    assert.equal(piZeroRate.neededCapital, null, 'Taxa zero com meta positiva retorna null');

    const fiZeroRate = calcFinancialIndependence(5000, 4, 100000, 500, 0);
    assert.equal(fiZeroRate.reachable, false, 'Taxa real zero sem aportes suficientes não atinge FI');
  });

  it('calcula comprometimento salarial apenas na competência do holerite', () => {
    const testState = {
      ...INITIAL_STATE,
      payslip: {
        ...INITIAL_STATE.payslip,
        netSalary: 5000,
        benefits: 1000,
        otherIncome: 0,
        referenceMonth: '2026-05',
      },
      transactions: [
        { id: 'e1', type: 'despesa' as const, category: 'Moradia' as const, amount: 2000, date: '2026-05-10', title: 'Aluguel', paid: true, recurring: false },
      ],
    };

    const cashflowInCompetencia = computeMonthlyCashflow(testState, '2026-05');
    assert.equal(cashflowInCompetencia.salaryExpected, 6000);
    assert.equal(
      cashflowInCompetencia.salaryCommitmentPct !== null &&
        cashflowInCompetencia.salaryCommitmentPct > 0,
      true
    );

    const cashflowOutside = computeMonthlyCashflow(testState, '2026-06');
    assert.equal(cashflowOutside.salaryExpected, 0, 'Fora da competência, salário esperado deve ser 0');
    assert.equal(cashflowOutside.salaryCommitmentPct, null, 'Fora da competência, comprometimento é null');
  });

  it('rejeita backups estruturalmente inválidos ou malformados', () => {
    const invalidBackup1 = null;
    const res1 = validateBackupState(invalidBackup1);
    assert.equal(res1.valid, false);

    const invalidBackup2 = { assets: [], portfolioTransactions: 'not-an-array' };
    const res2 = validateBackupState(invalidBackup2);
    assert.equal(res2.valid, false, 'portfolioTransactions não array deve ser rejeitado');

    const validBackup = {
      ...INITIAL_STATE,
    };
    const resValid = validateBackupState(validBackup);
    assert.equal(resValid.valid, true, 'Backup estruturado válido deve ser aceito');
  });
});

describe('5. Testes de Renda Variável, Yield on Cost e Opções', () => {
  it('calcula Yield on Cost (YoC) corretamente', () => {
    // Div anual R$ 1,20 / Preço médio R$ 10,00 = 12%
    const yoc = calcYieldOnCost(1.2, 10.0);
    assertApprox(yoc, 12.0, 1e-4);

    // Preço médio zero ou negativo não deve explodir
    assert.equal(calcYieldOnCost(1.2, 0), 0);
  });

  it('calcula cotas faltantes para renda-alvo mensal', () => {
    // Alvo mensal R$ 1.500 -> Anual R$ 18.000
    // Div anual por ação R$ 1,20. Carteira atual: 500 cotas -> R$ 600/ano
    // Faltam R$ 17.400/ano -> 17400 / 1.20 = 14.500 cotas -> teto ceil = 14.500 cotas
    const res = calcSharesMissingForTargetIncome(1500, 500, 1.2, 12.0);
    assert.equal(res.targetAnnual, 18000);
    assert.equal(res.currentAnnualIncome, 600);
    assert.equal(res.missingAnnualIncome, 17400);
    assert.equal(res.sharesNeededForMissing, 14500);
    assert.equal(res.missingCapital, 14500 * 12.0);
  });

  it('calcula métricas de venda coberta (dividendo sintético)', () => {
    // Stock R$ 25, Strike R$ 27, Prêmio R$ 1.20
    const cc = calcSyntheticCoveredCall(25, 27, 1.20);
    assertApprox(cc.rocPct, (1.20 / 25) * 100, 1e-4);
    assertApprox(cc.effectiveBuyPrice, 25 - 1.20, 1e-4);
    assertApprox(cc.breakEven, 25 - 1.20, 1e-4);
    assert.ok(cc.riskNote.length > 0);
  });

  it('calcula métricas de venda de put (compra premiada)', () => {
    // Strike R$ 24, Prêmio R$ 1.00
    const put = calcSecuredPut(24, 1.00);
    assertApprox(put.rocPct, (1.00 / 24) * 100, 1e-4);
    assertApprox(put.effectiveBuyPrice, 24 - 1.00, 1e-4);
    assert.ok(put.riskNote.length > 0);
  });

  it('calcula preço teto para yield alvo', () => {
    // Div R$ 1,20, Yield alvo 8% -> Preço teto = 1.20 / 0.08 = R$ 15,00
    const targetPrice = calcTargetPriceForTargetYield(1.20, 8.0);
    assert.ok(targetPrice !== null);
    assertApprox(targetPrice!, 15.0, 1e-4);

    assert.equal(calcTargetPriceForTargetYield(1.20, 0), null);
  });
});

describe('6. Testes do Assistente Nilo Conversacional e Diagnóstico', () => {
  it('responde sobre gastos do mês usando dados do usuário sem recomendar compra/venda', () => {
    const res = localRuleBasedEngine.processMessage('gastei quanto esse mês?', INITIAL_STATE);
    assert.ok(res.title && res.title.includes('Gastos'));
    assert.ok(res.text.includes('R$'));
    assert.ok(res.disclaimer.includes('não é recomendação'));
    assert.ok(Array.isArray(res.suggestedChips) && res.suggestedChips.length > 0);
  });

  it('responde sobre metas e reserva de emergência', () => {
    const res = localRuleBasedEngine.processMessage('quanto falta para minha meta?', INITIAL_STATE);
    assert.ok(res.title && res.title.includes('Meta'));
    assert.ok(res.text.includes('reserva'));
    assert.ok(res.disclaimer.includes('não é recomendação'));
  });

  it('responde sobre carteira e proventos', () => {
    const resCarteira = localRuleBasedEngine.processMessage('resumo da minha carteira', INITIAL_STATE);
    assert.ok(resCarteira.title && resCarteira.title.includes('Carteira'));
    assert.ok(resCarteira.text.includes('patrimônio'));

    const resDivs = localRuleBasedEngine.processMessage('quanto recebi de dividendos?', INITIAL_STATE);
    assert.ok(resDivs.title && resDivs.title.includes('Proventos'));
  });

  it('gera relatório de diagnóstico técnico sem vazar dados pessoais ou PII', () => {
    const diag = generateDiagnosticReport({ assetsCount: 5, transactionsCount: 12, goalsCount: 2 });
    assert.equal(diag.appVersion, '1.0.0-local');
    assert.ok(diag.platform.length > 0);
    assert.equal(diag.storageStatus.assetsCount, 5);
    assert.equal(diag.storageStatus.transactionsCount, 12);
    assert.equal(diag.storageStatus.goalsCount, 2);

    // Converte para JSON e garante que não há dados pessoais nem nomes de ativos no relatório
    const raw = JSON.stringify(diag);
    assert.equal(raw.includes('ITSA4'), false, 'Diagnóstico não deve conter tickers da carteira');
    assert.equal(raw.includes('Alirio'), false, 'Diagnóstico não deve conter nome de usuário');
  });
});

describe('7. Testes ALT-415 (Recorrência, Parcelamento em Centavos e Calculadoras)', () => {
  it('ajusta dia 31 para 28/29 em fevereiro e restaura 31 em março', () => {
    assert.equal(getRecurrenceOccurrenceDate(31, 2026, 0), '2026-01-31');
    assert.equal(getRecurrenceOccurrenceDate(31, 2026, 1), '2026-02-28');
    assert.equal(getRecurrenceOccurrenceDate(31, 2024, 1), '2024-02-29');
    assert.equal(getRecurrenceOccurrenceDate(31, 2026, 2), '2026-03-31');
  });

  it('divide parcelamento em centavos exatos com soma igual ao total', () => {
    const parts = splitInstallmentsExactCents(100, 3);
    assert.deepEqual(parts, [33.34, 33.33, 33.33]);
    const totalCents = parts.reduce((acc, v) => acc + Math.round(v * 100), 0);
    assert.equal(totalCents, 10000);
  });

  it('valida juros compostos, Bazin, Graham, Put e Venda Coberta com precisão', () => {
    const annualRateFor1PctMonth = (Math.pow(1.01, 12) - 1) * 100;
    const comp = calcCompoundInterest(1000, 0, annualRateFor1PctMonth, 1);
    assertApprox(comp.finalBalance, 1126.825, 0.01, 'Juros compostos 1% a.m. em 12 meses');

    assertApprox(calcBazinCeilingPrice(1.2, 6)!, 20.0, 1e-4, 'Bazin 1.20 / 6%');
    assertApprox(calcGrahamFairPrice(2, 5)!, 15.0, 1e-4, 'Graham sqrt(22.5 * 2 * 5)');

    const put = calcSecuredPut(10, 0.5);
    assertApprox(put.effectiveBuyPrice, 9.5, 1e-4, 'Put strike 10 premio 0.50');

    const cc = calcSyntheticCoveredCall(12, 12, 0.4);
    assertApprox(cc.effectiveBuyPrice, 11.6, 1e-4, 'Covered Call S=12 P=0.40');
    assertApprox(cc.maxProfit, 0.4, 1e-4, 'Covered Call maxProfit');
  });
});





describe('Rentabilidade e orçamento das sugestões de aporte', () => {
  it('mantém custo e rentabilidade com compras de quantidade zero ou inválida', () => {
    const buy: PortfolioTransaction = {
      id: 'buy', ticker: 'ITSA4', type: 'compra', quantity: 2,
      unitPrice: 10, costs: 0, date: '2026-05-01',
    };
    for (const quantity of [0, -1, NaN, Infinity]) {
      const invalidBuy = { ...buy, id: 'invalid', quantity, unitPrice: 500 };
      const summary = computePortfolioSummary([{ ...ITSA4, price: 8 }], [buy, invalidBuy], [], '2026-05');

      // R$ 16 de mercado − R$ 20 de custo = −R$ 4 (−20%).
      assert.equal(summary.totalInvested, 20);
      assert.equal(summary.totalProfitLoss, -4);
      assert.equal(summary.totalReturnPct, -20);
    }

    const empty = computePortfolioSummary([ITSA4], [{ ...buy, quantity: 0 }], [], '2026-05');
    assert.equal(empty.totalMarketValue, 0);
    assert.equal(empty.totalProfitLoss, 0);
    assert.equal(empty.totalReturnPct, 0);
  });

  const score = (cash: number) => scoreAssetsForAporte(
    [{ ...ITSA4, price: 3.33 }, { ...WEGE3, price: 5.01 }], [], [],
    INITIAL_STATE.prioritizationWeights, DEFAULT_VALUATION, cash, 8
  );

  it('sugere zero unidades quando o aporte é zero ou inválido', () => {
    for (const cash of [0, -1, NaN, Infinity]) {
      const { candidates } = score(cash);
      assert.equal(candidates.length, 2);
      for (const candidate of candidates) {
        assert.equal(candidate.suggestedShares, 0);
        assert.equal(candidate.suggestedAmount, 0);
      }
    }
  });

  it('mantém em caixa a sobra de cada alternativa de compra de unidades inteiras', () => {
    const { candidates } = score(10);
    const itsa = candidates.find((candidate) => candidate.asset.ticker === 'ITSA4');
    const wege = candidates.find((candidate) => candidate.asset.ticker === 'WEGE3');
    assert.ok(itsa && wege);

    // Alternativa ITSA4: 3 × R$ 3,33 = R$ 9,99, sobra R$ 0,01.
    assert.equal(itsa.suggestedShares, 3);
    assert.ok(itsa.suggestedAmount <= 10);
    assert.equal(Math.round((10 - itsa.suggestedAmount) * 100), 1);

    // Alternativa WEGE3: 1 × R$ 5,01, sobra R$ 4,99.
    assert.equal(wege.suggestedShares, 1);
    assert.ok(wege.suggestedAmount <= 10);
    assert.equal(Math.round((10 - wege.suggestedAmount) * 100), 499);
  });
});

it('sugere três unidades de R$ 0,10 com R$ 0,30 e preserva caixa abaixo do próximo centavo', () => {
  const score = (cash: number) => scoreAssetsForAporte(
    [{ ...ITSA4, price: 0.1 }], [], [], INITIAL_STATE.prioritizationWeights,
    DEFAULT_VALUATION, cash, 8
  ).candidates[0];

  assert.equal(score(0.3).suggestedShares, 3);
  assert.equal(score(0.3).suggestedAmount, 0.3);
  assert.equal(score(0.299).suggestedShares, 2);
  assert.equal(score(0.299).suggestedAmount, 0.2);
});

describe('Simulação de juros compostos', () => {
  // A taxa efetiva de 12,682503013196978% ao ano equivale a 1% ao mês.
  const annualRate = 12.682503013196978;

  it('converte a taxa efetiva anual e capitaliza o saldo em 12 meses', () => {
    const result = calcCompoundInterest(1000, 100, annualRate, 1);

    // R$ 1.000 capitalizados por 12 meses, mais 12 aportes no fim do mês:
    // 1000 × 1,01¹² + 100 × (1 + 1,01 + ... + 1,01¹¹) = R$ 2.395,075331...
    assertApprox(result.finalBalance, 2395.07533145, 1e-6);
    assert.equal(result.totalInvested, 2200);
    assertApprox(result.totalInterest, 195.07533145, 1e-6);
  });

  it('capitaliza aportes diferentes no começo e no fim de cada mês', () => {
    const end = calcCompoundInterest(0, [100, 200], annualRate, 1);
    const start = calcCompoundInterest(0, [100, 200], annualRate, 1, 'inicio');

    // Fim: 100 × 1,01¹¹ + 200 × 1,01¹⁰. Início: cada aporte rende um mês a mais.
    // Do terceiro ao décimo segundo mês, o aporte é zero.
    assertApprox(end.finalBalance, 332.49125975, 1e-6);
    assertApprox(start.finalBalance, 335.81617235, 1e-6);
    assert.equal(end.totalInvested, 300);
    assert.equal(start.totalInvested, 300);
    assertApprox(end.totalInterest, 32.49125975, 1e-6);
    assertApprox(start.totalInterest, 35.81617235, 1e-6);
  });
});

describe('Saldo mensal e consumo por categoria', () => {
  const state: typeof INITIAL_STATE = {
    ...INITIAL_STATE,
    payslip: { ...INITIAL_STATE.payslip, referenceMonth: '2026-05', netSalary: 100, benefits: NaN, otherIncome: -4 },
    transactions: [
      { id: 'rent', title: 'Aluguel', type: 'despesa', category: 'Moradia', date: '2026-05-01', amount: 30.1, paid: true, recurring: true },
      { id: 'food', title: 'Mercado', type: 'despesa', category: 'Alimentação', date: '2026-05-02', amount: 10.2, paid: false, recurring: false },
      { id: 'food2', title: 'Feira', type: 'despesa', category: 'Alimentação', date: '2026-05-03', amount: 0.1, paid: true, recurring: false },
      { id: 'income', title: 'Extra', type: 'receita', category: 'Outros', date: '2026-05-03', amount: 5.05, paid: true, recurring: false },
      { id: 'aporte', title: 'Aporte', type: 'aporte', category: 'Investimentos', date: '2026-05-04', amount: 2.02, paid: true, recurring: false },
      { id: 'other', title: 'Outro mês', type: 'despesa', category: 'Moradia', date: '2026-06-01', amount: 200, paid: true, recurring: false },
    ],
  };
  const invalidAmounts = [-2, NaN, Infinity].map((amount, index) => ({
    ...state.transactions[0], id: `invalid-${index}`, amount,
  }));

  it('calcula saldos previsto e realizado, neutraliza valores inválidos e exibe centavos', () => {
    const summary = computeMonthlyCashflow({ ...state, transactions: [...state.transactions, ...invalidAmounts] }, '2026-05');

    // Previsto: 105,05 − 40,40 − 2,02 = 62,63. Realizado: 105,05 − 30,20 − 2,02 = 72,83.
    assertApprox(summary.expensesPlanned, 40.4, 1e-6);
    assertApprox(summary.expensesRealized, 30.2, 1e-6);
    assert.equal(formatBRL(summary.projectedBalance).replace(/\s+/g, ' '), 'R$ 62,63');
    assert.equal(formatBRL(summary.realizedMovement).replace(/\s+/g, ' '), 'R$ 72,83');
  });

  it('agrupa despesas válidas em centavos e respeita o filtro de recorrência', () => {
    const transactions = [...state.transactions, ...invalidAmounts];
    const categories = ['Moradia', 'Alimentação'] as const;
    const all = computeBudgetCategoryBreakdown(transactions, state.budget.categoryLimits, categories, '2026-05', 'despesa', 'todas');
    const fixed = computeBudgetCategoryBreakdown(transactions, state.budget.categoryLimits, categories, '2026-05', 'despesa', 'fixas');

    // Moradia: R$ 30,10. Alimentação: R$ 10,20 + R$ 0,10 = R$ 10,30.
    assert.deepEqual(all.map(({ category, spent }) => [category, formatBRL(spent).replace(/\s+/g, ' ')]), [
      ['Moradia', 'R$ 30,10'],
      ['Alimentação', 'R$ 10,30'],
    ]);
    assertApprox(all[0].sharePct, 74.5049505, 1e-6); // 30,10 ÷ 40,40 × 100
    assert.deepEqual(fixed.filter(({ spent }) => spent > 0).map(({ category }) => category), ['Moradia']);
  });
});

describe('Backup financeiro do Nilo', () => {
  it('restaura operações e orçamento no formato versionado e aceita a exportação legada', () => {
    const date = '2026-05-10T12:00:00.000Z';
    const result = parseBackup(serializeBackup(INITIAL_STATE, date));
    assert.equal(result.exportedAt, date);
    assert.deepEqual(result.state.transactions, INITIAL_STATE.transactions);
    assert.deepEqual(result.state.portfolioTransactions, INITIAL_STATE.portfolioTransactions);
    assert.deepEqual(result.state.budget, INITIAL_STATE.budget);
    assert.deepEqual(parseBackup(JSON.stringify(INITIAL_STATE)).state.assets, result.state.assets);
  });

  it('rejeita JSON corrompido, versão desconhecida e lançamentos inválidos', () => {
    assert.throws(() => parseBackup('{'), SyntaxError);
    assert.throws(() => parseBackup('{"format":"nilo-backup","version":99}'), /incompatível/);
    const state = { ...INITIAL_STATE, transactions: [{ ...INITIAL_STATE.transactions[0], amount: -2 }] };
    assert.throws(() => parseBackup(serializeBackup(state, '2026-05-10')), /dados inválidos/);
  });

  it('gera CSV de centavos em pt-BR e trata a descrição como texto', () => {
    const csv = exportTransactionsCsv([{ ...INITIAL_STATE.transactions[0], title: '=1+1', amount: 12.34 }]);
    assert.ok(csv.startsWith('\uFEFFData;'));
    assert.ok(csv.includes('"\'=1+1"'));
    assert.ok(csv.includes('"12,34"'));
  });
});

it('separa pago e previsto e soma despesas numa semana entre dois meses', () => {
  const week = getBudgetWeek('2026-05-01');
  assert.deepEqual(week, { from: '2026-04-27', through: '2026-05-03' });
  const entry = { ...INITIAL_STATE.transactions[0], type: 'despesa' as const, category: 'Alimentação' as const };
  const totals = sumCategorySpending([
    { ...entry, date: '2026-04-30', amount: 750, paid: true },
    { ...entry, date: '2026-05-01', amount: 100, paid: false },
    { ...entry, date: '2026-05-01', amount: NaN, paid: true },
    { ...entry, date: '2026-05-04', amount: 999, paid: true },
  ], week.from, week.through);
  assert.deepEqual(totals.get('Alimentação'), { paidCents: 75000, plannedCents: 85000 });
});

it('gera uma conta fixa no último dia de fevereiro e respeita baixas e exclusões', () => {
  const state = { ...INITIAL_STATE, transactions: [], fixedBills: [
    { id: 'aluguel', title: 'Aluguel', category: 'Moradia' as const, amount: 100, dueDay: 31, startsOn: '2026-01-01', active: true },
  ] };
  const [bill] = fixedBillEntries(state, '2026-02');
  assert.equal(bill.date, '2026-02-28');
  assert.equal(bill.id, 'fixed_bill:aluguel:2026-02');
  assert.equal(bill.paid, false);
  const paid = { ...bill, paid: true, amount: 112 };
  assert.deepEqual(fixedBillEntries({ ...state, transactions: [paid] }, '2026-02'), []);
  assert.deepEqual(fixedBillEntries({ ...state, skippedFixedBills: [bill.id] }, '2026-02'), []);
  assert.equal(fixedBillEntries(state, '2026-03')[0].date, '2026-03-31');
});

it('aloca o novo aporte apenas em classes abaixo da meta e mantém os centavos restantes em caixa', () => {
  const tx: PortfolioTransaction = { id: 'a', ticker: 'ITSA4', quantity: 100, unitPrice: 10, costs: 0, date: '2026-05-01', type: 'compra' };
  const quoted = [{ ...ITSA4, price: 10 }];
  const positions = computePortfolioSummary(quoted, [tx], [], '2026-05').positions;
  const result = planAllocation(positions, [50, 30, 20, 0], 1000.01);
  assert.deepEqual(result.groups.map(({ suggestion }) => suggestion), [0, 600, 400, 0]);
  assert.equal(result.remaining, 0.01);
  assert.equal(planAllocation(positions, [50, 30, 30, 0], 1000).valid, false);
  assert.equal(planAllocation(computePortfolioSummary([], [tx], [], '2026-05').positions, [50, 30, 20, 0], 1000).remaining, 1000);
});

it('dispara alerta uma vez e descarta cotação anterior, desatualizada ou de outro dia', () => {
  const alert = { id: '1', ticker: 'ITSA4', metric: 'price' as const, direction: 'above' as const, target: 10, active: true, startedAt: '2026-05-11 11:00' };
  const daily = { ...alert, id: '2', metric: 'daily' as const, direction: 'below' as const, target: -2 };
  const quote = { price: 10.01, dayChangePct: -3, updatedAt: '2026-05-11 11:15', stale: false };
  const decide = (updatedAt: string, stale: boolean) =>
    triggerPriceAlerts([alert], { ITSA4: { ...quote, updatedAt, stale } }, '2026-05-11')[0];
  assert.equal(decide('2026-05-11 10:59', false), alert);
  assert.equal(decide('2026-05-10 18:00', false), alert);
  assert.equal(decide(quote.updatedAt, true), alert);
  const triggered = triggerPriceAlerts([alert, daily], { ITSA4: quote }, '2026-05-11');
  assert.deepEqual(triggered.map((item) => item.triggerValue), [10.01, -3]);
  assert.deepEqual(triggerPriceAlerts(triggered, { ITSA4: quote }, '2026-05-11'), triggered);
});

it('registra uma posição por dia e separa aporte da rentabilidade histórica', () => {
  const tx: PortfolioTransaction = { id: 'a', ticker: 'ITSA4', quantity: 100, unitPrice: 10, costs: 0, date: '2026-05-11', type: 'compra' };
  const state = { ...INITIAL_STATE, assets: [{ ...ITSA4, price: 10 }], portfolioTransactions: [tx], dividends: [] };
  const first = recordDailyPortfolio(state, '2026-05-11', new Set(['ITSA4']));
  assert.equal(recordDailyPortfolio(first, '2026-05-11', new Set(['ITSA4'])), first);
  const contribution = { ...tx, id: 'b', date: '2026-05-12', quantity: 20 };
  const updated = { ...first, portfolioTransactions: [tx, contribution] };
  assert.equal(recordDailyPortfolio(updated, '2026-05-12', new Set()), updated);
  const second = recordDailyPortfolio(updated, '2026-05-12', new Set(['ITSA4']));
  const history = getPortfolioHistory(second.portfolioDailyHistory ?? [], 30);
  assert.deepEqual(history.map(({ marketValue, returnPct }) => [marketValue, returnPct]), [[1000, 0], [1200, 0]]);
});

it('compõe o CDI diário e calcula Ibovespa com os últimos fechamentos do período', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    if (url.startsWith('https://api.bcb.gov.br/')) return Response.json([{ valor: '0.05' }, { valor: '0.05' }]);
    if (url.startsWith('https://query1.finance.yahoo.com/')) return new Response(null, { status: 429 });
    assert.ok(url.startsWith('https://query2.finance.yahoo.com/'));
    return Response.json({ chart: { result: [{
      timestamp: [Date.parse('2026-05-11') / 1000, Date.parse('2026-05-13') / 1000],
      indicators: { quote: [{ close: [100000, 101000] }] },
    }] } });
  });
  const result = await fetchMarketBenchmarks('2026-05-11', '2026-05-13');
  assert.ok(result);
  assertApprox(result.cdiPct!, 0.100025, 1e-8); // 1,0005² − 1
  assertApprox(result.ibovespaPct!, 1, 1e-8); // 101.000 ÷ 100.000 − 1
  assert.equal(await fetchMarketBenchmarks('2026-02-30', '2026-05-13'), null);
});

it('recalcula meta, preserva o aporte vinculado e mantém o histórico ao desfazer', () => {
  const goal = { id: 'travel', name: 'Viagem', targetAmount: 10_000, currentAmount: 0, deadline: '2027-10', monthlyContribution: 1000 };
  assert.equal(calculateGoalProgress(goal, '2026-12').monthlyRequired, 1000);
  const contribution = { id: 'once', date: '2026-12-06', amount: 2000 };
  const next = addGoalContribution(goal, contribution);
  assert.equal(next.currentAmount / next.targetAmount, 0.2);
  assert.deepEqual(calculateGoalProgress(next, '2026-12'), { remaining: 8000, monthlyRequired: 800, forecast: '2027-08' });
  assert.equal(calculateGoalProgress({ ...next, targetAmount: 12_000, deadline: '2027-04' }, '2026-12').monthlyRequired, 2500);
  assert.equal(addGoalContribution(next, contribution), next);
  const reversed = undoGoalContribution(next, contribution.id);
  assert.equal(reversed.currentAmount, 0);
  assert.deepEqual(reversed.contributions, [{ ...contribution, reversed: true }]);
  assert.equal(undoGoalContribution(reversed, contribution.id), reversed);
  assert.equal(addGoalContribution(reversed, contribution), reversed);
});

it('estima o IR só sobre o saldo tributável após perdas e IRRF', () => {
  const input = { saleTotal: 20_000, netResult: 2000, previousLoss: 500, availableWithholding: 10 };
  assert.equal(estimateMonthlyEquityTax(input)?.estimatedTax, 0);
  assert.equal(estimateMonthlyEquityTax(input)?.compensatedLoss, 0);
  const taxable = estimateMonthlyEquityTax({ ...input, saleTotal: 20_000.01 });
  assert.deepEqual(taxable, { exemptGain: false, compensatedLoss: 500, taxableBase: 1500, usedWithholding: 10, estimatedTax: 215 });
  assert.equal(estimateMonthlyEquityTax({ ...input, netResult: -200 })?.estimatedTax, 0);
  assert.equal(estimateMonthlyEquityTax({ ...input, previousLoss: -1 }), null);
});

it('rejeita operações futuras, datas inválidas, quantidade zero, preço negativo e venda sem posição', () => {
  const today = '2026-12-06';
  const operation: PortfolioTransaction = { id: 'test', type: 'compra', date: today, ticker: 'ITSA4', unitPrice: 10, quantity: 10, costs: 0 };
  assert.equal(validateNewPortfolioOperation(operation, [], today), null);
  assert.match(validateNewPortfolioOperation({ ...operation, date: '2026-12-07' }, [], today) ?? '', /futuro/);
  assert.match(validateNewPortfolioOperation({ ...operation, date: '2026-02-30' }, [], today) ?? '', /data válida/);
  assert.ok(validateNewPortfolioOperation({ ...operation, quantity: 0 }, [], today));
  assert.ok(validateNewPortfolioOperation({ ...operation, unitPrice: -1 }, [], today));
  assert.ok(validateNewPortfolioOperation({ ...operation, type: 'venda' }, [], today));
  assert.equal(validateNewPortfolioOperation({ ...operation, id: 'sell', type: 'venda', quantity: 4 }, [operation], today), null);
});
