import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { decodeCsvBytes, previewStatement, filterNewImportRows, MAX_IMPORT_BYTES } from '../src/services/statementImport.ts';
import { INITIAL_STATE, ACADEMY_MODULES } from '../src/data/initialState.ts';
import type { Asset, PortfolioTransaction, ValuationSettings } from '../src/types/nilo.ts';
import {
  calcRequiredMonthlyAporte,
  calcCashVsInstallments,
  calcROIC,
  calcROE,
  calcPassiveIncomeCapital,
  calcFinancialIndependence,
  computePortfolioSummary,
  computeMonthlyCashflow,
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
  formatSalaryCommitment,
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
    assert.equal(cashflowInCompetencia.salaryExpected, 5000, 'VA/VR não integra a receita prevista em dinheiro');
    assert.equal(cashflowInCompetencia.totalIncomeRealized, 0, 'Salário sem confirmação não integra a receita recebida');
    assert.equal(cashflowInCompetencia.salaryCommitmentPct, 40);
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

describe('CEO-007: formatação do comprometimento salarial', () => {
  it('preserva percentual válido, inclusive zero, e precisão solicitada', () => {
    assert.equal(formatSalaryCommitment(0), '0,0%');
    assert.equal(formatSalaryCommitment(25.5), '25,5%');
    assert.equal(formatSalaryCommitment(25.5, 0), '26%');
  });
  it('não apresenta dados indisponíveis como zero', () => {
    assert.equal(formatSalaryCommitment(null), 'Indisponível');
    assert.equal(formatSalaryCommitment(NaN), 'Indisponível');
    assert.equal(formatSalaryCommitment(Infinity), 'Indisponível');
  });
});

describe('CEO-009: extratos CSV locais', () => {
  const header = 'data;descricao;valor;tipo;categoria\n';
  const bytes = (body: string) => new TextEncoder().encode(header + body);
  it('decodifica UTF-8 e UTF-16 LE/BE com BOM', () => {
    const sample = 'Alimentação';
    assert.equal(decodeCsvBytes(new TextEncoder().encode(sample)), sample);
    for (const le of [true,false]) {
      const raw = new Uint8Array(2 + sample.length * 2);
      const view = new DataView(raw.buffer);
      view.setUint16(0,0xfeff,le);
      for(let i=0;i<sample.length;i++) view.setUint16(2+i*2,sample.charCodeAt(i),le);
      assert.equal(decodeCsvBytes(raw),sample);
    }
    assert.equal(decodeCsvBytes(Uint8Array.from([0x61,0xe7,0xe3,0x6f]),'windows-1252'),'ação');
  });
  it('preserva reais e centavos, aspas e ponto e vírgula', () => {
    const x = previewStatement(bytes('01/12/2026;"Mercado; ""bairro""";1.234,56;despesa;Alimentação\r\n2026-12-02;Aporte;100,01;aporte;Investimentos'));
    assert.deepEqual(x.errors,[]);
    assert.equal(x.rows.length,2);
    assert.equal(x.rows[0].amount,1234.56);
    assert.equal(x.rows[0].title,'Mercado; "bairro"');
    assert.equal(x.rows[0].date,'2026-12-01');
    assert.equal(x.rows[1].amount,100.01);
    assert.equal(x.rows[1].type,'aporte');
    assert.equal(x.rows[0].paid,true);
  });
  it('rejeita datas impossíveis, valores ambíguos ou negativos e transferências', () => {
    const x = previewStatement(bytes('31/11/2026;A;5,00;receita;Outros\n01/12/2026;B;1.23;despesa;Outros\n01/12/2026;C;-5;despesa;Outros\n01/12/2026;D;5;transferencia;Outros\n01/12/2026;E;0;receita;Outros'));
    assert.equal(x.rows.length,0);
    assert.equal(x.errors.length,5);
  });
  it('reconhece duplicatas de arquivo, da carteira local e de confirmação repetida', () => {
    const x = previewStatement(bytes('01/12/2026;Mercado;5,50;despesa;Alimentação\n2026-12-01; MERCADO ;5,5;despesa;Alimentação'));
    assert.equal(x.rows.length,1);
    assert.equal(x.duplicates,1);
    const existing = [{...x.rows[0],id:'t1'}];
    assert.equal(filterNewImportRows(x.rows,existing).accepted.length,0);
    assert.equal(previewStatement(bytes('01/12/2026;Mercado;5,50;despesa;Alimentação'),existing).duplicates,1);
  });
  it('rejeita cabeçalhos incompatíveis, aspas inválidas e limites de importação', () => {
    assert.throws(()=>previewStatement(new TextEncoder().encode('wrong;header')));
    assert.throws(()=>previewStatement(bytes('01/12/2026;"A;1;receita;Outros')));
    assert.throws(()=>previewStatement(new Uint8Array(MAX_IMPORT_BYTES+1)));
    assert.throws(()=>previewStatement(bytes(Array.from({length:1001},()=> '01/12/2026;A;1;receita;Outros').join('\n'))));
  });
});

describe('CEO-010: comparação com NumPy Financial (FV, PMT e PV)', () => {
  // Reference fixtures independently evaluated with numpy_financial, payments at period end.
  // https://numpy.org/numpy-financial/latest/_api_stubs/numpy_financial.fv.html
  const cases = [
    {r:0, fv:2200, pmt:83.33333333333333, pv:1200},
    {r:0.01, fv:2395.0753314516674, pmt:68.84878867834169, pv:1125.5077473484635},
    {r:-0.005, fv:2109.1666686268613, pmt:90.64988715141357, pv:1239.9273394178242},
  ];
  for (const test of cases) {
    it('taxa mensal ' + test.r, () => {
      const annual = Math.expm1(12*Math.log1p(test.r))*100;
      const close = (actual: number, expected: number) => assert.ok(Math.abs(actual-expected)<1e-6, actual+' != '+expected);
      close(calcCompoundInterest(1000,100,annual,1).finalBalance,test.fv);
      close(calcRequiredMonthlyAporte(2000,1000,1,annual).requiredMonthly,test.pmt);
      close(calcCashVsInstallments(1000,1200,12,test.r*100).presentValue,test.pv);
    });
  }
  it('taxa próxima de zero preserva os aportes sem cancelamento numérico', () => {
    assert.ok(Math.abs(calcCompoundInterest(1000,100,1e-9,1).finalBalance-2200)<1e-5);
    assert.ok(Math.abs(calcRequiredMonthlyAporte(2200,1000,1,1e-9).requiredMonthly-100)<1e-5);
  });
});

describe('CEO-010: integridade da Academia', () => {
  it('preserva as trilhas e aulas anteriores e oferece as novas trilhas', () => {
    const moduleIds = ACADEMY_MODULES.map(m => m.id);
    const lessons = ACADEMY_MODULES.flatMap(m => m.lessons);
    assert.equal(new Set(moduleIds).size, moduleIds.length);
    assert.equal(new Set(lessons.map(l=>l.id)).size, lessons.length);
    for(const id of ['mod_organizacao','mod_renda_fixa_acoes','mod_valuation','mod_riscos','mod_credito','mod_renda_longo']) assert.ok(moduleIds.includes(id));
    for(const id of ['les_fluxo_caixa','les_reserva','les_fii_tijolo_papel','les_graham_bazin','les_inflacao_real']) assert.ok(lessons.some(l=>l.id===id));
    assert.ok(lessons.length>=11);
  });
  it('valida identificadores, conteúdo, opções e explicações dos quizzes', () => {
    const questions = new Set<string>();
    for(const module of ACADEMY_MODULES) {
      assert.ok(module.lessons.length>0);
      for(const lesson of module.lessons) {
        assert.ok(lesson.durationMin>0 && lesson.content.length>0 && lesson.practicalExample.trim().length>0);
        assert.ok(lesson.quiz.length>0);
        for(const q of lesson.quiz) {
          assert.ok(!questions.has(q.id));
          questions.add(q.id);
          assert.ok(q.prompt.trim() && q.explanation.trim());
          assert.ok(q.options.length>=2 && new Set(q.options).size===q.options.length);
          assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex>=0 && q.correctIndex<q.options.length);
        }
      }
    }
  });
});
