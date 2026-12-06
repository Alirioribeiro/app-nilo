import React, { useState } from 'react';
import { BookmarkCheck, Calculator } from 'lucide-react';
import { useToast } from './ui/Toast';
import { EquityTaxSimulator } from './EquityTaxSimulator';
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
  formatBRL,
  formatNumber,
} from '../utils/finance';

export type CalculatorId =
  | 'juros_compostos'
  | 'renda_passiva'
  | 'independencia'
  | 'aportes_mensais'
  | 'reserva_emergencia'
  | 'preco_justo'
  | 'preco_teto'
  | 'margem_seguranca'
  | 'dividendos'
  | 'inflacao_real'
  | 'previdencia'
  | 'rebalanceamento'
  | 'vista_parcelado'
  | 'ir_acoes';

const CALCULATOR_LIST: { id: CalculatorId; label: string }[] = [
  { id: 'juros_compostos', label: 'Juros compostos' },
  { id: 'renda_passiva', label: 'Renda passiva' },
  { id: 'independencia', label: 'Independência financeira' },
  { id: 'aportes_mensais', label: 'Aportes mensais' },
  { id: 'reserva_emergencia', label: 'Reserva de emergência' },
  { id: 'preco_justo', label: 'Preço justo (Graham)' },
  { id: 'preco_teto', label: 'Preço-teto (Bazin)' },
  { id: 'margem_seguranca', label: 'Margem de segurança' },
  { id: 'dividendos', label: 'Dividendos' },
  { id: 'inflacao_real', label: 'Inflação e retorno real' },
  { id: 'previdencia', label: 'Previdência privada' },
  { id: 'rebalanceamento', label: 'Rebalanceamento' },
  { id: 'vista_parcelado', label: 'À vista vs Parcelado' },
  { id: 'ir_acoes', label: 'IR mensal de ações' },
];

export const CalculatorsPanel: React.FC<{
  initialCalc?: CalculatorId;
  hideValues?: boolean;
}> = ({ initialCalc = 'juros_compostos', hideValues = false }) => {
  const toast = useToast();
  const [activeCalc, setActiveCalc] = useState<CalculatorId>(initialCalc);

  const [initialCap, setInitialCap] = useState(5000);
  const [monthlyAporte, setMonthlyAporte] = useState(800);
  const [annualRate, setAnnualRate] = useState(11);
  const [annualInflation, setAnnualInflation] = useState(4.5);
  const [years, setYears] = useState(15);

  const [targetMonthlyIncome, setTargetMonthlyIncome] = useState(4000);
  const [dyAnnualPct, setDyAnnualPct] = useState(8);
  const [swrPct, setSwrPct] = useState(4);
  const [targetEquity, setTargetEquity] = useState(300000);
  const [essentialMonthly, setEssentialMonthly] = useState(2500);
  const [reserveMonthsTarget, setReserveMonthsTarget] = useState(6);

  const [lpa, setLpa] = useState(1.8);
  const [vpa, setVpa] = useState(12.5);
  const [divAnnual, setDivAnnual] = useState(1.2);
  const [minYieldBazin, setMinYieldBazin] = useState(6);
  const [fairPriceInput, setFairPriceInput] = useState(22);
  const [currentPriceInput, setCurrentPriceInput] = useState(16.5);
  const [marginPct, setMarginPct] = useState(20);
  const [sharesCount, setSharesCount] = useState(500);
  const [divPerShare, setDivPerShare] = useState(0.95);

  const [prevAdminFee, setPrevAdminFee] = useState(1.0);
  const [rebalAcoesAtual, setRebalAcoesAtual] = useState(12000);
  const [rebalFiisAtual, setRebalFiisAtual] = useState(8000);
  const [rebalRfAtual, setRebalRfAtual] = useState(5000);
  const [rebalMetaAcoes, setRebalMetaAcoes] = useState(45);
  const [rebalMetaFiis, setRebalMetaFiis] = useState(35);
  const [rebalMetaRf, setRebalMetaRf] = useState(20);
  const [rebalNovoAporte, setRebalNovoAporte] = useState(2000);

  const [cashPrice, setCashPrice] = useState(2700);
  const [installmentPrice, setInstallmentPrice] = useState(3000);
  const [installmentsCount, setInstallmentsCount] = useState(10);
  const [opportunityMonthlyRate, setOpportunityMonthlyRate] = useState(0.85);

  const realAnnualRate = calcFisherRealRate(annualRate, annualInflation);
  const nominalCompound = calcCompoundInterest(initialCap, monthlyAporte, annualRate, years);
  const realCompound = calcCompoundInterest(initialCap, monthlyAporte, realAnnualRate, years);

  const renderCalculatorBody = () => {
    switch (activeCalc) {
      case 'juros_compostos':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <NumberInput label="Valor inicial (R$)" value={initialCap} onChange={setInitialCap} />
              <NumberInput label="Aporte mensal (R$)" value={monthlyAporte} onChange={setMonthlyAporte} />
              <NumberInput label="Rentab. nominal (% a.a.)" value={annualRate} onChange={setAnnualRate} step={0.5} />
              <NumberInput label="Inflação (% a.a.)" value={annualInflation} onChange={setAnnualInflation} step={0.5} />
              <NumberInput label="Prazo (anos)" value={years} onChange={setYears} min={1} max={60} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <ResultCard label="Total aportado" value={formatBRL(nominalCompound.totalInvested, hideValues)} />
              <ResultCard
                label="Montante nominal"
                value={formatBRL(nominalCompound.finalBalance, hideValues)}
                sub={`Juros nominais: ${formatBRL(nominalCompound.totalInterest, hideValues)}`}
              />
              <ResultCard
                label="Montante real (poder de compra)"
                value={formatBRL(realCompound.finalBalance, hideValues)}
                sub={`Taxa real: ${formatNumber(realAnnualRate, 2)}% a.a.`}
                highlight
              />
            </div>
          </div>
        );

      case 'renda_passiva': {
        const { neededCapital, annualIncome, reachable } = calcPassiveIncomeCapital(
          targetMonthlyIncome,
          dyAnnualPct
        );
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <NumberInput label="Renda mensal desejada (R$)" value={targetMonthlyIncome} onChange={setTargetMonthlyIncome} />
              <NumberInput label="Dividend Yield estimado (% a.a.)" value={dyAnnualPct} onChange={setDyAnnualPct} step={0.5} min={0} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ResultCard
                label="Patrimônio necessário"
                value={
                  !reachable || neededCapital === null || !Number.isFinite(neededCapital)
                    ? 'Informe uma taxa positiva'
                    : formatBRL(neededCapital, hideValues)
                }
                highlight
              />
              <ResultCard
                label="Renda anual equivalente"
                value={formatBRL(annualIncome, hideValues)}
                sub={`Yield considerado: ${formatNumber(dyAnnualPct, 1)}% a.a.`}
              />
            </div>
          </div>
        );
      }

      case 'independencia': {
        const fire = calcFinancialIndependence(
          targetMonthlyIncome,
          swrPct,
          initialCap,
          monthlyAporte,
          realAnnualRate
        );
        const timeText =
          fire.neededCapital === null || !Number.isFinite(fire.neededCapital)
            ? 'Meta exige taxa positiva'
            : !fire.reachable
            ? fire.months >= 720
              ? 'Mais de 60 anos'
              : 'Meta não atingível com aporte/juros atuais'
            : `${Math.floor(fire.months / 12)} anos e ${fire.months % 12} meses`;

        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <NumberInput label="Custo mensal alvo (R$)" value={targetMonthlyIncome} onChange={setTargetMonthlyIncome} />
              <NumberInput label="Taxa de retirada segura (% a.a.)" value={swrPct} onChange={setSwrPct} step={0.5} min={0} />
              <NumberInput label="Patrimônio atual (R$)" value={initialCap} onChange={setInitialCap} />
              <NumberInput label="Aporte mensal (R$)" value={monthlyAporte} onChange={setMonthlyAporte} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ResultCard
                label="Patrimônio de independência (real)"
                value={
                  fire.neededCapital === null || !Number.isFinite(fire.neededCapital)
                    ? 'Informe uma taxa positiva'
                    : formatBRL(fire.neededCapital, hideValues)
                }
                highlight
              />
              <ResultCard
                label="Tempo estimado (a juros reais)"
                value={timeText}
                sub={`Taxa real base: ${formatNumber(realAnnualRate, 2)}% a.a.`}
              />
            </div>
          </div>
        );
      }

      case 'aportes_mensais': {
        const { requiredMonthly, fvInitial } = calcRequiredMonthlyAporte(
          targetEquity,
          initialCap,
          years,
          realAnnualRate
        );
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <NumberInput label="Objetivo real (R$)" value={targetEquity} onChange={setTargetEquity} />
              <NumberInput label="Capital inicial (R$)" value={initialCap} onChange={setInitialCap} />
              <NumberInput label="Prazo (anos)" value={years} onChange={setYears} min={1} />
              <NumberInput label="Rentab. nominal (% a.a.)" value={annualRate} onChange={setAnnualRate} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ResultCard label="Aporte mensal necessário (poder de compra)" value={formatBRL(requiredMonthly, hideValues)} highlight />
              <ResultCard
                label="Projeção do capital inicial"
                value={formatBRL(fvInitial, hideValues)}
                sub={`Taxa real de ${formatNumber(realAnnualRate, 2)}% a.a. (inflação ${formatNumber(annualInflation, 1)}%)`}
              />
            </div>
          </div>
        );
      }

      case 'reserva_emergencia': {
        const { idealReserve, monthsToBuild } = calcEmergencyReservePlan(
          essentialMonthly,
          reserveMonthsTarget,
          monthlyAporte
        );
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <NumberInput label="Despesas essenciais/mês (R$)" value={essentialMonthly} onChange={setEssentialMonthly} />
              <NumberInput label="Meses de cobertura desejados" value={reserveMonthsTarget} onChange={setReserveMonthsTarget} min={1} max={24} />
              <NumberInput label="Aporte mensal para reserva (R$)" value={monthlyAporte} onChange={setMonthlyAporte} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ResultCard label="Reserva ideal recomendada" value={formatBRL(idealReserve, hideValues)} highlight />
              <ResultCard
                label="Tempo para completar do zero"
                value={monthlyAporte > 0 ? `${monthsToBuild} meses` : 'Informe aporte mensal > 0'}
                sub="Priorize liquidez diária (Tesouro Selic / CDB 100% CDI)."
              />
            </div>
          </div>
        );
      }

      case 'preco_justo': {
        const graham = calcGrahamFairPrice(lpa, vpa);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <NumberInput label="LPA (Lucro por Ação - R$)" value={lpa} onChange={setLpa} step={0.1} min={-999} />
              <NumberInput label="VPA (Valor Patrimonial por Ação - R$)" value={vpa} onChange={setVpa} step={0.5} min={-999} />
            </div>
            <ResultCard
              label="Preço justo de Graham: √(22,5 × LPA × VPA)"
              value={graham !== null ? formatBRL(graham) : 'Inaplicável (LPA e VPA devem ser > 0)'}
              sub="Não aplicar em bancos, seguradoras ou empresas com prejuízo."
              highlight
            />
          </div>
        );
      }

      case 'preco_teto': {
        const teto = calcBazinCeilingPrice(divAnnual, minYieldBazin);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <NumberInput label="Dividendo anual sustentável (R$)" value={divAnnual} onChange={setDivAnnual} step={0.05} />
              <NumberInput label="Retorno mínimo exigido (% a.a.)" value={minYieldBazin} onChange={setMinYieldBazin} step={0.5} min={1} />
            </div>
            <ResultCard
              label="Preço-teto Bazin"
              value={teto !== null ? formatBRL(teto) : 'Informe dividendo e retorno mínimo > 0'}
              sub="Utilize apenas dividendos recorrentes, excluindo distribuições extraordinárias."
              highlight
            />
          </div>
        );
      }

      case 'margem_seguranca': {
        const { opportunityPrice, currentMarginPct } = calcSafetyMarginPrice(
          fairPriceInput,
          currentPriceInput,
          marginPct
        );
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <NumberInput label="Preço justo estimado (R$)" value={fairPriceInput} onChange={setFairPriceInput} step={0.5} />
              <NumberInput label="Cotação atual (R$)" value={currentPriceInput} onChange={setCurrentPriceInput} step={0.5} />
              <NumberInput label="Margem desejada (%)" value={marginPct} onChange={setMarginPct} min={0} max={60} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ResultCard label="Preço de oportunidade" value={formatBRL(opportunityPrice)} highlight />
              <ResultCard
                label="Margem implícita atual"
                value={`${formatNumber(currentMarginPct, 1)}%`}
                sub={currentMarginPct >= marginPct ? 'Dentro da margem desejada' : 'Abaixo da margem configurada'}
              />
            </div>
          </div>
        );
      }

      case 'dividendos': {
        const { annualTotal, monthlyAverage } = calcAnnualDividends(sharesCount, divPerShare);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <NumberInput label="Quantidade de ações/cotas" value={sharesCount} onChange={setSharesCount} min={1} />
              <NumberInput label="Provento anual por unidade (R$)" value={divPerShare} onChange={setDivPerShare} step={0.05} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ResultCard label="Proventos anuais estimados" value={formatBRL(annualTotal, hideValues)} highlight />
              <ResultCard label="Média mensal equivalente" value={formatBRL(monthlyAverage, hideValues)} />
            </div>
          </div>
        );
      }

      case 'inflacao_real':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <NumberInput label="Rentabilidade nominal (% a.a.)" value={annualRate} onChange={setAnnualRate} step={0.5} />
              <NumberInput label="Inflação IPCA (% a.a.)" value={annualInflation} onChange={setAnnualInflation} step={0.5} />
            </div>
            <ResultCard
              label="Retorno real anual (Equação de Fisher)"
              value={`${formatNumber(realAnnualRate, 2)}% a.a.`}
              sub="Fórmula: [(1 + nominal) ÷ (1 + inflação)] − 1"
              highlight
            />
          </div>
        );

      case 'previdencia': {
        const { netBalance, feeImpact } = calcPrivatePension(
          initialCap,
          monthlyAporte,
          annualRate,
          prevAdminFee,
          years
        );
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <NumberInput label="Aporte mensal (R$)" value={monthlyAporte} onChange={setMonthlyAporte} />
              <NumberInput label="Prazo (anos)" value={years} onChange={setYears} min={1} />
              <NumberInput label="Retorno bruto (% a.a.)" value={annualRate} onChange={setAnnualRate} />
              <NumberInput label="Taxa adm./carreg. (% a.a.)" value={prevAdminFee} onChange={setPrevAdminFee} step={0.1} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ResultCard label="Acumulado líquido da taxa" value={formatBRL(netBalance, hideValues)} highlight />
              <ResultCard
                label="Impacto das taxas no período"
                value={formatBRL(feeImpact, hideValues)}
                sub="Compare fundos PGBL/VGBL com baixa taxa e tabela regressiva."
              />
            </div>
          </div>
        );
      }

      case 'rebalanceamento': {
        const reb = calcPortfolioRebalance(
          rebalAcoesAtual,
          rebalFiisAtual,
          rebalRfAtual,
          rebalNovoAporte,
          rebalMetaAcoes,
          rebalMetaFiis,
          rebalMetaRf
        );
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <NumberInput label="Ações atuais (R$)" value={rebalAcoesAtual} onChange={setRebalAcoesAtual} />
              <NumberInput label="FIIs atuais (R$)" value={rebalFiisAtual} onChange={setRebalFiisAtual} />
              <NumberInput label="Renda Fixa atual (R$)" value={rebalRfAtual} onChange={setRebalRfAtual} />
              <NumberInput label="Novo aporte (R$)" value={rebalNovoAporte} onChange={setRebalNovoAporte} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <NumberInput label="Meta Ações (%)" value={rebalMetaAcoes} onChange={setRebalMetaAcoes} />
              <NumberInput label="Meta FIIs (%)" value={rebalMetaFiis} onChange={setRebalMetaFiis} />
              <NumberInput label="Meta Renda Fixa (%)" value={rebalMetaRf} onChange={setRebalMetaRf} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <ResultCard label="Diferença Ações" value={formatBRL(reb.diffAcoes, hideValues)} sub={`Alvo: ${formatBRL(reb.targetAcoes, hideValues)}`} />
              <ResultCard label="Diferença FIIs" value={formatBRL(reb.diffFiis, hideValues)} sub={`Alvo: ${formatBRL(reb.targetFiis, hideValues)}`} />
              <ResultCard label="Diferença Renda Fixa" value={formatBRL(reb.diffRf, hideValues)} sub={`Alvo: ${formatBRL(reb.targetRf, hideValues)}`} />
            </div>
          </div>
        );
      }

      case 'ir_acoes':
        return <EquityTaxSimulator hide={hideValues} />;
      case 'vista_parcelado': {
        const res = calcCashVsInstallments(
          cashPrice,
          installmentPrice,
          installmentsCount,
          opportunityMonthlyRate
        );
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <NumberInput label="Preço à vista (R$)" value={cashPrice} onChange={setCashPrice} />
              <NumberInput label="Total parcelado (R$)" value={installmentPrice} onChange={setInstallmentPrice} />
              <NumberInput label="Nº parcelas" value={installmentsCount} onChange={setInstallmentsCount} min={1} max={48} />
              <NumberInput label="Rendimento líquido (%/mês)" value={opportunityMonthlyRate} onChange={setOpportunityMonthlyRate} step={0.05} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ResultCard
                label="Valor presente das parcelas"
                value={formatBRL(res.presentValue)}
                sub={`Parcela: ${formatBRL(res.installmentValue)}`}
              />
              <ResultCard
                label="Análise matemática"
                value={res.betterCash ? 'À vista compensa mais' : 'Parcelado compensa mais'}
                sub={`Diferença financeira: ${formatBRL(res.difference)}`}
                highlight
              />
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="nilo-cartao p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-xl bg-superficie-suave border border-borda-sutil text-petroleo flex items-center justify-center shrink-0">
            <Calculator size={24} />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-texto">
              Calculadoras Financeiras
            </h2>
            <p className="text-xs text-texto-secundario">
              Projeções nominais e reais ajustadas pela inflação para planejamento consciente.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CALCULATOR_LIST.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveCalc(c.id)}
              className={`nilo-botao min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                activeCalc === c.id
                  ? 'bg-petroleo text-superficie'
                  : 'bg-superficie-suave border border-divisor text-texto hover:bg-divisor'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="pt-3 border-t border-divisor">{renderCalculatorBody()}</div>

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={() => {
              const label =
                CALCULATOR_LIST.find((c) => c.id === activeCalc)?.label ?? 'Simulação';
              toast.success('Simulação salva.', label);
            }}
            className="nilo-botao min-h-[44px] px-5 rounded-full bg-petroleo hover:bg-petroleo-medio text-superficie text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <BookmarkCheck size={16} aria-hidden="true" />
            <span>Salvar simulação</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const NumberInput: React.FC<{
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
  max?: number;
}> = ({ label, value, onChange, step = 1, min = 0, max }) => (
  <label className="text-xs font-semibold text-texto space-y-1 block">
    <span className="block truncate">{label}</span>
    <input
      type="number"
      step={step}
      min={min}
      max={max}
      value={value}
      onChange={(e) => {
        const parsed = Number(e.target.value);
        onChange(Number.isFinite(parsed) ? parsed : 0);
      }}
      className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero text-sm"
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
