import assert from 'node:assert/strict';
import { INITIAL_STATE } from '../src/data/initialState.ts';
import type { Asset, NiloAppState, PortfolioTransaction, ValuationSettings } from '../src/types/nilo.ts';
import {
  calcAnnualDividends,
  calcBazinCeilingPrice,
  calcCashVsInstallments,
  calcCompoundInterest,
  calcEmergencyReservePlan,
  calcFinancialIndependence,
  calcFisherRealRate,
  calcGrahamFairPrice,
  calcPassiveIncomeCapital,
  calcPortfolioRebalance,
  calcPrivatePension,
  calcRequiredMonthlyAporte,
  calcSafetyMarginPrice,
  computeMonthlyCashflow,
  computePortfolioSummary,
  evaluateAssetValuation,
  scoreAssetsForAporte,
} from '../src/utils/finance.ts';

function approxEqual(actual: number, expected: number, tolerance = 1e-4, msg?: string) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${msg ?? 'Mismatch'}: expected ${expected} ± ${tolerance}, got ${actual}`
  );
}

console.log('Iniciando auditoria automatizada do motor financeiro Nilo...');

// 1. Preço Médio, Mesma Data, Venda Parcial, Venda Total, Proventos e Alocação
{
  const testAssets: Asset[] = [
    {
      ...INITIAL_STATE.assets[0],
      ticker: 'TEST4',
      name: 'Teste S.A.',
      assetClass: 'Ações',
      sector: 'Energia Elétrica',
      price: 15,
    },
    {
      ...INITIAL_STATE.assets[0],
      ticker: 'FII11',
      name: 'FII Teste',
      assetClass: 'FIIs',
      sector: 'FII Híbrido / Renda Urbana',
      price: 100,
    },
  ];

  // Compra 100 @ 10 + taxa 10 = 1010 -> PM 10.10
  // Compra 100 @ 12 + taxa 10 = 1210 -> Total 200 qty, custo 2220 -> PM 11.10
  // Venda parcial na MESMA data da segunda compra (testa desempate compra antes de venda!): 50 @ 14 - taxa 5
  // Restam 150 qty, custo = 2220 - 50 * 11.10 = 1665 -> PM continua 11.10
  // Realizado na venda = (50 * 14 - 5) - (50 * 11.10) = 695 - 555 = 140
  const txs: PortfolioTransaction[] = [
    { id: '1', ticker: 'TEST4', type: 'venda', quantity: 50, unitPrice: 14, costs: 5, date: '2026-05-10' },
    { id: '2', ticker: 'TEST4', type: 'compra', quantity: 100, unitPrice: 12, costs: 10, date: '2026-05-10' },
    { id: '3', ticker: 'TEST4', type: 'compra', quantity: 100, unitPrice: 10, costs: 10, date: '2026-05-01' },
    // Posição totalmente liquidada: preservar resultado realizado sem posição aberta.
    { id: '4', ticker: 'FII11', type: 'compra', quantity: 10, unitPrice: 95, costs: 0, date: '2026-05-02' },
    { id: '5', ticker: 'FII11', type: 'venda', quantity: 10, unitPrice: 100, costs: 0, date: '2026-05-03' },

  ];

  const divs = [
    { id: 'd1', ticker: 'TEST4', amount: 120, date: '2026-05-15', kind: 'Dividendo' as const },
    { id: 'd2', ticker: 'TEST4', amount: -50, date: '2026-05-16', kind: 'Dividendo' as const },
  ];

  const invalidSummary = computePortfolioSummary(testAssets, [...txs,{ id: '6', ticker: 'TEST4', type: 'compra', quantity: Number.NaN, unitPrice: -5, costs: 0, date: '2026-05-11' }], divs, '2026-05');
  assert.ok(invalidSummary.ledgerError, 'Histórico inválido deve sinalizar erro, não ignorar silenciosamente uma operação');
  const summary = computePortfolioSummary(testAssets, txs, divs, '2026-05');
  assert.equal(summary.ledgerError,null);
  assert.equal(summary.positions.length, 1, 'Posição FII11 zerada não deve aparecer');
  const pos = summary.positions[0];
  assert.equal(pos.ticker, 'TEST4');
  assert.equal(pos.quantity, 150);
  approxEqual(pos.avgPrice, 11.1, 1e-6, 'Preço médio após venda parcial');
  approxEqual(pos.totalInvested, 1665, 1e-4, 'Custo remanescente');
  approxEqual(pos.currentValue, 2250, 1e-4, 'Valor de mercado (150 * 15)');
  approxEqual(pos.profitLoss, 585, 1e-4, 'Lucro não realizado (2250 - 1665)');
  approxEqual(pos.profitLossPct, (585 / 1665) * 100, 1e-4, 'Rentabilidade percentual');
  approxEqual(summary.realizedProfitLoss, 140 + 50, 1e-4, 'Lucro realizado acumulado (140 TEST4 + 50 FII11)');
  assert.equal(summary.totalDividends, 120, 'Proventos negativos devem ser ignorados');
  assert.equal(summary.dividendsCurrentMonth, 120);
  approxEqual(summary.totalInvestmentResult, 895, 1e-4, 'Resultado acumulado = 585 + 190 + 120');
}

// 2. Fluxo de Caixa, Comprometimento Salarial e Reserva com Despesas = 0
{
  const zeroExpenseState: NiloAppState = {
    ...INITIAL_STATE,
    payslip: {
      ...INITIAL_STATE.payslip,
      referenceMonth: '2026-11',
      netSalary: 5000,
      benefits: 800,
      otherIncome: 1000,
    },
    transactions: [
      {
        id: 't1',
        title: 'Freela',
        amount: 500,
        type: 'receita',
        category: 'Outros',
        date: '2026-11-10',
        paid: true,
        recurring: false,
      },
    ],
    goals: [
      {
        id: 'g1',
        name: 'Reserva',
        targetAmount: 20000,
        currentAmount: 15000,
        deadline: '2027-01',
        monthlyContribution: 500,
        isEmergencyReserve: true,
      },
    ],
  };

  const zeroRes = computeMonthlyCashflow(zeroExpenseState, '2026-11');
  assert.equal(zeroRes.totalIncomePlanned, 5000 + 1000 + 500);
  assert.equal(zeroRes.totalIncomeRealized, 500, 'Holerite sem confirmação não é receita realizada');
  assert.equal(zeroRes.expensesPlanned, 0);
  assert.equal(zeroRes.salaryCommitmentPct, 0);
  assert.equal(zeroRes.emergencyMonths, 0, 'Com despesa 0 não pode inventar divisor=1 e inflar meses');

  const normalState: NiloAppState = {
    ...zeroExpenseState,
    transactions: [
      ...zeroExpenseState.transactions,
      {
        id: 't2',
        title: 'Aluguel',
        amount: 2000,
        type: 'despesa',
        category: 'Moradia',
        date: '2026-11-05',
        paid: true,
        recurring: true,
      },
      {
        id: 't3',
        title: 'Cinema',
        amount: 1000,
        type: 'despesa',
        category: 'Lazer',
        date: '2026-11-08',
        paid: false,
        recurring: false,
      },
      {
        id: 't4',
        title: 'Aporte Mensal',
        amount: 1200,
        type: 'aporte',
        category: 'Investimentos',
        date: '2026-11-12',
        paid: true,
        recurring: true,
      },
    ],
  };

  const normRes = computeMonthlyCashflow(normalState, '2026-11');
  assert.equal(normRes.expensesPlanned, 3000);
  assert.equal(normRes.expensesRealized, 2000);
  assert.equal(normRes.essentialExpenses, 2000);
  // Comprometimento = 3000 / (5000 + 1000) = 50%
  if (normRes.salaryCommitmentPct === null) throw new Error('Comprometimento salarial indisponivel');
  approxEqual(normRes.salaryCommitmentPct, 50, 1e-6, 'Comprometimento salarial');
  // Reserva = 15000 / 2000 = 7.5 meses
  approxEqual(normRes.emergencyMonths, 7.5, 1e-6, 'Meses da reserva de emergência');
  // Saldo projetado em dinheiro = 6500 - 3000 - 1200 = 2300
  assert.equal(normRes.projectedBalance, 2300);
}

// 3. Valuation (Graham, Bazin, DCF, FIIs e exclusão de Bancos)
{
  const settings: ValuationSettings = {
    bazinMinYieldPct: 6,
    safetyMarginPct: 20,
    dcfDiscountRatePct: 12,
    dcfGrowthRatePct: 3,
  };

  const stockAsset: Asset = {
    ...INITIAL_STATE.assets[0],
    ticker: 'ENGI4',
    assetClass: 'Ações',
    isBankOrInsurer: false,
    price: 20,
    lpa: 2,
    vpa: 20,
    payout: 50,
    sustainableDividendPerShare: 1.8,
  };

  const val = evaluateAssetValuation(stockAsset, settings);
  // Graham = sqrt(22.5 * 2 * 20) = sqrt(900) = 30
  approxEqual(val.grahamPrice!, 30, 1e-6, 'Fórmula de Graham');
  // Bazin = 1.8 / 0.06 = 30
  approxEqual(val.bazinCeilingPrice!, 30, 1e-6, 'Preço-teto Bazin');
  // Gordon = (2 * 0.5 * 1.03) / (0.12 - 0.03)
  approxEqual(val.gordonPrice!, 1.03 / 0.09, 1e-4, 'Gordon');
  assert.equal(val.dcfPrice, null, 'FCD sem fluxos não pode ser estimado');
  const expectedFair = 30;
  assert.equal(val.referenceMethod, 'Bazin');
  approxEqual(val.maxAcceptablePrice!, expectedFair, 1e-9, 'Limite da referência sem acréscimo arbitrário');
  assert.equal(evaluateAssetValuation({...stockAsset,payout:undefined}, settings).gordonPrice,null);
  assert.equal(evaluateAssetValuation({...stockAsset,payout:125}, settings).gordonPrice,null);
  assert.equal(evaluateAssetValuation(stockAsset,{...settings,dcfGrowthRatePct:12}).gordonPrice,null);
  assert.equal(evaluateAssetValuation({...stockAsset,assetClass:'ETFs'},settings).fairPrice,null);
  assert.equal(evaluateAssetValuation({...stockAsset,assetClass:'FIIs',sustainableDividendPerShare:undefined,patrimonialValuePerShare:20},settings).fairPrice,null);
  approxEqual(val.fairPrice!, expectedFair, 1e-4, 'Referência explícita Bazin');
  approxEqual(val.opportunityPrice!, expectedFair * 0.8, 1e-4, 'Margem de segurança 20%');

  const bankAsset: Asset = {
    ...stockAsset,
    ticker: 'BANCO4',
    isBankOrInsurer: true,
    basileiaIndex: 16,
  };
  const bankVal = evaluateAssetValuation(bankAsset, settings);
  assert.equal(bankVal.grahamPrice, null, 'Bancos não devem usar fórmula de Graham');

  const lossAsset: Asset = {
    ...stockAsset,
    ticker: 'PREJ4',
    lpa: -1.5,
  };
  const lossVal = evaluateAssetValuation(lossAsset, settings);
  assert.equal(lossVal.grahamPrice, null, 'LPA negativo invalida Graham');
  assert.equal(lossVal.gordonPrice, null, 'LPA negativo invalida esta estimativa de Gordon');
}

// 4. Motor de Priorização de Aportes (ROE=0 / ROIC=0 / concentração / reserva)
{
  const goodAsset: Asset = {
    ...INITIAL_STATE.assets[0],
    ticker: 'BOM3',
    assetClass: 'Ações',
    isIntegrated: true,
    isBankOrInsurer: false,
    price: 20,
    lpa: 3,
    vpa: 18,
    roe: 22,
    roic: 18,
    netMargin: 24,
    dy12m: 9,
    earningsGrowth5y: 12,
    netDebtToEbitda: 0.8,
    sustainableDividendPerShare: 1.8,
  };
  const zeroRoeAsset: Asset = {
    ...goodAsset,
    ticker: 'ZERO3',
    roe: 0,
    roic: 0,
    netMargin: 0,
    dy12m: 0,
    earningsGrowth5y: -5,
    netDebtToEbitda: 4.5,
    lpa: 0,
    sustainableDividendPerShare: 0,
  };

  const result = scoreAssetsForAporte(
    [zeroRoeAsset, goodAsset],
    [],
    [],
    INITIAL_STATE.prioritizationWeights,
    INITIAL_STATE.valuationSettings,
    105,
    4.5 // < 6 meses -> deve emitir alerta
  );

  assert.ok(result.reserveAlert !== null, 'Deve alertar quando reserva < 6 meses');
  assert.equal(result.candidates[0].asset.ticker, 'BOM3', 'Empresa rentável deve vencer empresa com ROE=0');
  assert.equal(result.candidates[0].suggestedShares, 5, 'R$ 105 / R$ 20 = 5 ações');
  assert.equal(result.candidates[0].suggestedAmount, 100);
  assert.equal(result.allocatedCash,100);
  assert.equal(result.remainingCash,5);
  const missing = scoreAssetsForAporte([{...goodAsset,netDebtToEbitda:undefined,roe:undefined,roic:undefined}],[],[],INITIAL_STATE.prioritizationWeights,INITIAL_STATE.valuationSettings,105,8);
  assert.equal(missing.candidates[0].breakdown.risk,0);
  assert.ok(missing.candidates[0].missingIndicators.includes('Dívida líquida/EBITDA'));
  assert.ok(missing.candidates[0].missingIndicators.includes('ROE'));
  assert.equal(missing.allocatedCash,0);
  assert.equal(missing.remainingCash,105);
  const bankMissing = scoreAssetsForAporte([{...goodAsset,isBankOrInsurer:true,basileiaIndex:undefined}],[],[],INITIAL_STATE.prioritizationWeights,INITIAL_STATE.valuationSettings,105,8);
  assert.equal(bankMissing.candidates[0].breakdown.risk,0);
  assert.ok(bankMissing.candidates[0].missingIndicators.includes('Basileia'));
  assert.equal(bankMissing.allocatedCash,0);

  assert.equal(result.candidates[1].suggestedShares,0);
  const multi = scoreAssetsForAporte([goodAsset,{...goodAsset,ticker:'OUTR3',price:3}],[],[],INITIAL_STATE.prioritizationWeights,INITIAL_STATE.valuationSettings,105,8);
  assert.ok(multi.candidates.reduce((sum,c)=>sum+c.suggestedAmount,0)<=105);
  assert.ok(multi.candidates.every(c=>Number.isInteger(c.suggestedShares)));
  assert.ok(Math.abs(multi.allocatedCash+multi.remainingCash-105)<1e-8);
  const empty = scoreAssetsForAporte([goodAsset],[],[],INITIAL_STATE.prioritizationWeights,INITIAL_STATE.valuationSettings,0,8);
  assert.equal(empty.allocatedCash,0);
  assert.equal(empty.remainingCash,0);
  const targetAssets=[goodAsset,{...goodAsset,ticker:'OUTR3',price:10}];
  const simulateTargets=(targets:Record<string,number>)=>scoreAssetsForAporte(targetAssets,[],[],INITIAL_STATE.prioritizationWeights,INITIAL_STATE.valuationSettings,100,8,targets);
  const targetPlan=simulateTargets({BOM3:40,OUTR3:60});
  assert.equal(targetPlan.targetError,null);
  assert.equal(targetPlan.candidates.find(c=>c.asset.ticker==='BOM3')?.suggestedAmount,40);
  assert.equal(targetPlan.candidates.find(c=>c.asset.ticker==='OUTR3')?.suggestedAmount,60);
  assert.equal(targetPlan.remainingCash,0);
  const invalidTargets: Record<string,number>[] = [{BOM3:70},{BOM3:-10,OUTR3:110},{DESCONHECIDO:100},{BOM3:NaN,OUTR3:100},{}];
  for(const invalid of invalidTargets){
    const rejected=simulateTargets(invalid);
    assert.ok(rejected.targetError);
    assert.equal(rejected.allocatedCash,0);
    assert.equal(rejected.remainingCash,100);
  }
  const single=simulateTargets({BOM3:0,OUTR3:100});
  assert.equal(single.candidates.find(c=>c.asset.ticker==='BOM3')?.suggestedShares,0);

  const existing = computePortfolioSummary(
    [goodAsset,{...goodAsset,ticker:'OUTR3',price:20}],
    [{id:'cap1',ticker:goodAsset.ticker,type:'compra',quantity:10,unitPrice:20,costs:0,date:'2026-01-01'},
     {id:'cap2',ticker:'OUTR3',type:'compra',quantity:40,unitPrice:20,costs:0,date:'2026-01-01'}],[]).positions;
  const capped = scoreAssetsForAporte([goodAsset],existing,[],INITIAL_STATE.prioritizationWeights,INITIAL_STATE.valuationSettings,500,8);
  assert.equal(capped.candidates[0].suggestedShares,3);
  assert.equal(capped.allocatedCash,60);
  assert.ok(capped.candidates[0].projectedAllocationPct<=25);
  assert.equal(capped.remainingCash,440);
  const uncertain=scoreAssetsForAporte([goodAsset],existing.map(p=>({...p,valuationEstimated:true})),[],INITIAL_STATE.prioritizationWeights,INITIAL_STATE.valuationSettings,500,8);
  assert.equal(uncertain.allocatedCash,0);
  assert.ok(result.candidates[0].warnings.some(w=>w.includes('Carteira inicial concentrada')));
  assert.ok(
    result.candidates[1].breakdown.quality < 20,
    `ROE=0 / ROIC=0 / Margem=0 devem penalizar qualidade (recebeu ${result.candidates[1].breakdown.quality})`
  );
  assert.ok(
    result.candidates[1].warnings.length >= 2,
    'Empresa com lucro zero e dívida > 3.5x deve gerar alertas explícitos'
  );
}

// 5. Auditoria das 13 Calculadoras Financeiras
{
  // Fisher real rate: (1.10 / 1.045) - 1 = 5.26315789%
  const realPct = calcFisherRealRate(10, 4.5);
  approxEqual(realPct, ((1.1 / 1.045) - 1) * 100, 1e-6, 'Equação de Fisher');

  // Juros compostos (0 aporte, 1000 @ 12% a.a. por 1 ano = 1120)
  const comp1 = calcCompoundInterest(1000, 0, 12, 1);
  approxEqual(comp1.finalBalance, 1120, 1e-2, 'Juros compostos 1 ano sem aportes');
  assert.equal(comp1.totalInvested, 1000);
  approxEqual(comp1.totalInterest, 120, 1e-2);

  // Renda passiva: 4000/mês = 48000/ano @ 8% = 600.000
  const passive = calcPassiveIncomeCapital(4000, 8);
  assert.equal(passive.annualIncome, 48000);
  if (passive.neededCapital === null) throw new Error('Capital necessario indisponivel');
  approxEqual(passive.neededCapital, 600000, 1e-4, 'Capital para renda passiva');

  // Independência financeira: 0 aporte com patrimônio inicial > 0 rendendo juros compostos reais
  const fireNoAporte = calcFinancialIndependence(4000, 4, 600000, 0, 7);
  assert.equal(fireNoAporte.neededCapital, 1200000);
  assert.equal(fireNoAporte.reachable, true, 'Deve atingir via capitalização mesmo com aporte 0');
  assert.ok(fireNoAporte.months > 110 && fireNoAporte.months < 130, 'Dobrar a 7% real leva ~10.2 anos');

  const fireImpossible = calcFinancialIndependence(4000, 4, 10000, 0, 0);
  assert.equal(fireImpossible.reachable, false, 'Sem juros e sem aportes, meta maior não é atingível');

  // Aporte mensal necessário com taxa real = 0% (não deve forçar 0.1%)
  const reqZero = calcRequiredMonthlyAporte(120000, 0, 10, 0);
  approxEqual(reqZero.requiredMonthly, 1000, 1e-4, 'Taxa real 0%: 120.000 / 120 meses = 1.000');

  // Reserva de emergência
  const resPlan = calcEmergencyReservePlan(3000, 6, 1500);
  assert.equal(resPlan.idealReserve, 18000);
  assert.equal(resPlan.monthsToBuild, 12);

  // Graham & Bazin & Margem
  approxEqual(calcGrahamFairPrice(2, 20)!, 30, 1e-6);
  assert.equal(calcGrahamFairPrice(-1, 20), null);
  approxEqual(calcBazinCeilingPrice(1.5, 6)!, 25, 1e-6);
  assert.equal(calcBazinCeilingPrice(1.5, 0), null);

  const margin = calcSafetyMarginPrice(100, 75, 20);
  assert.equal(margin.opportunityPrice, 80);
  assert.equal(margin.currentMarginPct, 25);

  // Dividendos
  const divCalc = calcAnnualDividends(1000, 1.2);
  assert.equal(divCalc.annualTotal, 1200);
  assert.equal(divCalc.monthlyAverage, 100);

  // Previdência privada (taxa líquida < taxa bruta)
  const prev = calcPrivatePension(10000, 500, 10, 1.5, 10);
  assert.ok(prev.feeImpact > 0 && prev.netBalance < prev.grossBalance, 'Taxa administrativa reduz saldo líquido');

  // Rebalanceamento
  const reb = calcPortfolioRebalance(10000, 5000, 5000, 5000, 40, 40, 20);
  assert.equal(reb.totalAfterAporte, 25000);
  assert.equal(reb.targetAcoes, 10000);
  assert.equal(reb.diffAcoes, 0);
  assert.equal(reb.targetFiis, 10000);
  assert.equal(reb.diffFiis, 5000);
  assert.equal(reb.targetRf, 5000);
  assert.equal(reb.diffRf, 0);

  // Rebalanceamento com metas zeradas não deve gerar NaN
  const rebZero = calcPortfolioRebalance(1000, 1000, 1000, 0, 0, 0, 0);
  assert.equal(Number.isFinite(rebZero.targetAcoes), true);

  // À vista vs Parcelado (VPL)
  // 10x de 300 = 3000 descontados a 1%/mês -> VPL ~ 2841.39 > 2700 à vista -> à vista compensa
  const vista = calcCashVsInstallments(2700, 3000, 10, 1);
  assert.equal(vista.betterCash, true);
  approxEqual(vista.installmentValue, 300, 1e-6);
  // Se à vista fosse 2900 > VPL (~2841.39), parcelado compensa
  const parcelado = calcCashVsInstallments(2900, 3000, 10, 1);
  assert.equal(parcelado.betterCash, false);
}

console.log('Todos os testes financeiros passaram com sucesso!');
