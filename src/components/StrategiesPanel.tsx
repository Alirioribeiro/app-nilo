import React, { useState } from 'react';
import {
  BookmarkCheck,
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
import { useToast } from './ui/Toast';

interface StrategyDef {
  id: string;
  title: string;
  subtitle: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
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
  const toast = useToast();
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
              className={`nilo-botao rounded-[16px] p-3.5 text-left border transition-colors flex items-center justify-between gap-3 ${
                isSelected
                  ? 'bg-petroleo text-superficie border-petroleo'
                  : 'bg-superficie text-texto border-divisor hover:bg-superficie-suave'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-petroleo-medio text-dourado'
                      : 'bg-superficie-suave text-petroleo border border-borda-sutil'
                  }`}
                >
                  <Icon size={24} />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-bold truncate">{s.title}</h3>
                  <p
                    className={`text-xs mt-0.5 truncate ${
                      isSelected ? 'text-superficie/80' : 'text-texto-secundario'
                    }`}
                  >
                    {s.subtitle}
                  </p>
                </div>
              </div>
              <ChevronRight
                size={18}
                className={`shrink-0 ${
                  isSelected ? 'text-superficie' : 'text-texto-secundario'
                }`}
              />
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="nilo-cartao p-5 space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-full bg-superficie-suave border border-borda-sutil text-petroleo flex items-center justify-center shrink-0">
              <active.Icon size={24} />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-texto">
                {active.title}
              </h3>
              <p className="text-xs text-texto-secundario">{active.subtitle}</p>
            </div>
          </div>

          <ul className="space-y-2 text-sm text-texto">
            {active.pillars.map((p, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="nilo-numero text-xs font-bold text-acao mt-0.5">
                  0{idx + 1}.
                </span>
                <span>{p}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => onOpenCalculator(active.linkedCalc)}
            className="nilo-botao w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-full bg-petroleo hover:bg-petroleo-medio text-superficie text-xs font-bold transition-colors"
          >
            Abrir calculadora vinculada
          </button>
        </div>

        <div className="nilo-cartao p-5 space-y-4">
          <h3 className="font-display text-base font-bold text-texto">
            Simulador de Cenário Estratégico (Retorno Real Estimado)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="text-xs font-semibold text-texto space-y-1">
              <span>Aporte mensal (R$)</span>
              <input
                type="number"
                min={50}
                value={simAporte}
                onChange={(e) => setSimAporte(Math.max(0, Number(e.target.value) || 0))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
              />
            </label>
            <label className="text-xs font-semibold text-texto space-y-1">
              <span>% Renda / % Cresc.</span>
              <input
                type="range"
                min={0}
                max={100}
                value={simPctDividendos}
                onChange={(e) => setSimPctDividendos(Number(e.target.value))}
                className="w-full accent-acao mt-2"
              />
              <span className="block text-[11px] text-texto-secundario nilo-numero">
                {simPctDividendos}% Renda · {100 - simPctDividendos}% Cresc.
              </span>
            </label>
            <label className="text-xs font-semibold text-texto space-y-1">
              <span>Horizonte (anos)</span>
              <input
                type="number"
                min={1}
                max={40}
                value={simYears}
                onChange={(e) => setSimYears(Math.max(1, Math.min(40, Number(e.target.value) || 1)))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-fundo border border-divisor p-3.5">
              <p className="text-xs text-texto-secundario">
                Patrimônio projetado em {simYears} anos
              </p>
              <p className="font-display text-lg font-bold text-texto nilo-numero mt-0.5">
                {formatBRL(projDivBal + projGrowthBal, hideValues)}
              </p>
            </div>
            <div className="rounded-xl bg-superficie-suave border border-borda-sutil p-3.5">
              <p className="text-xs text-texto-secundario">
                Renda passiva estimada do bloco Renda
              </p>
              <p className="font-display text-lg font-bold text-petroleo nilo-numero mt-0.5">
                {formatBRL(estMonthlyIncome, hideValues)}/mês
              </p>
              <p className="text-[11px] text-texto-secundario mt-0.5">
                Projeção educativa com premissas reais ({formatNumber(6.2, 1)}% e {formatNumber(7.8, 1)}% a.a.).
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => toast.success('Simulação salva.', active.title)}
              className="nilo-botao min-h-[44px] px-5 rounded-full bg-petroleo hover:bg-petroleo-medio text-superficie text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <BookmarkCheck size={16} aria-hidden="true" />
              <span>Salvar simulação</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
