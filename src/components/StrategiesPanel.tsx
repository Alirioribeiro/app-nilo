import React, { useState } from 'react';
import {
  ChevronRight,
  Coins,
  Compass,
  Layers,
  Scale,
  Shield,
  TrendingUp,
} from 'lucide-react';
import { formatBRL, formatNumber } from '../utils/finance';
import { CalculatorId } from './CalculatorsPanel';

interface StrategyDef {
  id: string;
  title: string;
  subtitle: string;
  Icon: React.ComponentType<{ className?: string }>;
  pillars: string[];
  linkedCalc: CalculatorId;
}

const STRATEGIES: StrategyDef[] = [
  {
    id: 'renda_passiva',
    title: 'Renda com Dividendos',
    subtitle: 'Foco em fluxo de caixa mensal e proventos recorrentes',
    Icon: Coins,
    pillars: [
      'Definição de meta mensal de renda e patrimônio necessário.',
      'Acompanhamento de Dividend Yield sustentável e Payout saudável.',
      'Reinvestimento contínuo de dividendos para acelerar o efeito bola de neve.',
    ],
    linkedCalc: 'renda_passiva',
  },
  {
    id: 'crescimento',
    title: 'Crescimento (Ganho de Capital)',
    subtitle: 'Empresas de alta qualidade, ROIC elevado e reinvestimento',
    Icon: TrendingUp,
    pillars: [
      'Priorização de empresas com alta rentabilidade sobre o capital (ROIC/ROE).',
      'Aportes regulares aproveitando o tempo como fator multiplicador.',
      'Projeção descontando a inflação para medir ganho real de patrimônio.',
    ],
    linkedCalc: 'juros_compostos',
  },
  {
    id: 'hibrida',
    title: 'Dividendos + Crescimento',
    subtitle: 'Equilíbrio entre renda passiva e valorização patrimonial',
    Icon: Layers,
    pillars: [
      'Combinação balanceada entre empresas pagadoras de dividendos, FIIs e crescimento.',
      'Distribuição flexível de aportes conforme oportunidades de preço e meta.',
      'Redução de volatilidade setorial sem abrir mão de fluxo de caixa mensal.',
    ],
    linkedCalc: 'aportes_mensais',
  },
  {
    id: 'alocacao',
    title: 'FIIs & Alocação Estratégica',
    subtitle: 'Renda imobiliária e diversificação por classes de ativos',
    Icon: Compass,
    pillars: [
      'Definição de percentuais-alvo entre Ações, FIIs, Renda Fixa e Internacional.',
      'Rebalanceamento preferencialmente via novos aportes (evitando giro e impostos).',
      'Monitoramento de concentração máxima por ativo e por setor.',
    ],
    linkedCalc: 'rebalanceamento',
  },
  {
    id: 'valor',
    title: 'Aportes Constantes (Valor & DCA)',
    subtitle: 'Construção disciplinada abaixo do valor intrínseco estimado',
    Icon: Scale,
    pillars: [
      'Aplicação criteriosa de Graham e Bazin conforme o setor da empresa.',
      'Margem de segurança configurável para mitigar erros de estimativa.',
      'Constância mensal para construir patrimônio no tempo sem tentar acertar o fundo.',
    ],
    linkedCalc: 'margem_seguranca',
  },
  {
    id: 'protecao',
    title: 'Proteção Patrimonial',
    subtitle: 'Mais segurança, reserva de liquidez e proteção contra inflação',
    Icon: Shield,
    pillars: [
      'Construção prioritária de 6 a 12 meses de reserva em liquidez diária.',
      'Proteção do poder de compra acima da inflação (títulos indexados ao IPCA e caixa).',
      'Educação sobre gestão de riscos, seguros essenciais e previdência eficiente.',
    ],
    linkedCalc: 'reserva_emergencia',
  },
];

export const StrategiesPanel: React.FC<{
  onOpenCalculator: (calcId: CalculatorId) => void;
  hideValues?: boolean;
}> = ({ onOpenCalculator, hideValues = false }) => {
  const [selectedId, setSelectedId] = useState<string>('renda_passiva');
  const [simAporte, setSimAporte] = useState(1200);
  const [simPctDividendos, setSimPctDividendos] = useState(50);
  const [simYears, setSimYears] = useState(10);

  const active = STRATEGIES.find((s) => s.id === selectedId) ?? STRATEGIES[0];

  const divPart = (simAporte * simPctDividendos) / 100;
  const growthPart = simAporte - divPart;
  const simulateFuture = (monthly: number, realRatePct: number, yrs: number) => {
    const r = Math.pow(1 + realRatePct / 100, 1 / 12) - 1;
    let bal = 0;
    for (let i = 0; i < yrs * 12; i++) bal = bal * (1 + r) + monthly;
    return bal;
  };
  const projDivBal = simulateFuture(divPart, 6.2, simYears);
  const projGrowthBal = simulateFuture(growthPart, 7.8, simYears);
  const estMonthlyIncome = (projDivBal * 0.08) / 12;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {STRATEGIES.map((s) => {
          const Icon = s.Icon;
          const isSelected = s.id === selectedId;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedId(s.id)}
              className={`rounded-[20px] p-3.5 text-left border transition-all flex items-center justify-between gap-3 ${
                isSelected
                  ? 'bg-[#033D46] text-white dark:bg-[#00B8BD] dark:text-[#022A31] border-transparent shadow-md'
                  : 'bg-white dark:bg-[#05363F] text-[#043840] dark:text-white border-[#DCEEEF] dark:border-[#0E4A54] hover:bg-[#F4FAFA] dark:hover:bg-[#074752] shadow-[0_2px_10px_rgba(3,61,70,0.04)]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-white/15 dark:bg-[#022A31]/15 text-white dark:text-[#022A31]'
                      : 'bg-[#D2F5F7] dark:bg-[#084A56] text-[#007E89] dark:text-[#00D2D6]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-extrabold truncate">{s.title}</h3>
                  <p
                    className={`text-xs mt-0.5 truncate ${
                      isSelected ? 'text-white/80 dark:text-[#022A31]/80' : 'text-[#4E6F75] dark:text-[#9AC9CE]'
                    }`}
                  >
                    {s.subtitle}
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 shrink-0 ${
                  isSelected ? 'text-white dark:text-[#022A31]' : 'text-[#4E6F75] dark:text-[#9AC9CE]'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Detalhe e Simulador da Estratégia Selecionada */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[22px] bg-white dark:bg-[#05363F] border border-[#DCEEEF] dark:border-[#0E4A54] p-5 space-y-4 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#D2F5F7] dark:bg-[#084A56] text-[#007E89] dark:text-[#00D2D6] flex items-center justify-center shrink-0">
              <active.Icon className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-display text-lg font-extrabold text-[#043840] dark:text-white">
                {active.title}
              </h3>
              <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">{active.subtitle}</p>
            </div>
          </div>

          <ul className="space-y-2 text-sm text-[#102F38] dark:text-[#E4F5F6]">
            {active.pillars.map((p, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono-num text-xs font-extrabold text-[#007E89] dark:text-[#00D2D6] mt-0.5">
                  0{idx + 1}.
                </span>
                <span>{p}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => onOpenCalculator(active.linkedCalc)}
            className="w-full sm:w-auto min-h-[48px] sm:min-h-[44px] px-4 py-2 rounded-xl bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-bold transition-opacity hover:opacity-95"
          >
            Abrir calculadora vinculada
          </button>
        </div>

        <div className="rounded-[22px] bg-white dark:bg-[#05363F] border border-[#DCEEEF] dark:border-[#0E4A54] p-5 space-y-4 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
          <h3 className="font-display text-base font-extrabold text-[#043840] dark:text-white">
            Simulador de Cenário Estratégico (Retorno Real Estimado)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="text-xs font-semibold space-y-1">
              <span>Aporte mensal (R$)</span>
              <input
                type="number"
                min={50}
                value={simAporte}
                onChange={(e) => setSimAporte(Math.max(0, Number(e.target.value) || 0))}
                className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#DCEEEF] dark:border-[#0E4A54] tabular-nums"
              />
            </label>
            <label className="text-xs font-semibold space-y-1">
              <span>% Renda / % Cresc.</span>
              <input
                type="range"
                min={0}
                max={100}
                value={simPctDividendos}
                onChange={(e) => setSimPctDividendos(Number(e.target.value))}
                className="w-full accent-[#007E89] mt-2"
              />
              <span className="block text-[11px] text-[#4E6F75] dark:text-[#9AC9CE] tabular-nums">
                {simPctDividendos}% Renda · {100 - simPctDividendos}% Cresc.
              </span>
            </label>
            <label className="text-xs font-semibold space-y-1">
              <span>Horizonte (anos)</span>
              <input
                type="number"
                min={1}
                max={40}
                value={simYears}
                onChange={(e) => setSimYears(Math.max(1, Math.min(40, Number(e.target.value) || 1)))}
                className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#DCEEEF] dark:border-[#0E4A54] tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#DCEEEF] dark:border-[#0E4A54] p-3.5">
              <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                Patrimônio projetado em {simYears} anos
              </p>
              <p className="font-display text-lg font-extrabold text-[#043840] dark:text-white tabular-nums mt-0.5">
                {formatBRL(projDivBal + projGrowthBal, hideValues)}
              </p>
            </div>
            <div className="rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#DCEEEF] dark:border-[#0E4A54] p-3.5">
              <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                Renda passiva estimada do bloco Renda
              </p>
              <p className="font-display text-lg font-extrabold text-[#007E89] dark:text-[#00D2D6] tabular-nums mt-0.5">
                {formatBRL(estMonthlyIncome, hideValues)}/mês
              </p>
              <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE] mt-0.5">
                Projeção educativa com premissas reais ({formatNumber(6.2, 1)}% e {formatNumber(7.8, 1)}% a.a.).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
