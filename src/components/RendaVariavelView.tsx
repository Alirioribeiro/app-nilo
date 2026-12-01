import React, { useState } from 'react';
import {
  BarChart2,
  Calculator,
  Coins,
  FileText,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { NiloAppState } from '../types/nilo';
import {
  calcBazinCeilingPrice,
  calcGrahamFairPrice,
  calcSyntheticCoveredCall,
  calcSecuredPut,
  calcTargetPriceForTargetYield,
  calcYieldOnCost,
  calcSharesMissingForTargetIncome,
  formatBRL,
  formatNumber,
  formatPercent,
} from '../utils/finance';
import { AvatarPortrait } from './AvatarPortrait';

interface RendaVariavelViewProps {
  state: NiloAppState;
  onSelectTicker: (ticker: string) => void;
  isPremium?: boolean;
  onTogglePremium?: () => void;
}

type RVSubSection = 'calculadoras' | 'rankings' | 'formulas';
type CalcSubTab = 'dividendos' | 'valuation' | 'precopagar' | 'opcoes';
type RankingCriterion = 'dy' | 'pvp' | 'roe' | 'roic' | 'lpa';

export const RendaVariavelView: React.FC<RendaVariavelViewProps> = ({
  state,
  onSelectTicker,
  isPremium = false,
  onTogglePremium,
}) => {
  const [subSection, setSubSection] = useState<RVSubSection>('calculadoras');
  const [calcTab, setCalcTab] = useState<CalcSubTab>('dividendos');
  const [rankingCriterion, setRankingCriterion] = useState<RankingCriterion>('dy');

  const [divAnnualPS, setDivAnnualPS] = useState(1.2);
  const [avgPriceInput, setAvgPriceInput] = useState(10.5);
  const [currentPriceInput, setCurrentPriceInput] = useState(12.0);
  const [currentShares, setCurrentShares] = useState(500);
  const [targetMonthlyInc, setTargetMonthlyInc] = useState(1500);

  const [valLpa, setValLpa] = useState(1.8);
  const [valVpa, setValVpa] = useState(12.5);
  const [valAnnualDiv, setValAnnualDiv] = useState(1.2);
  const [valMinYield, setValMinYield] = useState(6.0);
  const [valTargetYield, setValTargetYield] = useState(8.0);

  const [maxPL, setMaxPL] = useState(15);
  const [maxPVP, setMaxPVP] = useState(1.5);
  const [minDY, setMinDY] = useState(6.0);

  const [optStockPrice, setOptStockPrice] = useState(25.0);
  const [optStrikePrice, setOptStrikePrice] = useState(27.0);
  const [optPremium, setOptPremium] = useState(1.2);
  const [optPutStrike, setOptPutStrike] = useState(24.0);
  const [optPutPremium, setOptPutPremium] = useState(1.0);

  const yoc = calcYieldOnCost(divAnnualPS, avgPriceInput);
  const currentDy = currentPriceInput > 0 ? (divAnnualPS / currentPriceInput) * 100 : 0;
  const missingIncomeData = calcSharesMissingForTargetIncome(
    targetMonthlyInc,
    currentShares,
    divAnnualPS,
    currentPriceInput
  );

  const graham = calcGrahamFairPrice(valLpa, valVpa);
  const bazin = calcBazinCeilingPrice(valAnnualDiv, valMinYield);
  const targetPriceForYield = calcTargetPriceForTargetYield(valAnnualDiv, valTargetYield);

  const coveredCall = calcSyntheticCoveredCall(optStockPrice, optStrikePrice, optPremium);
  const securedPut = calcSecuredPut(optPutStrike, optPutPremium);

  const assetsList = state.assets.length > 0 ? state.assets : [];
  const sortedRanking = [...assetsList].sort((a, b) => {
    if (rankingCriterion === 'dy') return (b.dy12m ?? 0) - (a.dy12m ?? 0);
    if (rankingCriterion === 'pvp') return (a.pvp ?? 99) - (b.pvp ?? 99);
    if (rankingCriterion === 'roe') return (b.roe ?? 0) - (a.roe ?? 0);
    if (rankingCriterion === 'roic') return (b.roic ?? 0) - (a.roic ?? 0);
    if (rankingCriterion === 'lpa') return (b.lpa ?? 0) - (a.lpa ?? 0);
    return 0;
  });

  const displayedRanking = isPremium ? sortedRanking : sortedRanking.slice(0, 5);

  return (
    <div className="space-y-4">
      <div className="rounded-[16px] bg-superficie-suave border border-borda-sutil p-3.5 flex items-start gap-3 text-xs text-texto">
        <ShieldAlert size={24} className="text-petroleo shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-petroleo">Aviso Importante</p>
          <p className="mt-0.5 text-texto-secundario">
            Simulação educativa, não é recomendação de compra ou venda. Os cálculos e rankings utilizam dados públicos e premissas informadas pelo usuário para fins estritamente analíticos.
          </p>
        </div>
      </div>

      <div className="nilo-cartao p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-superficie-suave border border-borda-sutil text-petroleo flex items-center justify-center shrink-0">
              <TrendingUp size={24} />
            </span>
            <h2 className="font-display text-lg font-bold text-texto">
              Renda Variável & Calculadoras
            </h2>
          </div>
          <p className="text-xs text-texto-secundario mt-1">
            Ferramentas avançadas de valuation, proventos, opções e rankings fundamentais.
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {(
            [
              ['calculadoras', 'Calculadoras', Calculator],
              ['rankings', 'Rankings', BarChart2],
              ['formulas', 'Fórmulas', FileText],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubSection(id)}
              className={`nilo-botao min-h-[44px] px-3.5 rounded-full text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                subSection === id
                  ? 'bg-petroleo text-superficie'
                  : 'bg-superficie-suave text-texto hover:bg-divisor'
              }`}
            >
              <Icon size={18} className="shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {subSection === 'calculadoras' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 nilo-cartao p-2">
            {(
              [
                ['dividendos', 'Dividendos & Yield on Cost'],
                ['valuation', 'Preço Teto & Graham'],
                ['precopagar', 'Quanto Pagar & Faixas'],
                ['opcoes', 'Opções (Call & Put)'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCalcTab(id)}
                className={`nilo-botao min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                  calcTab === id
                    ? 'bg-petroleo text-superficie'
                    : 'bg-superficie-suave text-texto hover:bg-divisor'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {calcTab === 'dividendos' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-1 nilo-cartao p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-texto flex items-center gap-2">
                  <Coins size={20} className="text-petroleo" />
                  <span>Parâmetros de Proventos</span>
                </h3>
                <div className="space-y-3">
                  <NumberInput label="Dividendo anual por ação/cota (R$)" value={divAnnualPS} onChange={setDivAnnualPS} step={0.05} />
                  <NumberInput label="Preço médio de compra (R$)" value={avgPriceInput} onChange={setAvgPriceInput} step={0.1} />
                  <NumberInput label="Cotação atual de mercado (R$)" value={currentPriceInput} onChange={setCurrentPriceInput} step={0.1} />
                  <NumberInput label="Quantidade atual em carteira" value={currentShares} onChange={setCurrentShares} />
                  <NumberInput label="Renda mensal-alvo desejada (R$)" value={targetMonthlyInc} onChange={setTargetMonthlyInc} step={100} />
                </div>
              </div>

              <div className="lg:col-span-2 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ResultCard
                    label="Yield on Cost (YoC)"
                    value={`${formatNumber(yoc, 2)}% a.a.`}
                    sub="Retorno com base no seu preço médio pago"
                    highlight
                  />
                  <ResultCard
                    label="Dividend Yield Atual (DY)"
                    value={`${formatNumber(currentDy, 2)}% a.a.`}
                    sub="Retorno com base na cotação de mercado atual"
                  />
                </div>

                <div className="nilo-cartao p-5 space-y-3">
                  <h4 className="font-display text-sm font-bold text-texto">
                    Meta de Renda Passiva ({formatBRL(targetMonthlyInc)}/mês)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div className="p-3.5 rounded-2xl bg-fundo border border-divisor">
                      <p className="text-[11px] text-texto-secundario">Renda anual atual</p>
                      <p className="font-display text-lg font-bold text-texto nilo-numero mt-0.5">
                        {formatBRL(currentShares * divAnnualPS)}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-fundo border border-divisor">
                      <p className="text-[11px] text-texto-secundario">Cotas faltantes</p>
                      <p className="font-display text-lg font-bold text-acao nilo-numero mt-0.5">
                        {missingIncomeData.sharesNeededForMissing} un.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-fundo border border-divisor">
                      <p className="text-[11px] text-texto-secundario">Capital necessário faltante</p>
                      <p className="font-display text-lg font-bold text-texto nilo-numero mt-0.5">
                        {formatBRL(missingIncomeData.missingCapital)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {calcTab === 'valuation' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-1 nilo-cartao p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-texto">
                  Parâmetros de Valuation
                </h3>
                <div className="space-y-3">
                  <NumberInput label="LPA (Lucro por Ação - R$)" value={valLpa} onChange={setValLpa} step={0.1} />
                  <NumberInput label="VPA (Valor Patrimonial - R$)" value={valVpa} onChange={setValVpa} step={0.5} />
                  <NumberInput label="Dividendo Anual Sustentável (R$)" value={valAnnualDiv} onChange={setValAnnualDiv} step={0.05} />
                  <NumberInput label="Retorno Mínimo Bazin (% a.a.)" value={valMinYield} onChange={setValMinYield} step={0.5} />
                  <NumberInput label="Cotação Atual de Referência (R$)" value={currentPriceInput} onChange={setCurrentPriceInput} step={0.5} />
                </div>
              </div>

              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="nilo-cartao p-5 space-y-3">
                  <h4 className="font-display text-sm font-bold text-texto">
                    Preço Justo de Graham
                  </h4>
                  <p className="text-xs text-texto-secundario">
                    Fórmula: <code className="bg-fundo px-1.5 py-0.5 rounded font-mono">√(22,5 × LPA × VPA)</code>
                  </p>
                  <div className="pt-2">
                    <p className="font-display text-2xl font-bold text-texto nilo-numero">
                      {graham !== null ? formatBRL(graham) : 'Inaplicável (LPA ou VPA ≤ 0)'}
                    </p>
                    {graham !== null && (
                      <p className="text-xs font-semibold mt-1 text-acao">
                        {currentPriceInput < graham
                          ? 'Abaixo do preço justo (potencial desconto)'
                          : 'Acima do preço justo de Graham'}
                      </p>
                    )}
                  </div>
                </div>

                <div className="nilo-cartao p-5 space-y-3">
                  <h4 className="font-display text-sm font-bold text-texto">
                    Preço-Teto de Bazin
                  </h4>
                  <p className="text-xs text-texto-secundario">
                    Fórmula: <code className="bg-fundo px-1.5 py-0.5 rounded font-mono">Dividendo ÷ (Yield Mínimo %)</code>
                  </p>
                  <div className="pt-2">
                    <p className="font-display text-2xl font-bold text-texto nilo-numero">
                      {bazin !== null ? formatBRL(bazin) : 'Informe dividendo > 0'}
                    </p>
                    {bazin !== null && (
                      <p className="text-xs font-semibold mt-1 text-acao">
                        {currentPriceInput <= bazin
                          ? 'Abaixo do preço-teto (dentro do yield desejado)'
                          : 'Acima do preço-teto Bazin'}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {calcTab === 'precopagar' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="nilo-cartao p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-texto">
                  Quanto Pagar para Atingir um DY Alvo
                </h3>
                <div className="space-y-3">
                  <NumberInput label="Dividendo Anual Esperado (R$)" value={valAnnualDiv} onChange={setValAnnualDiv} step={0.05} />
                  <NumberInput label="Dividend Yield Alvo Desejado (% a.a.)" value={valTargetYield} onChange={setValTargetYield} step={0.5} />
                </div>
                <div className="p-4 rounded-2xl bg-fundo border border-divisor">
                  <p className="text-xs text-texto-secundario">Preço máximo de compra</p>
                  <p className="font-display text-xl font-bold text-texto nilo-numero mt-1">
                    {targetPriceForYield !== null ? formatBRL(targetPriceForYield) : '—'}
                  </p>
                </div>
              </div>

              <div className="nilo-cartao p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-texto">
                  Faixas de Indicadores (Está Cara ou Barata?)
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  <NumberInput label="P/L Máximo" value={maxPL} onChange={setMaxPL} />
                  <NumberInput label="P/VP Máximo" value={maxPVP} onChange={setMaxPVP} step={0.1} />
                  <NumberInput label="DY Mínimo (%)" value={minDY} onChange={setMinDY} step={0.5} />
                </div>
                <p className="text-xs text-texto-secundario leading-relaxed">
                  Essas faixas são utilizadas para sinalizar visualmente se um ativo está negociando abaixo ou acima dos limites de conforto informados pelo investidor.
                </p>
              </div>
            </div>
          )}

          {calcTab === 'opcoes' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="nilo-cartao p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-texto">
                  Dividendo Sintético (Venda Coberta de Call)
                </h3>
                <div className="grid grid-cols-3 gap-2.5">
                  <NumberInput label="Preço da Ação (R$)" value={optStockPrice} onChange={setOptStockPrice} step={0.5} />
                  <NumberInput label="Strike / Exercício (R$)" value={optStrikePrice} onChange={setOptStrikePrice} step={0.5} />
                  <NumberInput label="Prêmio da Call (R$)" value={optPremium} onChange={setOptPremium} step={0.05} />
                </div>
                <div className="p-4 rounded-2xl bg-fundo border border-divisor space-y-2 nilo-numero">
                  <div className="flex justify-between text-xs">
                    <span className="text-texto-secundario">Retorno sobre o Capital (RoC):</span>
                    <span className="font-bold text-texto">{formatNumber(coveredCall.rocPct, 2)}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-texto-secundario">Preço Efetivo de Compra:</span>
                    <span className="font-bold text-texto">{formatBRL(coveredCall.effectiveBuyPrice)}</span>
                  </div>
                  <p className="text-[11px] text-texto-secundario pt-1 border-t border-divisor">
                    {coveredCall.riskNote}
                  </p>
                </div>
              </div>

              <div className="nilo-cartao p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-texto">
                  Compra Premiada (Venda de Put)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <NumberInput label="Strike da Put (R$)" value={optPutStrike} onChange={setOptPutStrike} step={0.5} />
                  <NumberInput label="Prêmio da Put (R$)" value={optPutPremium} onChange={setOptPutPremium} step={0.05} />
                </div>
                <div className="p-4 rounded-2xl bg-fundo border border-divisor space-y-2 nilo-numero">
                  <div className="flex justify-between text-xs">
                    <span className="text-texto-secundario">Retorno sobre o Capital (RoC):</span>
                    <span className="font-bold text-texto">{formatNumber(securedPut.rocPct, 2)}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-texto-secundario">Preço Efetivo de Aquisição:</span>
                    <span className="font-bold text-texto">{formatBRL(securedPut.effectiveBuyPrice)}</span>
                  </div>
                  <p className="text-[11px] text-texto-secundario pt-1 border-t border-divisor">
                    {securedPut.riskNote}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {subSection === 'rankings' && (
        <div className="space-y-4">
          <div className="nilo-cartao p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-texto">Critério de Ordenação:</span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['dy', 'Maiores DY'],
                    ['pvp', 'Menor P/VP'],
                    ['roe', 'Maior ROE'],
                    ['roic', 'Maior ROIC'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRankingCriterion(id)}
                    className={`nilo-botao min-h-[44px] px-3.5 py-1 rounded-full text-xs font-bold transition-colors ${
                      rankingCriterion === id
                        ? 'bg-petroleo text-superficie'
                        : 'bg-superficie-suave text-texto hover:bg-divisor'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {!isPremium && onTogglePremium && (
              <div className="flex items-center gap-2 text-xs text-acao font-semibold">
                <span>Exibindo top 5 ativos.</span>
                <button
                  type="button"
                  onClick={onTogglePremium}
                  className="min-h-[44px] px-2 underline hover:opacity-80"
                >
                  Ver todos
                </button>
              </div>
            )}
          </div>

          <div className="nilo-cartao overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-fundo text-texto-secundario border-b border-divisor">
                  <tr>
                    <th className="py-3 px-4 font-bold">#</th>
                    <th className="py-3 px-4 font-bold">Ativo</th>
                    <th className="py-3 px-4 font-bold">Setor</th>
                    <th className="py-3 px-4 font-bold text-right">Cotação</th>
                    <th className="py-3 px-4 font-bold text-right">DY (12m)</th>
                    <th className="py-3 px-4 font-bold text-right">P/VP</th>
                    <th className="py-3 px-4 font-bold text-right">ROE</th>
                    <th className="py-3 px-4 font-bold text-center">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divisor">
                  {displayedRanking.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-texto-secundario">
                        <div className="flex flex-col items-center gap-2">
                          <AvatarPortrait mood="analitico" size={44} alt="Sem ativos" />
                          <span>Nenhum ativo cadastrado na carteira ou watchlist.</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    displayedRanking.map((asset, idx) => (
                      <tr key={asset.ticker} className="hover:bg-fundo transition-colors">
                        <td className="py-3 px-4 font-bold text-texto-secundario nilo-numero">{idx + 1}</td>
                        <td className="py-3 px-4">
                          <span className="font-display font-bold text-petroleo">{asset.ticker}</span>
                          <p className="text-[11px] text-texto-secundario truncate max-w-[140px]">
                            {asset.name}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-texto-secundario">{asset.sector}</td>
                        <td className="py-3 px-4 text-right font-semibold nilo-numero text-texto">
                          {formatBRL(asset.price)}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold nilo-numero text-acao">
                          {formatPercent(asset.dy12m ?? 0)}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold nilo-numero text-texto">
                          {formatNumber(asset.pvp ?? 0, 2)}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold nilo-numero text-texto">
                          {formatPercent(asset.roe ?? 0)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => onSelectTicker(asset.ticker)}
                            className="nilo-botao min-h-[44px] px-3 rounded-xl bg-superficie-suave text-petroleo font-bold hover:bg-petroleo hover:text-superficie transition-colors"
                          >
                            Ver Ficha
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subSection === 'formulas' && (
        <div className="nilo-cartao p-5 space-y-4">
          <h3 className="font-display text-lg font-bold text-texto">
            Memória de Cálculo e Premissas Adotadas
          </h3>
          <div className="space-y-3 text-xs text-texto-secundario leading-relaxed">
            <div className="p-3.5 rounded-2xl bg-fundo border border-divisor">
              <p className="font-bold text-texto">1. Yield on Cost (YoC)</p>
              <p className="mt-0.5">
                Calculado dividindo o dividendo anual por ação pelo seu preço médio histórico pago (<code className="font-mono">Div Anual ÷ Preço Médio</code>). Demonstra o retorno real de caixa sobre o capital efetivamente aportado.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-fundo border border-divisor">
              <p className="font-bold text-texto">2. Preço Justo de Graham</p>
              <p className="mt-0.5">
                Fórmula clássica <code className="font-mono">√(22,5 × LPA × VPA)</code>. Indicada para empresas não financeiras com lucros e patrimônio positivos e consistentes.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-fundo border border-divisor">
              <p className="font-bold text-texto">3. Preço-Teto de Bazin</p>
              <p className="mt-0.5">
                Calculado dividindo o dividendo anual sustentável pelo retorno mínimo exigido em dividendos (<code className="font-mono">Dividendo ÷ Yield Mínimo</code>).
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-fundo border border-divisor">
              <p className="font-bold text-texto">4. Opções (Venda Coberta & Put)</p>
              <p className="mt-0.5">
                O Retorno sobre o Capital (RoC) mede o prêmio recebido em relação à cotação ou strike base. O preço efetivo representa a proteção parcial contra a oscilação do ativo no curto prazo.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const NumberInput: React.FC<{
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
}> = ({ label, value, onChange, step = 1, min = 0 }) => (
  <label className="text-xs font-semibold text-texto space-y-1 block">
    <span className="block truncate">{label}</span>
    <input
      type="number"
      step={step}
      min={min}
      value={value}
      onChange={(e) => {
        const parsed = Number(e.target.value);
        onChange(Number.isFinite(parsed) ? parsed : 0);
      }}
      className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor nilo-numero text-sm font-medium text-texto outline-none focus:ring-2 focus:ring-acao"
    />
  </label>
);

const ResultCard: React.FC<{
  label: string;
  value: string;
  sub?: string;
  highlight?: boolean;
}> = ({ label, value, sub, highlight }) => (
  <div
    className={`rounded-[16px] p-4 border ${
      highlight
        ? 'bg-superficie-suave text-texto border-borda-sutil'
        : 'bg-fundo text-texto border-divisor'
    }`}
  >
    <p className={`text-xs font-semibold ${highlight ? 'text-petroleo' : 'text-texto-secundario'}`}>
      {label}
    </p>
    <p className="mt-1 font-display text-xl font-bold nilo-numero text-texto">{value}</p>
    {sub && (
      <p className="mt-1 text-[11px] text-texto-secundario">
        {sub}
      </p>
    )}
  </div>
);
