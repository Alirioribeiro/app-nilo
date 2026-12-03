import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Banknote,
  Calculator,
  Calendar,
  CalendarClock,
  Car,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CreditCard,
  Eye,
  EyeOff,
  Flag,
  Gamepad2,
  GraduationCap,
  Heart,
  Home,
  Layers,
  Lightbulb,
  Pencil,
  PlusCircle,
  Repeat,
  RotateCcw,
  Search,
  ShieldCheck,
  Tag,
  TrendingDown,
  TrendingUp,
  Utensils,
  Wallet,
} from 'lucide-react';
import {
  DashboardWidgetConfig,
  MainTab,
  NiloAppState,
  Transaction,
} from '../types/nilo';
import {
  computeMonthlyCashflow,
  computePortfolioSummary,
  formatBRL,
  formatNumber,
  formatPercent,
} from '../utils/finance';
import { AvatarPortrait, formatCompactUserName } from './AvatarPortrait';
import { NiloFusionIcon } from './ui/NiloIcons';
import { TransactionRow } from './ui/TransactionRow';
import { useToast } from './ui/Toast';

interface HomeDashboardProps {
  state: NiloAppState;
  unreadNotifications?: number;
  onOpenNotifications?: () => void;
  onToggleHideValues: () => void;
  onNavigateTab: (tab: MainTab, subview?: string) => void;
  onUpdateWidgets?: (widgets: DashboardWidgetConfig[]) => void;
  onResetWidgets?: () => void;
}

const DAILY_EDUCATIONAL_TIPS: { title: string; body: string }[] = [
  {
    title: 'Reserva antes de tudo',
    body: 'Manter de 3 a 6 meses dos seus gastos essenciais em liquidez diária protege seu planejamento contra imprevistos.',
  },
  {
    title: 'Regra dos pequenos gastos',
    body: 'Registrar despesas recorrentes ajuda a identificar vazamentos silenciosos no orçamento mensal.',
  },
  {
    title: 'Pague-se primeiro',
    body: 'Separar o valor da sua meta assim que a receita entra facilita manter constância nos aportes ao longo do ano.',
  },
  {
    title: 'Tempo a favor dos juros',
    body: 'Nos juros compostos, a regularidade mensal costuma pesar mais no longo prazo do que tentar acertar o momento exato.',
  },
  {
    title: 'Atenção à data de vencimento',
    body: 'Acompanhar contas próximas evita juros e multas desnecessários que consomem parte do seu orçamento.',
  },
];

const SHORTCUTS: {
  id: string;
  label: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
  tab: MainTab;
  subview: string;
}[] = [
  { id: 'aportes', label: 'Aportes', Icon: TrendingUp, tab: 'investir', subview: 'motor' },
  { id: 'lancar', label: 'Lançar', Icon: PlusCircle, tab: 'financas', subview: 'lancamentos' },
  { id: 'buscar', label: 'Buscar', Icon: Search, tab: 'investir', subview: 'buscar' },
  {
    id: 'calculadoras',
    label: 'Calculadoras',
    Icon: Calculator,
    tab: 'investir',
    subview: 'calculadoras',
  },
  { id: 'academia', label: 'Academia', Icon: GraduationCap, tab: 'academia', subview: 'academia' },
];

function formatDateShort(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

function getCategoryIcon(
  tx: Transaction
): React.ComponentType<{ size?: number; className?: string }> {
  const text = `${tx.title} ${tx.notes ?? ''}`.toLowerCase();
  if (
    tx.isSubscription ||
    /assinatura|streaming|netflix|spotify|prime|youtube|internet|clube|academia/.test(text)
  ) {
    return Repeat;
  }

  switch (tx.category) {
    case 'Moradia':
      return Home;
    case 'Alimentação':
      return Utensils;
    case 'Saúde':
      return Heart;
    case 'Transporte':
      return Car;
    case 'Educação':
      return GraduationCap;
    case 'Lazer':
      return Gamepad2;
    case 'Dívidas':
      return CreditCard;
    case 'Investimentos':
      return TrendingUp;
    default:
      if (tx.type === 'aporte' || tx.type === 'reserva') return TrendingUp;
      if (tx.type === 'receita') return Banknote;
      return Tag;
  }
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  state,
  onToggleHideValues,
  onNavigateTab,
  onUpdateWidgets,
  onResetWidgets,
}) => {
  const toast = useToast();
  const [editingWidgets, setEditingWidgets] = useState(false);

  const currentMonth = new Date().toISOString().slice(0, 7);
  const cashflow = useMemo(
    () => computeMonthlyCashflow(state, currentMonth),
    [state, currentMonth]
  );
  const portfolio = useMemo(
    () =>
      computePortfolioSummary(
        state.assets,
        state.portfolioTransactions,
        state.dividends, undefined, state.corporateActions
      ),
    [state.assets, state.portfolioTransactions, state.dividends, state.corporateActions]
  );

  const firstName = formatCompactUserName(state.profile.name);

  const monthlyContributionGoal = Math.max(1, state.profile.monthlyContributionGoal);
  const aportesProgressPct = Math.min(
    100,
    Math.round((Math.max(0, cashflow.aportesRealized) / monthlyContributionGoal) * 100)
  );
  const goalAchieved = aportesProgressPct >= 100;

  const emergencyGoal = state.goals.find((g) => g.isEmergencyReserve);
  const reserveTarget = Math.max(0, emergencyGoal?.targetAmount ?? 0);
  const reservePct =
    reserveTarget > 0
      ? Math.min(100, Math.round((cashflow.emergencyAmount / reserveTarget) * 100))
      : 0;

  const upcomingCommitments = useMemo(
    () =>
      state.transactions
        .filter((t) => t.type === 'despesa' && !t.paid)
        .sort((a, b) => (a.dueDate ?? a.date).localeCompare(b.dueDate ?? b.date))
        .slice(0, 3),
    [state.transactions]
  );

  const recentTransactions = useMemo(
    () =>
      [...state.transactions]
        .sort((a, b) => (b.dueDate ?? b.date).localeCompare(a.dueDate ?? a.date))
        .slice(0, 4),
    [state.transactions]
  );

  const dailyTip =
    DAILY_EDUCATIONAL_TIPS[new Date().getDate() % DAILY_EDUCATIONAL_TIPS.length];

  const otherAssetsTotal = state.otherAssets.reduce((s, a) => s + a.estimatedValue, 0);
  const investedReturnPct = portfolio.totalReturnPct;
  const isInvestedPositive = investedReturnPct >= 0;
  const isProjectedPositive = cashflow.projectedBalance >= 0;

  const totalFlow = Math.max(1, cashflow.totalIncomePlanned + cashflow.expensesPlanned);
  const incomePct = Math.round((cashflow.totalIncomePlanned / totalFlow) * 100);
  const expensePct = 100 - incomePct;

  const widgetMap = useMemo(() => {
    const map = new Map<DashboardWidgetConfig['id'], DashboardWidgetConfig>();
    for (const w of state.widgets) {
      map.set(w.id, w);
    }
    return map;
  }, [state.widgets]);

  const isWidgetVisible = (id: DashboardWidgetConfig['id']) =>
    widgetMap.get(id)?.visible ?? true;

  const getWidgetSize = (id: DashboardWidgetConfig['id']) =>
    widgetMap.get(id)?.size ?? 'M';

  const handleToggleWidget = (id: DashboardWidgetConfig['id']) => {
    if (!onUpdateWidgets) return;
    const prevWidgets = state.widgets.map((w) => ({ ...w }));
    const target = prevWidgets.find((w) => w.id === id);
    if (!target) return;
    const nextVisible = !target.visible;
    const nextWidgets = prevWidgets.map((w) =>
      w.id === id ? { ...w, visible: nextVisible } : w
    );
    onUpdateWidgets(nextWidgets);
    if (!nextVisible) {
      toast.info('Widget ocultado.', target.label, {
        actionLabel: 'Desfazer',
        onAction: () => {
          onUpdateWidgets(prevWidgets);
          toast.success('Widget restaurado.', target.label);
        },
      });
    } else {
      toast.success('Painel atualizado.', `${target.label} exibido na Início.`);
    }
  };

  const handleMoveWidget = (index: number, direction: -1 | 1) => {
    if (!onUpdateWidgets) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= state.widgets.length) return;
    const next = [...state.widgets];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    onUpdateWidgets(next);
    toast.success('Painel atualizado.', 'Ordem dos widgets salva.');
  };

  const handleResizeWidget = (
    id: DashboardWidgetConfig['id'],
    size: 'P' | 'M' | 'G'
  ) => {
    if (!onUpdateWidgets) return;
    const next = state.widgets.map((w) => (w.id === id ? { ...w, size } : w));
    onUpdateWidgets(next);
    toast.success('Painel atualizado.', `Tamanho ${size} aplicado.`);
  };

  const handleReset = () => {
    onResetWidgets?.();
    toast.info('Painel padrão restaurado.');
  };

  const renderWidgetById = (w: DashboardWidgetConfig) => {
    if (!w.visible) return null;
    const padClass = w.size === 'P' ? 'p-3.5' : w.size === 'G' ? 'p-6' : 'p-4 sm:p-5';

    switch (w.id) {
      case 'patrimonio':
        return (
          <section
            key={w.id}
            aria-label="Patrimônio investido"
            className={`rounded-[16px] bg-petroleo text-superficie ${padClass} border border-petroleo-medio relative overflow-hidden`}
            style={{
              backgroundImage:
                'radial-gradient(circle at 96% 108%, rgba(201, 162, 74, 0.22), transparent 55%)',
            }}
          >
            <button
              type="button"
              onClick={() => onNavigateTab('investir', 'carteira')}
              className="nilo-botao w-full text-left rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-superficie"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[13px] font-medium text-superficie/85">
                  <TrendingUp size={22} className="text-dourado shrink-0" />
                  <span>{portfolio.missingQuoteTickers.length > 0 ? 'Patrimônio estimado (sem cotação)' : 'Patrimônio investido'}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-superficie/90">
                  <span>Carteira</span>
                  <ChevronRight size={16} />
                </span>
              </div>

              <p className="mt-2 text-[28px] sm:text-[34px] font-bold tracking-tight text-superficie nilo-numero leading-tight">
                {portfolio.missingQuoteTickers.length > 0 ? '≈ ' : ''}{formatBRL(portfolio.totalMarketValue, state.hideValues)}
              </p>

              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-superficie/15 border border-superficie/20 px-3 py-1 text-[12px] font-semibold text-superficie nilo-numero">
                    {isInvestedPositive ? (
                      <TrendingUp size={14} className="text-dourado shrink-0" aria-hidden="true" />
                    ) : (
                      <TrendingDown size={14} className="text-dourado shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {portfolio.missingQuoteTickers.length ? 'Variação estimada' : formatPercent(investedReturnPct, true, state.hideValues).replace(/^-/, '−') + ' sobre custo'}
                    </span>
                  </span>
                  <span className="text-[12px] text-superficie/80 nilo-numero">
                    {portfolio.positions.length}{' '}
                    {portfolio.positions.length === 1 ? 'ativo' : 'ativos'}
                  </span>
                </div>

                {/* Mini gráfico de tendência sutil */}
                <svg
                  width="76"
                  height="28"
                  viewBox="0 0 76 28"
                  fill="none"
                  aria-hidden="true"
                  className="shrink-0 opacity-90"
                >
                  <path
                    d="M3 24 L22 17 L40 19 L58 9 L73 4"
                    stroke="#2A9D8F"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="22" cy="17" r="2.2" fill="#2A9D8F" />
                  <circle cx="40" cy="19" r="2.2" fill="#2A9D8F" />
                  <circle cx="58" cy="9" r="2.2" fill="#2A9D8F" />
                  <circle cx="73" cy="4" r="2.8" fill="#C9A24A" />
                </svg>
              </div>

              {otherAssetsTotal > 0 && w.size !== 'P' && (
                <p className="mt-2 text-[12px] text-superficie/80 nilo-numero">
                  Outros bens: {formatBRL(otherAssetsTotal, state.hideValues)}
                </p>
              )}
            </button>
          </section>
        );

      case 'indicadores_mes': {
        const donutRadius = 15.9155;
        const incomeDash = Math.max(4, Math.min(96, incomePct));
        const expenseDash = 100 - incomeDash;
        return (
          <div key={w.id} className="space-y-4">
            {/* Orçamento do mês com rosca compacta e Receitas/Despesas empilhadas */}
            <button
              type="button"
              onClick={() => onNavigateTab('financas', 'visao')}
              className={`nilo-cartao nilo-botao w-full ${padClass} text-left hover:border-acao/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-xl bg-superficie-suave border border-borda-sutil flex items-center justify-center text-petroleo shrink-0">
                    <Calendar size={22} />
                  </span>
                  <span className="text-[14px] font-bold text-petroleo">Orçamento do mês</span>
                </div>
                <ChevronRight size={18} className="text-texto-secundario" />
              </div>

              <div className="mt-3.5 flex items-center gap-4">
                <svg
                  width="68"
                  height="68"
                  viewBox="0 0 42 42"
                  role="img"
                  aria-label={`Receitas ${incomePct}% e Despesas ${expensePct}%`}
                  className="shrink-0"
                >
                  <circle
                    cx="21"
                    cy="21"
                    r={donutRadius}
                    fill="transparent"
                    stroke="#E2EFEB"
                    strokeWidth="5.5"
                  />
                  <circle
                    cx="21"
                    cy="21"
                    r={donutRadius}
                    fill="transparent"
                    stroke="#03454F"
                    strokeWidth="5.5"
                    strokeDasharray={`${incomeDash} ${100 - incomeDash}`}
                    strokeDashoffset="25"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="21"
                    cy="21"
                    r={donutRadius}
                    fill="transparent"
                    stroke="#C9A24A"
                    strokeWidth="5.5"
                    strokeDasharray={`${expenseDash} ${100 - expenseDash}`}
                    strokeDashoffset={`${25 - incomeDash}`}
                    strokeLinecap="round"
                  />
                </svg>

                <div className="flex-1 min-w-0 space-y-2 text-[13px] nilo-numero">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-texto-secundario font-medium">
                      <ArrowUp size={15} className="text-positivo shrink-0" />
                      <span>Receitas</span>
                    </span>
                    <span className="font-bold text-positivo truncate">
                      +{formatBRL(cashflow.totalIncomePlanned, state.hideValues)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-texto-secundario font-medium">
                      <ArrowDown size={15} className="text-negativo shrink-0" />
                      <span>Despesas</span>
                    </span>
                    <span className="font-bold text-negativo truncate">
                      −{formatBRL(cashflow.expensesPlanned, state.hideValues)}
                    </span>
                  </div>
                </div>
              </div>
            </button>
          </div>
        );
      }

      case 'carteira_resumo':
        return (
          <section
            key={w.id}
            aria-label="Proventos e Reserva"
            className="grid grid-cols-2 gap-3"
          >
            <button
              type="button"
              onClick={() => onNavigateTab('investir', 'proventos')}
              className={`nilo-cartao nilo-botao ${padClass} text-left flex flex-col justify-between gap-2.5 hover:border-acao/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-texto-secundario min-w-0">
                  <Banknote size={20} className="text-petroleo shrink-0" />
                  <span className="truncate">Proventos</span>
                </span>
                <ChevronRight size={16} className="text-texto-secundario shrink-0" />
              </div>
              <div className="nilo-numero min-w-0">
                <p className="text-[17px] sm:text-[18px] font-bold text-petroleo truncate">
                  {formatBRL(portfolio.dividendsCurrentMonth, state.hideValues)}
                </p>
                <p className="text-[11px] font-semibold text-positivo mt-0.5 truncate inline-flex items-center gap-0.5">
                  <ArrowUp size={12} aria-hidden="true" />
                  <span>Acum. +{formatBRL(portfolio.totalDividends, state.hideValues)}</span>
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('financas', 'metas')}
              className={`nilo-cartao nilo-botao ${padClass} text-left flex flex-col justify-between gap-2.5 hover:border-acao/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-texto-secundario min-w-0">
                  <ShieldCheck size={20} className="text-dourado-texto shrink-0" />
                  <span className="truncate">Reserva</span>
                </span>
                <ChevronRight size={16} className="text-texto-secundario shrink-0" />
              </div>
              <div className="nilo-numero min-w-0">
                <p className="text-[17px] sm:text-[18px] font-bold text-petroleo truncate">
                  {formatBRL(cashflow.emergencyAmount, state.hideValues)}
                </p>
                <p className="text-[11px] font-semibold text-positivo mt-0.5 truncate">
                  {reserveTarget > 0
                    ? `${reservePct}% da meta`
                    : `${formatNumber(cashflow.emergencyMonths, 1)} meses cobertos`}
                </p>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-fundo overflow-hidden">
                  <div
                    className="h-full rounded-full bg-turquesa transition-all"
                    style={{ width: `${Math.min(100, Math.max(6, reservePct))}%` }}
                  />
                </div>
              </div>
            </button>
          </section>
        );

      case 'meta_aportes':
        return (
          <section key={w.id} aria-label="Meta de aportes e Saldo" className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigateTab('financas', 'metas')}
              className={`nilo-cartao nilo-botao ${padClass} text-left flex flex-col justify-between gap-2.5 hover:border-acao/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-texto-secundario min-w-0">
                  <Flag size={20} className="text-petroleo shrink-0" />
                  <span className="truncate">Meta de aportes</span>
                </span>
                <ChevronRight size={16} className="text-texto-secundario shrink-0" />
              </div>
              <div className="nilo-numero min-w-0">
                <p className="text-[17px] sm:text-[18px] font-bold text-petroleo truncate">
                  {formatBRL(cashflow.aportesRealized, state.hideValues)}
                </p>
                <p className="text-[11px] font-medium text-texto-secundario mt-0.5 truncate">
                  {aportesProgressPct}% de{' '}
                  {formatBRL(state.profile.monthlyContributionGoal, state.hideValues)}
                </p>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-fundo overflow-hidden">
                  <div
                    className="h-full rounded-full bg-acao transition-all"
                    style={{ width: `${Math.min(100, Math.max(4, aportesProgressPct))}%` }}
                  />
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('financas', 'visao')}
              className={`nilo-cartao nilo-botao ${padClass} text-left flex flex-col justify-between gap-2.5 hover:border-acao/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-texto-secundario min-w-0">
                  <Wallet size={20} className="text-petroleo shrink-0" />
                  <span className="truncate">Saldo do mês</span>
                </span>
                <ChevronRight size={16} className="text-texto-secundario shrink-0" />
              </div>
              <div className="nilo-numero min-w-0">
                <p
                  className={`text-[17px] sm:text-[18px] font-bold truncate inline-flex items-center gap-1 ${
                    isProjectedPositive ? 'text-positivo' : 'text-negativo'
                  }`}
                >
                  {isProjectedPositive ? (
                    <ArrowUp size={16} aria-hidden="true" />
                  ) : (
                    <ArrowDown size={16} aria-hidden="true" />
                  )}
                  <span>
                    {isProjectedPositive ? '+' : '−'}
                    {formatBRL(Math.abs(cashflow.projectedBalance), state.hideValues)}
                  </span>
                </p>
                <p className="text-[11px] font-medium text-texto-secundario mt-0.5 truncate">
                  Disponível previsto
                </p>
              </div>
            </button>
          </section>
        );

      case 'reserva_emergencia':
        return (
          <button
            key={w.id}
            type="button"
            onClick={() => onNavigateTab('investir', 'motor')}
            className={`nilo-botao w-full rounded-[16px] bg-petroleo text-superficie ${padClass} border border-petroleo-medio flex items-center justify-between gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dourado`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded-xl bg-petroleo-medio border border-superficie/15 text-dourado flex items-center justify-center shrink-0">
                <NiloFusionIcon size={24} />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-bold text-superficie leading-tight">Nilo Fusion</p>
                <p className="text-[12px] text-superficie/80 mt-0.5 leading-snug">
                  Supercalculadora e simuladores de estratégia.
                </p>
              </div>
            </div>
            <span
              aria-hidden="true"
              className="w-11 h-11 rounded-full bg-dourado text-texto flex items-center justify-center shrink-0"
            >
              <ChevronRight size={20} />
            </span>
          </button>
        );

      case 'acessos_rapidos':
        return (
          <section key={w.id} aria-label="Atalhos rápidos" className="space-y-2">
            <h2 className="text-[14px] font-bold text-petroleo px-0.5">Atalhos</h2>
            <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
              {SHORTCUTS.map(({ id, label, Icon, tab, subview }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigateTab(tab, subview)}
                  className="nilo-cartao nilo-botao w-full min-w-0 min-h-[78px] px-2 py-3 flex flex-col items-center justify-center gap-1.5 text-center hover:border-acao/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
                >
                  <span className="w-10 h-10 rounded-xl bg-superficie-suave flex items-center justify-center text-petroleo shrink-0">
                    <Icon size={24} />
                  </span>
                  <span className="text-[12px] font-semibold text-petroleo leading-tight truncate max-w-full">
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </section>
        );

      case 'proximas_contas':
        return (
          <section key={w.id} aria-label="Próximos vencimentos" className={`nilo-cartao ${padClass} space-y-2.5`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-superficie-suave border border-borda-sutil flex items-center justify-center text-petroleo shrink-0">
                  <CalendarClock size={22} />
                </span>
                <h2 className="text-[14px] font-bold text-petroleo truncate">
                  Próximos vencimentos
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('financas', 'lancamentos')}
                className="min-h-[44px] px-2 text-[12px] font-semibold text-acao hover:underline inline-flex items-center shrink-0"
              >
                Gerenciar
              </button>
            </div>

            {upcomingCommitments.length === 0 ? (
              <div className="py-2 flex items-center gap-3">
                <AvatarPortrait mood="confiante" size={36} alt="Tudo em dia" />
                <p className="text-[12px] text-texto-secundario">
                  Nenhuma conta pendente de vencimento no momento.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-borda-sutil">
                {upcomingCommitments.map((tx) => {
                  const refDate = tx.dueDate ?? tx.date;
                  return (
                    <li key={tx.id}>
                      <button
                        type="button"
                        onClick={() => onNavigateTab('financas', 'lancamentos')}
                        className="nilo-botao w-full min-h-[48px] py-2.5 flex items-center justify-between gap-3 text-left hover:bg-fundo rounded-xl px-1 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-texto truncate">
                            {tx.title}
                          </p>
                          <p className="text-[11px] text-texto-secundario nilo-numero">
                            Vence em {formatDateShort(refDate)} · {tx.category}
                          </p>
                        </div>
                        <span className="text-[13px] font-bold text-negativo nilo-numero inline-flex items-center gap-0.5 shrink-0">
                          <ArrowDown size={14} aria-hidden="true" />
                          <span>−{formatBRL(tx.amount, state.hideValues)}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );

      case 'top3_aportes':
        return (
          <section key={w.id} aria-label="Últimas movimentações" className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h2 className="text-[14px] font-bold text-petroleo">Últimas movimentações</h2>
              <button
                type="button"
                onClick={() => onNavigateTab('financas', 'lancamentos')}
                className="min-h-[44px] px-2 text-[12px] font-semibold text-acao hover:underline inline-flex items-center"
              >
                Ver todas
              </button>
            </div>

            {recentTransactions.length === 0 ? (
              <div className="nilo-cartao p-5 flex flex-col items-center gap-2 text-center">
                <AvatarPortrait mood="analitico" size={44} alt="Nenhuma movimentação" />
                <p className="text-[12px] text-texto-secundario">
                  Nenhuma movimentação registrada ainda.
                </p>
              </div>
            ) : (
              <div className="nilo-cartao p-3 space-y-1.5">
                {recentTransactions.map((tx, idx) => {
                  const refDate = tx.dueDate ?? tx.date;
                  const isExpense = tx.type === 'despesa';
                  return (
                    <TransactionRow
                      key={tx.id}
                      icon={getCategoryIcon(tx)}
                      iconTone={idx % 2 === 0 ? 'accent-2' : 'accent'}
                      title={tx.title}
                      subtitle={`${formatDateShort(refDate)} · ${
                        tx.paid ? 'Pago' : 'Pendente'
                      }`}
                      category={tx.category}
                      amount={
                        isExpense
                          ? `−${formatBRL(Math.abs(tx.amount), state.hideValues)}`
                          : `+${formatBRL(Math.abs(tx.amount), state.hideValues)}`
                      }
                      amountTone={isExpense ? 'negative' : 'positive'}
                      onClick={() => onNavigateTab('financas', 'lancamentos')}
                    />
                  );
                })}
              </div>
            )}
          </section>
        );

      case 'jornada_avatar':
        return (
          <div key={w.id} className={`nilo-cartao ${padClass} flex items-start gap-3`}>
            <span className="w-11 h-11 rounded-xl bg-petroleo text-dourado flex items-center justify-center shrink-0">
              <Lightbulb size={24} />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-petroleo">
                Dica do dia · {dailyTip.title}
              </p>
              <p className="text-[12px] text-texto-secundario mt-0.5 leading-relaxed">
                {dailyTip.body}
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // Preserve visual flow while honoring user's persistent order/visibility from state.widgets
  const orderedWidgets = useMemo(() => {
    const known = new Set(state.widgets.map((w) => w.id));
    return state.widgets.filter((w) => known.has(w.id));
  }, [state.widgets]);

  const WIDGET_FRIENDLY_LABELS: Record<DashboardWidgetConfig['id'], string> = {
    patrimonio: 'Patrimônio investido',
    indicadores_mes: 'Orçamento do mês',
    carteira_resumo: 'Proventos e Reserva',
    meta_aportes: 'Meta de aportes e Saldo',
    reserva_emergencia: 'Banner Nilo Fusion',
    acessos_rapidos: 'Atalhos rápidos',
    proximas_contas: 'Próximos vencimentos',
    top3_aportes: 'Últimas movimentações',
    jornada_avatar: 'Dica do dia',
  };

  return (
    <div className="w-full max-w-[1120px] mx-auto space-y-4">
      {/* 1. Saudação com primeiro nome, mascote oficial e ocultar valores */}
      <section
        aria-label="Boas-vindas"
        className="nilo-cartao p-4 flex items-center justify-between gap-2.5"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="rounded-2xl bg-fundo border border-divisor p-1 shrink-0">
            <AvatarPortrait
              mood={goalAchieved ? 'conquista' : 'feliz'}
              size={44}
              alt="Coruja Nilo"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-[17px] sm:text-[20px] font-bold text-texto leading-tight truncate">
              Olá, {firstName}!
            </h1>
            <p className="text-[12px] text-texto-secundario mt-0.5 leading-snug">
              {goalAchieved
                ? 'Meta mensal de aportes atingida! Continue firme.'
                : 'Que bom te ver por aqui! Vamos cuidar do seu patrimônio hoje?'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleHideValues}
          aria-label={state.hideValues ? 'Mostrar valores' : 'Ocultar valores'}
          className="nilo-botao min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-xl bg-superficie-suave border border-borda-sutil text-petroleo text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 hover:bg-divisor/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
        >
          {state.hideValues ? <Eye size={19} /> : <EyeOff size={19} />}
          <span className="hidden sm:inline">{state.hideValues ? 'Mostrar' : 'Ocultar'}</span>
        </button>
      </section>

      {/* Widgets ordenados e persistidos */}
      {orderedWidgets.map((w) => renderWidgetById(w))}

      {/* Gerenciador persistente de Meus widgets */}
      <section aria-label="Meus widgets" className="nilo-cartao p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-superficie-suave border border-borda-sutil flex items-center justify-center text-petroleo shrink-0">
              <Layers size={22} />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-bold text-petroleo">Meus widgets</p>
              <p className="text-[11px] text-texto-secundario leading-snug">
                Personalize sua Início com os blocos que fazem sentido.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditingWidgets((v) => !v)}
            className="nilo-botao min-h-[44px] px-3.5 py-1.5 rounded-full bg-superficie-suave border border-borda-sutil text-[12px] font-semibold text-petroleo flex items-center gap-1.5 shrink-0 hover:bg-divisor/60"
          >
            <span>{editingWidgets ? 'Concluir' : 'Editar'}</span>
            <Pencil size={15} />
          </button>
        </div>

        {editingWidgets && (
          <div className="pt-3 border-t border-divisor space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-texto-secundario">
                Ative, reordene ou ajuste o tamanho (P/M/G) de cada bloco.
              </p>
              {onResetWidgets && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="nilo-botao min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-[11px] font-semibold text-petroleo inline-flex items-center gap-1.5 hover:bg-superficie-suave shrink-0"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Restaurar padrão</span>
                </button>
              )}
            </div>

            <div className="divide-y divide-divisor">
              {orderedWidgets.map((w, idx) => {
                const label = WIDGET_FRIENDLY_LABELS[w.id] ?? w.label;
                const active = isWidgetVisible(w.id);
                const currentSize = getWidgetSize(w.id);

                return (
                  <div
                    key={w.id}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleWidget(w.id)}
                      className={`nilo-botao min-h-[44px] px-3 py-1.5 rounded-xl text-[12px] font-semibold border transition-colors text-left flex-1 min-w-[160px] ${
                        active
                          ? 'bg-petroleo text-superficie border-petroleo'
                          : 'bg-fundo text-texto-secundario border-divisor'
                      }`}
                    >
                      {active ? '✓ ' : ''}
                      {label}
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      {(['P', 'M', 'G'] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => handleResizeWidget(w.id, sz)}
                          aria-label={`Tamanho ${sz} para ${label}`}
                          className={`min-h-[44px] min-w-[36px] px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                            currentSize === sz
                              ? 'bg-superficie-suave border-acao text-petroleo'
                              : 'bg-fundo border-divisor text-texto-secundario'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => handleMoveWidget(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Mover ${label} para cima`}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-fundo border border-divisor text-texto disabled:opacity-35"
                      >
                        <ChevronUp size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveWidget(idx, 1)}
                        disabled={idx === orderedWidgets.length - 1}
                        aria-label={`Mover ${label} para baixo`}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-fundo border border-divisor text-texto disabled:opacity-35"
                      >
                        <ChevronDown size={18} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
