import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Bot,
  Briefcase,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Coins,
  Compass,
  CreditCard,
  Eye,
  EyeOff,
  Flag,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  LineChart,
  PieChart,
  Plus,
  ReceiptText,
  RotateCcw,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  User,
  Wallet,
  Zap,
} from 'lucide-react';
import { STORE_CATALOG } from '../data/initialState';
import { DashboardWidgetConfig, MainTab, NiloAppState } from '../types/nilo';
import {
  computeMonthlyCashflow,
  computePortfolioSummary,
  formatBRL,
  formatNumber,
  formatPercent,
  getLevelInfo,
  scoreAssetsForAporte,
} from '../utils/finance';
import { TrendAreaChart } from './Charts';
import { AVATAR_PORTRAIT_URLS, MascotAvatarSVG } from './MascotAvatarSVG';

interface HomeDashboardProps {
  state: NiloAppState;
  unreadNotifications?: number;
  isAuthenticated?: boolean;
  onOpenNotifications?: () => void;
  onOpenAuth?: () => void;
  onToggleHideValues: () => void;
  onUpdateWidgets: (widgets: DashboardWidgetConfig[]) => void;
  onResetWidgets: () => void;
  onToggleAvatarOnHome: () => void;
  onNavigateTab: (tab: MainTab, subview?: string) => void;
  onSelectAsset: (ticker: string) => void;
  onOpenAssistant: () => void;
}

const ALLOCATION_COLORS = ['#03454F', '#007E89', '#00B8BD', '#6ADCE0'];

function formatDueShort(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

function getDueCountdown(isoDate: string): { label: string; urgent: boolean } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(due.getTime())) return { label: isoDate, urgent: false };
  const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { label: `Há ${Math.abs(diffDays)}d`, urgent: true };
  if (diffDays === 0) return { label: 'Vence hoje', urgent: true };
  if (diffDays === 1) return { label: 'Amanhã', urgent: true };
  return { label: `Em ${diffDays} dias`, urgent: diffDays <= 3 };
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  state,
  unreadNotifications = 0,
  isAuthenticated = false,
  onOpenNotifications,
  onOpenAuth,
  onToggleHideValues,
  onUpdateWidgets,
  onResetWidgets,
  onToggleAvatarOnHome,
  onNavigateTab,
  onSelectAsset,
  onOpenAssistant,
}) => {
  const [customizing, setCustomizing] = useState(false);
  const [showChart, setShowChart] = useState(false);
  const [homeAvatarBurst, setHomeAvatarBurst] = useState(false);
  const [homePortraitFailed, setHomePortraitFailed] = useState(false);
  const [heroSearch, setHeroSearch] = useState('');
  const [heroFocused, setHeroFocused] = useState(false);

  useEffect(() => {
    setHomePortraitFailed(false);
  }, [state.avatar.characterId]);

  const heroMatches = heroSearch.trim()
    ? state.assets
        .filter((a) => {
          const q = heroSearch.trim().toLowerCase();
          return (
            a.ticker.toLowerCase().includes(q) ||
            a.name.toLowerCase().includes(q) ||
            a.sector.toLowerCase().includes(q)
          );
        })
        .slice(0, 6)
    : [];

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
        state.dividends
      ),
    [state.assets, state.portfolioTransactions, state.dividends]
  );

  const portfolioTickers = useMemo(
    () => new Set(portfolio.positions.map((p) => p.ticker)),
    [portfolio.positions]
  );
  const aporteRanking = useMemo(
    () =>
      scoreAssetsForAporte(
        state.assets,
        portfolio.positions,
        state.pausedTickers,
        state.prioritizationWeights,
        state.valuationSettings,
        Math.max(0, state.profile.monthlyContributionGoal),
        cashflow.emergencyMonths
      ),
    [
      state.assets,
      portfolio.positions,
      state.pausedTickers,
      state.prioritizationWeights,
      state.valuationSettings,
      state.profile.monthlyContributionGoal,
      cashflow.emergencyMonths,
    ]
  );
  const top3Candidates = useMemo(
    () =>
      aporteRanking.candidates
        .filter((c) => portfolioTickers.has(c.asset.ticker) || state.radar.includes(c.asset.ticker))
        .slice(0, 3),
    [aporteRanking.candidates, portfolioTickers, state.radar]
  );

  const otherAssetsTotal = state.otherAssets.reduce((s, a) => s + a.estimatedValue, 0);
  const totalNetWorth = portfolio.totalMarketValue + otherAssetsTotal;

  const levelInfo = getLevelInfo(state.gamification.xp);
  const activeCharacter = STORE_CATALOG.find(
    (item) => item.category === 'avatar' && item.characterId === state.avatar.characterId
  );
  const characterDisplayName = activeCharacter
    ? activeCharacter.characterId === 'coruja'
      ? 'Coruja Nilo'
      : activeCharacter.name
    : 'Coruja Nilo';

  const pendingBills = useMemo(
    () =>
      state.transactions
        .filter((t) => t.type === 'despesa' && !t.paid)
        .sort((a, b) => (a.dueDate ?? a.date).localeCompare(b.dueDate ?? b.date))
        .slice(0, 4),
    [state.transactions]
  );

  const monthlyContributionDone = cashflow.aportesRealized;
  const monthlyContributionGoal = Math.max(1, state.profile.monthlyContributionGoal);
  const contributionGoalPct = Math.min(
    100,
    (monthlyContributionDone / monthlyContributionGoal) * 100
  );
  const contributionRemaining = Math.max(0, monthlyContributionGoal - monthlyContributionDone);

  const emergencyGoal = state.goals.find((g) => g.isEmergencyReserve);
  const emergencyCurrent = emergencyGoal?.currentAmount ?? 0;
  const emergencyTarget = emergencyGoal?.targetAmount ?? 0;
  const emergencyPct = emergencyTarget > 0 ? Math.min(100, (emergencyCurrent / emergencyTarget) * 100) : 0;

  const financialHealth = (() => {
    let pts = 0;
    if (cashflow.emergencyMonths >= 6) pts += 2;
    else if (cashflow.emergencyMonths >= 3) pts += 1;
    if (cashflow.salaryCommitmentPct <= 60) pts += 2;
    else if (cashflow.salaryCommitmentPct <= 80) pts += 1;
    if (cashflow.projectedBalance >= 0) pts += 1;
    if (pts >= 4)
      return {
        label: 'Boa',
        textTone: 'text-emerald-700 dark:text-emerald-300',
        iconTone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
      };
    if (pts >= 2)
      return {
        label: 'Em construção',
        textTone: 'text-amber-700 dark:text-amber-300',
        iconTone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
      };
    return {
      label: 'Atenção',
      textTone: 'text-rose-700 dark:text-rose-300',
      iconTone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    };
  })();

  const moveWidget = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= state.widgets.length) return;
    const copy = [...state.widgets];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onUpdateWidgets(copy);
  };

  const toggleWidget = (id: DashboardWidgetConfig['id']) => {
    onUpdateWidgets(
      state.widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w))
    );
  };

  const firstName = state.profile.name.trim().split(/\s+/)[0] || 'Investidor';

  // Nubank-inspired section container: full-width white hairline band on mobile, clean rounded card on desktop
  const sectionClass =
    'px-4 py-5 bg-white dark:bg-[#032127] border-b border-[#E2EFF0] dark:border-[#0E4A54] lg:rounded-[24px] lg:bg-white lg:dark:bg-[#052E36] lg:border lg:border-[#E2EFF0] lg:dark:border-[#0E4A54] lg:p-6 lg:shadow-[0_2px_10px_rgba(3,69,79,0.03)]';

  const quickActions = [
    {
      label: 'Aportes',
      Icon: CreditCard,
      onClick: () => onNavigateTab('investir', 'motor'),
    },
    {
      label: 'Lançar',
      Icon: Plus,
      onClick: () => onNavigateTab('bolso', 'lancamentos'),
    },
    {
      label: 'Buscar',
      Icon: Search,
      onClick: () => onNavigateTab('investir', 'buscar'),
    },
    {
      label: 'Calculadoras',
      Icon: Calculator,
      onClick: () => onNavigateTab('investir', 'calculadoras'),
    },
    {
      label: 'Academia',
      Icon: GraduationCap,
      onClick: () => onNavigateTab('conecta', 'academia'),
    },
    {
      label: 'Assistente',
      Icon: Bot,
      onClick: onOpenAssistant,
    },
  ];

  const renderWidget = (w: DashboardWidgetConfig) => {
    if (!w.visible) return null;

    switch (w.id) {
      case 'patrimonio':
        return (
          <section key={w.id} className={`lg:col-span-7 ${sectionClass} flex flex-col justify-between`}>
            <div>
              <button
                type="button"
                onClick={() => onNavigateTab('investir', 'carteira')}
                className="w-full flex items-center justify-between gap-3 text-left group min-h-[48px] sm:min-h-[36px]"
              >
                <span className="font-display text-lg font-extrabold text-[#03454F] dark:text-white">
                  Patrimônio total
                </span>
                <ChevronRight className="w-5 h-5 text-[#4E6F75] dark:text-[#9AC9CE] group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>

              <p className="mt-1 font-display text-[30px] sm:text-4xl font-extrabold tracking-tight text-[#03454F] dark:text-white tabular-nums leading-tight">
                {formatBRL(totalNetWorth, state.hideValues)}
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4E6F75] dark:text-[#9AC9CE] tabular-nums">
                <span>
                  B3: <strong className="text-[#03454F] dark:text-white">{formatBRL(portfolio.totalMarketValue, state.hideValues)}</strong>
                  {' · '}
                  <strong className={portfolio.totalReturnPct >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}>
                    {formatPercent(portfolio.totalReturnPct, true, state.hideValues)}
                  </strong>
                  {' · '}
                  Reserva & bens: {formatBRL(otherAssetsTotal, state.hideValues)}
                </span>

                <button
                  type="button"
                  onClick={() => setShowChart((v) => !v)}
                  className="min-h-[40px] sm:min-h-[32px] px-2.5 text-xs font-bold text-[#007E89] dark:text-[#00D2D6] hover:underline shrink-0"
                >
                  {showChart ? 'Ocultar gráfico' : 'Ver evolução'}
                </button>
              </div>
            </div>

            {showChart && (
              <div className="mt-4 pt-4 border-t border-[#E2EFF0] dark:border-[#0E4A54]">
                <TrendAreaChart
                  points={state.portfolioSnapshots.map((s) => ({
                    label: s.month,
                    value: s.marketValue,
                  }))}
                  secondaryPoints={state.portfolioSnapshots.map((s) => ({
                    label: s.month,
                    value: s.invested,
                  }))}
                  height={104}
                  hideValues={state.hideValues}
                  emptyMessage="Adicione fechamentos mensais em Investir > Carteira para visualizar o gráfico."
                />
              </div>
            )}
          </section>
        );

      case 'acessos_rapidos':
        return (
          <section
            key={w.id}
            className="lg:col-span-12 bg-white dark:bg-[#032127] lg:bg-transparent lg:dark:bg-transparent border-b border-[#E2EFF0] dark:border-[#0E4A54] lg:border-0 pb-5 pt-4 lg:py-0 space-y-4"
          >
            {/* Fileira horizontal de ações circulares estilo Nubank */}
            <div className="flex items-start gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar px-4 lg:px-1">
              {quickActions.map(({ label, Icon, onClick }) => (
                <button
                  key={label}
                  type="button"
                  onClick={onClick}
                  className="flex flex-col items-center gap-2 shrink-0 min-w-[68px] min-h-[48px] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8BD] rounded-2xl py-0.5"
                >
                  <span className="w-[64px] h-[64px] rounded-full bg-[#EEF6F7] dark:bg-[#083842] border border-[#E2EFF0] dark:border-[#0E4A54] group-hover:bg-[#D2F5F7] dark:group-hover:bg-[#0B4A56] text-[#03454F] dark:text-[#00D2D6] flex items-center justify-center transition-all group-active:scale-95">
                    <Icon className="w-6 h-6" />
                  </span>
                  <span className="text-xs font-bold text-[#03454F] dark:text-[#E4F5F6] text-center whitespace-nowrap">
                    {label}
                  </span>
                </button>
              ))}
            </div>

            {/* Barra horizontal suave assinatura (estilo "Meus Cartões" adaptada ao Nilo) */}
            <div className="px-4 lg:px-0">
              <button
                type="button"
                onClick={() => onNavigateTab('investir', 'carteira')}
                className="w-full min-h-[54px] rounded-2xl bg-[#EEF6F7] dark:bg-[#083842] hover:bg-[#E1F0F2] dark:hover:bg-[#0B4A56] border border-[#E2EFF0] dark:border-[#0E4A54] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Briefcase className="w-5 h-5 text-[#007E89] dark:text-[#00D2D6] shrink-0" />
                  <span className="text-sm font-extrabold text-[#03454F] dark:text-white truncate">
                    Minha Carteira & Ativos B3
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                  <span className="text-xs font-bold text-[#4E6F75] dark:text-[#9AC9CE]">
                    {portfolio.positions.length} ativos · {formatBRL(portfolio.totalMarketValue, state.hideValues)}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#4E6F75] dark:text-[#9AC9CE]" />
                </div>
              </button>
            </div>
          </section>
        );

      case 'jornada_avatar': {
        const homePortraitUrl = AVATAR_PORTRAIT_URLS[state.avatar.characterId];
        const animOn = state.avatar.animationsEnabled;
        const avatarQuote =
          cashflow.emergencyMonths >= 6
            ? `Reserva sólida e carteira alinhada ao seu plano, ${firstName}!`
            : `Continue firme nos aportes — faltam ${Math.max(0, levelInfo.nextLevelXp - state.gamification.xp)} XP para o próximo nível.`;

        return (
          <section
            key={w.id}
            className={`lg:col-span-5 ${sectionClass} flex flex-col justify-center`}
          >
            <div className="flex items-center gap-4">
              {state.avatar.showOnHome && (
                <button
                  type="button"
                  onClick={() => {
                    setHomeAvatarBurst(true);
                    window.setTimeout(() => setHomeAvatarBurst(false), 820);
                  }}
                  aria-label="Interagir com o mascote Nilo"
                  className="relative shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8BD] rounded-full cursor-pointer min-w-[48px] min-h-[48px]"
                >
                  <div className={homeAvatarBurst ? 'animate-nilo-celebrate' : ''}>
                    <div className={animOn ? 'animate-nilo-breathe' : ''}>
                      <div className={animOn ? 'animate-nilo-tilt' : ''}>
                        <div className="relative w-16 h-16 rounded-full overflow-hidden bg-[#03454F] border-2 border-[#B9E5E8] dark:border-[#00B8BD]/70">
                          {homePortraitUrl && !homePortraitFailed ? (
                            <img
                              src={homePortraitUrl}
                              alt="Mascote Nilo"
                              referrerPolicy="no-referrer"
                              onError={() => setHomePortraitFailed(true)}
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <MascotAvatarSVG
                                avatar={state.avatar}
                                size="sm"
                                preferPortrait={false}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </button>
              )}

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-extrabold text-[#03454F] dark:text-white truncate">
                    {characterDisplayName}
                  </h3>
                  <span className="text-xs font-bold text-[#007E89] dark:text-[#00D2D6] whitespace-nowrap shrink-0">
                    Nível {levelInfo.level} · {levelInfo.title}
                  </span>
                </div>

                <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] leading-snug line-clamp-2">
                  {avatarQuote}
                </p>

                <div className="pt-1">
                  <div className="h-1.5 rounded-full bg-[#EEF6F7] dark:bg-[#02252B] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#007E89] dark:bg-[#00B8BD] transition-all"
                      style={{ width: `${levelInfo.progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('conecta', 'jornada')}
                    className="font-bold text-[#007E89] dark:text-[#00D2D6] hover:underline min-h-[40px] sm:min-h-[32px] flex items-center gap-1"
                  >
                    <span>Jornada · {state.gamification.xp} XP</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('menu', 'avatar')}
                    className="font-bold text-[#4E6F75] dark:text-[#9AC9CE] hover:text-[#03454F] dark:hover:text-white min-h-[40px] sm:min-h-[32px] inline-flex items-center gap-1"
                  >
                    <Coins className="w-3.5 h-3.5 text-[#D99B26]" />
                    <span className="tabular-nums">{state.gamification.coins} moedas</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'meta_aportes':
        return (
          <section key={w.id} className={`lg:col-span-4 ${sectionClass} flex flex-col justify-between`}>
            <div>
              <button
                type="button"
                onClick={() => onNavigateTab('investir', 'motor')}
                className="w-full flex items-center justify-between gap-2 text-left group min-h-[44px] sm:min-h-[32px]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Flag className="w-5 h-5 text-[#007E89] dark:text-[#00D2D6] shrink-0" />
                  <h3 className="font-display text-base font-extrabold text-[#03454F] dark:text-white truncate">
                    Meta de aportes
                  </h3>
                </div>
                <ChevronRight className="w-5 h-5 text-[#4E6F75] dark:text-[#9AC9CE] shrink-0" />
              </button>

              <p className="mt-2 font-display text-2xl font-extrabold text-[#03454F] dark:text-white tabular-nums">
                {formatBRL(monthlyContributionDone, state.hideValues)}
              </p>
              <p className="mt-0.5 text-xs text-[#4E6F75] dark:text-[#9AC9CE] tabular-nums">
                Meta mensal de {formatBRL(monthlyContributionGoal, state.hideValues)} · {formatNumber(contributionGoalPct, 0)}% concluída
              </p>

              <div className="mt-3 h-1.5 rounded-full bg-[#EEF6F7] dark:bg-[#02252B] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#007E89] dark:bg-[#00B8BD] transition-all"
                  style={{ width: `${contributionGoalPct}%` }}
                />
              </div>
            </div>

            <p className="mt-3 text-xs text-[#4E6F75] dark:text-[#9AC9CE] tabular-nums">
              {contributionRemaining > 0
                ? `Faltam ${formatBRL(contributionRemaining, state.hideValues)} para atingir sua meta.`
                : 'Meta mensal de aportes alcançada.'}
            </p>
          </section>
        );

      case 'reserva_emergencia':
        return (
          <section key={w.id} className={`lg:col-span-4 ${sectionClass} flex flex-col justify-between`}>
            <div>
              <button
                type="button"
                onClick={() => onNavigateTab('bolso', 'metas')}
                className="w-full flex items-center justify-between gap-2 text-left group min-h-[44px] sm:min-h-[32px]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Shield className="w-5 h-5 text-[#007E89] dark:text-[#00D2D6] shrink-0" />
                  <h3 className="font-display text-base font-extrabold text-[#03454F] dark:text-white truncate">
                    Reserva de emergência
                  </h3>
                </div>
                <ChevronRight className="w-5 h-5 text-[#4E6F75] dark:text-[#9AC9CE] shrink-0" />
              </button>

              <p className="mt-2 font-display text-2xl font-extrabold text-[#03454F] dark:text-white tabular-nums">
                {formatBRL(emergencyCurrent, state.hideValues)}
              </p>
              <p className="mt-0.5 text-xs text-[#4E6F75] dark:text-[#9AC9CE] tabular-nums">
                Cobertura de {formatNumber(cashflow.emergencyMonths, 1)} meses · Base {formatBRL(cashflow.essentialExpenses, state.hideValues)}/mês
              </p>

              <div className="mt-3 h-1.5 rounded-full bg-[#EEF6F7] dark:bg-[#02252B] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#007E89] dark:bg-[#00B8BD] transition-all"
                  style={{ width: `${emergencyPct}%` }}
                />
              </div>
            </div>

            <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#007E89] dark:text-[#00D2D6] tabular-nums">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {emergencyPct >= 100
                ? 'Meta de proteção alcançada'
                : `Objetivo: ${formatBRL(emergencyTarget, state.hideValues)} (${formatNumber(emergencyPct, 0)}%)`}
            </p>
          </section>
        );

      case 'carteira_resumo': {
        const classes = portfolio.allocationByClass;
        return (
          <section key={w.id} className={`lg:col-span-4 ${sectionClass} flex flex-col justify-between`}>
            <button
              type="button"
              onClick={() => onNavigateTab('investir', 'carteira')}
              className="w-full flex items-center justify-between gap-2 text-left min-h-[44px] sm:min-h-[32px]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <PieChart className="w-5 h-5 text-[#007E89] dark:text-[#00D2D6] shrink-0" />
                <h3 className="font-display text-base font-extrabold text-[#03454F] dark:text-white truncate">
                  Distribuição de ativos
                </h3>
              </div>
              <ChevronRight className="w-5 h-5 text-[#4E6F75] dark:text-[#9AC9CE] shrink-0" />
            </button>

            {classes.length === 0 ? (
              <p className="mt-3 text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                Cadastre ativos na carteira para visualizar a distribuição por classe.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="flex items-center gap-1 h-2 w-full overflow-hidden rounded-full bg-[#EEF6F7] dark:bg-[#02252B]">
                  {classes.map((item, idx) => (
                    <div
                      key={item.label}
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(4, item.pct)}%`,
                        backgroundColor: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
                      }}
                    />
                  ))}
                </div>

                <div className="divide-y divide-[#E2EFF0] dark:divide-[#0E4A54]">
                  {classes.slice(0, 3).map((item, idx) => (
                    <div key={item.label} className="py-2 flex items-center justify-between gap-2 text-xs tabular-nums">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
                          }}
                        />
                        <span className="font-bold text-[#03454F] dark:text-white truncate">
                          {item.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-[#4E6F75] dark:text-[#9AC9CE]">
                          {formatBRL(item.value, state.hideValues)}
                        </span>
                        <span className="font-extrabold text-[#03454F] dark:text-[#00D2D6] w-9 text-right">
                          {formatNumber(item.pct, 0)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        );
      }

      case 'proximas_contas':
        return (
          <section key={w.id} className={`lg:col-span-6 ${sectionClass}`}>
            <button
              type="button"
              onClick={() => onNavigateTab('bolso', 'lancamentos')}
              className="w-full flex items-center justify-between gap-2 text-left min-h-[44px] sm:min-h-[32px] mb-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Calendar className="w-5 h-5 text-[#007E89] dark:text-[#00D2D6] shrink-0" />
                <h3 className="font-display text-base font-extrabold text-[#03454F] dark:text-white truncate">
                  Próximas contas
                </h3>
              </div>
              <div className="flex items-center gap-1 text-xs font-bold text-[#4E6F75] dark:text-[#9AC9CE] tabular-nums shrink-0">
                <span>{pendingBills.length} pendentes</span>
                <ChevronRight className="w-5 h-5" />
              </div>
            </button>

            {pendingBills.length === 0 ? (
              <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] py-2">
                Nenhuma conta pendente neste mês.
              </p>
            ) : (
              <div className="divide-y divide-[#E2EFF0] dark:divide-[#0E4A54]">
                {pendingBills.map((bill, idx) => {
                  const dueDate = bill.dueDate ?? bill.date;
                  const countdown = getDueCountdown(dueDate);
                  return (
                    <div
                      key={bill.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-10 h-10 rounded-full bg-[#EEF6F7] dark:bg-[#083842] text-[#007E89] dark:text-[#00D2D6] flex items-center justify-center shrink-0">
                          {idx % 2 === 0 ? (
                            <ReceiptText className="w-4 h-4" />
                          ) : (
                            <Zap className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#03454F] dark:text-white truncate">
                            {bill.title}
                          </p>
                          <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                            Vence em {formatDueShort(dueDate)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <p className="text-sm font-extrabold text-[#03454F] dark:text-white">
                          {formatBRL(bill.amount, state.hideValues)}
                        </p>
                        <p
                          className={`text-[11px] font-bold ${
                            countdown.urgent
                              ? 'text-rose-600 dark:text-rose-300'
                              : 'text-[#4E6F75] dark:text-[#9AC9CE]'
                          }`}
                        >
                          {countdown.label}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );

      case 'indicadores_mes':
        return (
          <section key={w.id} className={`lg:col-span-6 ${sectionClass}`}>
            <h3 className="font-display text-base font-extrabold text-[#03454F] dark:text-white mb-3">
              Resumo do mês
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onNavigateTab('investir', 'carteira')}
                className="rounded-2xl bg-[#EEF6F7] dark:bg-[#083842] p-3.5 text-left flex flex-col justify-between min-h-[100px] hover:bg-[#E1F0F2] dark:hover:bg-[#0B4A56] transition-colors"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#4E6F75] dark:text-[#9DE2E8]">
                  <LineChart className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6] shrink-0" />
                  <span>Dividendos</span>
                </div>
                <div className="mt-2 tabular-nums">
                  <p className="font-display text-lg font-extrabold text-[#03454F] dark:text-white">
                    {formatBRL(portfolio.dividendsCurrentMonth, state.hideValues)}
                  </p>
                  <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE]">
                    Acum. {formatBRL(portfolio.totalDividends, state.hideValues)}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('bolso', 'visao')}
                className="rounded-2xl bg-[#EEF6F7] dark:bg-[#083842] p-3.5 text-left flex flex-col justify-between min-h-[100px] hover:bg-[#E1F0F2] dark:hover:bg-[#0B4A56] transition-colors"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#4E6F75] dark:text-[#9DE2E8]">
                  <HeartHandshake className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6] shrink-0" />
                  <span>Saúde financeira</span>
                </div>
                <div className="mt-2 tabular-nums">
                  <p className={`font-display text-lg font-extrabold ${financialHealth.textTone}`}>
                    {financialHealth.label}
                  </p>
                  <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE]">
                    Comp. {formatNumber(cashflow.salaryCommitmentPct, 0)}% · {formatNumber(cashflow.emergencyMonths, 1)}m
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('bolso', 'visao')}
                className="rounded-2xl bg-[#EEF6F7] dark:bg-[#083842] p-3.5 text-left flex flex-col justify-between min-h-[100px] hover:bg-[#E1F0F2] dark:hover:bg-[#0B4A56] transition-colors"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#4E6F75] dark:text-[#9DE2E8]">
                  <Wallet className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6] shrink-0" />
                  <span>Saldo do mês</span>
                </div>
                <div className="mt-2 tabular-nums">
                  <p
                    className={`font-display text-lg font-extrabold ${
                      cashflow.projectedBalance >= 0
                        ? 'text-[#03454F] dark:text-white'
                        : 'text-rose-600 dark:text-rose-300'
                    }`}
                  >
                    {formatBRL(cashflow.projectedBalance, state.hideValues)}
                  </p>
                  <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE]">
                    Rec. {formatBRL(cashflow.totalIncomePlanned, state.hideValues)}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('investir', 'buscar')}
                className="rounded-2xl bg-[#EEF6F7] dark:bg-[#083842] p-3.5 text-left flex flex-col justify-between min-h-[100px] hover:bg-[#E1F0F2] dark:hover:bg-[#0B4A56] transition-colors"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#4E6F75] dark:text-[#9DE2E8]">
                  <Sparkles className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6] shrink-0" />
                  <span>Monitorados</span>
                </div>
                <div className="mt-2 tabular-nums">
                  <p className="font-display text-lg font-extrabold text-[#03454F] dark:text-white">
                    {portfolio.positions.length} ativos
                  </p>
                  <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE]">
                    {state.radar.length} radar · {state.favorites.length} fav.
                  </p>
                </div>
              </button>
            </div>
          </section>
        );

      case 'top3_aportes':
        return (
          <section key={w.id} className={`lg:col-span-12 ${sectionClass} space-y-3`}>
            <button
              type="button"
              onClick={() => onNavigateTab('investir', 'motor')}
              className="w-full flex items-center justify-between gap-3 text-left min-h-[44px] sm:min-h-[32px]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Sparkles className="w-5 h-5 text-[#007E89] dark:text-[#00D2D6] shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-display text-base font-extrabold text-[#03454F] dark:text-white truncate">
                    Top 3 · Priorização de aportes
                  </h3>
                  <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE] tabular-nums truncate">
                    Qualidade {state.prioritizationWeights.quality}% · Valuation {state.prioritizationWeights.valuation}% · Encaixe {state.prioritizationWeights.portfolioFit}%
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-[#4E6F75] dark:text-[#9AC9CE] shrink-0" />
            </button>

            {aporteRanking.reserveAlert && (
              <div className="rounded-xl bg-amber-500/12 border border-amber-500/25 px-3 py-2 text-[11px] font-medium text-amber-800 dark:text-amber-200">
                {aporteRanking.reserveAlert}
              </div>
            )}

            {top3Candidates.length === 0 ? (
              <div className="py-2 text-xs text-[#4E6F75] dark:text-[#9AC9CE] flex flex-wrap items-center justify-between gap-2">
                <span>
                  Nenhum ativo na carteira ou radar. Adicione ações ou FIIs para gerar o Top 3.
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('investir', 'buscar')}
                  className="min-h-[48px] sm:min-h-[36px] px-2 font-bold text-[#007E89] dark:text-[#00D2D6] hover:underline"
                >
                  Explorar ativos
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E2EFF0] dark:divide-[#0E4A54] lg:divide-y-0 lg:grid lg:grid-cols-3 lg:gap-3">
                {top3Candidates.map((cand, idx) => {
                  const inPortfolio = portfolioTickers.has(cand.asset.ticker);
                  const inRadar = state.radar.includes(cand.asset.ticker);
                  const originLabel =
                    inPortfolio && inRadar
                      ? 'Carteira + Radar'
                      : inPortfolio
                      ? 'Na carteira'
                      : 'No radar';
                  const upside = cand.valuation.upsidePct;
                  const upsideTone =
                    upside === null
                      ? 'text-[#4E6F75] dark:text-[#9AC9CE]'
                      : upside >= 15
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : upside >= 0
                      ? 'text-[#007E89] dark:text-[#00D2D6]'
                      : 'text-rose-600 dark:text-rose-300';

                  return (
                    <button
                      key={cand.asset.ticker}
                      type="button"
                      onClick={() => onSelectAsset(cand.asset.ticker)}
                      className="w-full min-h-[64px] py-3 lg:p-3.5 lg:rounded-2xl lg:bg-[#EEF6F7] lg:dark:bg-[#083842] hover:opacity-90 text-left transition-all flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-full bg-[#03454F] dark:bg-[#007E89] text-white flex flex-col items-center justify-center shrink-0">
                          <span className="text-[9px] font-bold text-[#B9E5E8] leading-none">
                            #{idx + 1}
                          </span>
                          <span className="font-display text-[11px] font-extrabold tracking-tight mt-0.5">
                            {cand.asset.ticker}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-[#03454F] dark:text-white truncate">
                            {cand.asset.name}
                          </p>
                          <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] truncate">
                            {originLabel} · {formatBRL(cand.asset.price, state.hideValues)}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0 tabular-nums">
                        <p className="font-display text-sm font-extrabold text-[#03454F] dark:text-[#00D2D6]">
                          {formatNumber(cand.totalScore, 0)} pts
                        </p>
                        <p className={`text-[11px] font-bold ${upsideTone}`}>
                          {upside !== null
                            ? `${upside >= 0 ? '+' : ''}${formatNumber(upside, 1)}% pot.`
                            : cand.valuation.verdict}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        );
    }
  };

  return (
    <div className="lg:space-y-5">
      {/* Banner Mobile Inspirado no Nubank com Identidade Exclusiva Turquesa Nilo */}
      <header className="lg:hidden bg-gradient-to-br from-[#03454F] to-[#007E89] dark:from-[#022A31] dark:to-[#03454F] text-white px-4 pt-4 pb-6">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenAuth}
            aria-label={isAuthenticated ? 'Gerenciar conta Google' : 'Entrar ou acessar conta Nilo'}
            className="w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <User className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleHideValues}
              aria-label={state.hideValues ? 'Exibir valores' : 'Ocultar valores'}
              className="min-w-[48px] min-h-[48px] rounded-full hover:bg-white/15 text-white flex items-center justify-center active:scale-95 transition-all"
            >
              {state.hideValues ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={onOpenAssistant}
              aria-label="Abrir Assistente Educativo Nilo"
              className="min-w-[48px] min-h-[48px] rounded-full hover:bg-white/15 text-white flex items-center justify-center active:scale-95 transition-all"
            >
              <HelpCircle className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={`Notificações (${unreadNotifications} não lidas)`}
              className="relative min-w-[48px] min-h-[48px] rounded-full hover:bg-white/15 text-white flex items-center justify-center active:scale-95 transition-all"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 && (
                <span className="absolute top-2 right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#00B8BD] text-[#022A31] text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="mt-5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-wider uppercase text-[#B9E5E8]">
              Nilo
            </p>
            <h1 className="font-display text-2xl font-extrabold text-white truncate leading-tight">
              Olá, {firstName}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setCustomizing((v) => !v)}
            className="min-h-[44px] px-3.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors"
            title="Organizar blocos da tela inicial"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{customizing ? 'Concluir' : 'Personalizar'}</span>
          </button>
        </div>
      </header>

      {/* Banner Portal Hero com Busca de Ativos (Desktop apenas) */}
      <section className="hidden lg:block relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#03454F] to-[#007E89] dark:from-[#022A31] dark:to-[#03454F] text-white px-8 py-8 shadow-sm">
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 260"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-15 object-cover"
          preserveAspectRatio="none"
        >
          {[60, 130, 200, 270, 340, 410, 480, 550, 620, 690, 760, 830, 900, 970, 1040, 1110].map(
            (x, i) => {
              const h = 45 + ((i * 37) % 90);
              const y = 180 - h - ((i * 19) % 45);
              return (
                <g key={x}>
                  <line x1={x} y1={y - 22} x2={x} y2={y + h + 22} stroke="#B9E5E8" strokeWidth="2" />
                  <rect
                    x={x - 9}
                    y={y}
                    width="18"
                    height={h}
                    rx="3"
                    fill={i % 3 === 0 ? '#00B8BD' : '#B9E5E8'}
                    fillOpacity="0.45"
                  />
                </g>
              );
            }
          )}
        </svg>

        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-5">
          <div className="flex items-center justify-center gap-3 text-sm text-[#B9E5E8] font-semibold">
            <span>Olá, {firstName}</span>
            <span aria-hidden="true">·</span>
            <span>Nível {levelInfo.level} ({levelInfo.title})</span>
          </div>

          <h1 className="font-display text-2xl xl:text-3xl font-extrabold tracking-tight leading-snug text-white">
            Pesquise pelo ativo desejado para acessar cotação, fundamentos e valuation
          </h1>

          <div className="relative max-w-2xl mx-auto">
            <div className="flex items-center bg-white dark:bg-[#022A31] rounded-full p-1.5 pl-5 shadow-md border border-white/20">
              <Search className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6] shrink-0 mr-2.5" />
              <input
                type="text"
                value={heroSearch}
                onFocus={() => setHeroFocused(true)}
                onBlur={() => window.setTimeout(() => setHeroFocused(false), 180)}
                onChange={(e) => setHeroSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (heroMatches.length > 0) {
                      onSelectAsset(heroMatches[0].ticker);
                      setHeroSearch('');
                    } else {
                      onNavigateTab('investir', 'buscar');
                    }
                  }
                }}
                placeholder="Pesquise pelo ativo desejado (ex: ITSA4, WEGE3, MXRF11)"
                className="flex-1 min-w-0 bg-transparent text-sm font-medium text-[#03454F] dark:text-white placeholder:text-[#4E6F75] dark:placeholder:text-[#9AC9CE] outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (heroMatches.length > 0) {
                    onSelectAsset(heroMatches[0].ticker);
                    setHeroSearch('');
                  } else {
                    onNavigateTab('investir', 'buscar');
                  }
                }}
                className="h-10 px-6 rounded-full bg-[#03454F] dark:bg-[#00B8BD] hover:brightness-110 text-white dark:text-[#022A31] text-xs font-extrabold tracking-wide transition-all shrink-0 shadow-sm"
              >
                Pesquisar
              </button>
            </div>

            {heroFocused && heroSearch.trim() && (
              <div className="absolute left-4 right-4 top-full mt-2 rounded-2xl bg-white dark:bg-[#022A31] text-[#03454F] dark:text-white border border-[#E2EFF0] dark:border-[#0E4A54] shadow-2xl p-2 text-left z-30">
                {heroMatches.length === 0 ? (
                  <button
                    type="button"
                    onMouseDown={() => onNavigateTab('investir', 'buscar')}
                    className="w-full px-3 py-2.5 text-xs font-semibold text-[#4E6F75] dark:text-[#9AC9CE] hover:bg-[#EEF6F7] dark:hover:bg-[#053B45] rounded-xl text-left"
                  >
                    Nenhum ativo correspondente encontrado. Ir para Pesquisa Avançada →
                  </button>
                ) : (
                  heroMatches.map((a) => (
                    <button
                      key={a.ticker}
                      type="button"
                      onMouseDown={() => {
                        onSelectAsset(a.ticker);
                        setHeroSearch('');
                      }}
                      className="w-full px-3 py-2 rounded-xl hover:bg-[#EEF6F7] dark:hover:bg-[#053B45] flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="px-2 py-0.5 rounded-lg bg-[#E4F5F6] dark:bg-[#084A56] text-[#03454F] dark:text-[#00D2D6] text-xs font-extrabold">
                          {a.ticker}
                        </span>
                        <span className="text-xs font-bold truncate">{a.name}</span>
                        <span className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE] hidden sm:inline">
                          {a.sector}
                        </span>
                      </div>
                      <span className="text-xs font-extrabold tabular-nums shrink-0">
                        {formatBRL(a.price, state.hideValues)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-[#B9E5E8] font-semibold mr-1">Mais buscados:</span>
            {['ITSA4', 'TAEE11', 'BBAS3', 'WEGE3', 'MXRF11', 'HGLG11']
              .filter((tk) => state.assets.some((a) => a.ticker === tk))
              .map((tk) => (
                <button
                  key={tk}
                  type="button"
                  onClick={() => onSelectAsset(tk)}
                  className="px-3 py-1 rounded-full bg-white/15 hover:bg-white hover:text-[#03454F] font-bold transition-colors"
                >
                  {tk}
                </button>
              ))}
            <button
              type="button"
              onClick={() => setCustomizing((v) => !v)}
              className="ml-2 px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 font-bold inline-flex items-center gap-1"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {customizing ? 'Concluir organização' : 'Personalizar tela'}
            </button>
          </div>
        </div>
      </section>

      {customizing && (
        <div className={`${sectionClass} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[#03454F] dark:text-white">
                Organizar blocos da tela inicial
              </h2>
              <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                Reordene ou oculte seções conforme sua preferência.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleAvatarOnHome}
                className="min-h-[48px] sm:min-h-[40px] px-3 py-1.5 rounded-xl bg-[#EEF6F7] dark:bg-[#083842] text-xs font-semibold text-[#03454F] dark:text-[#E4F5F6] flex items-center gap-1.5"
              >
                <Compass className="w-3.5 h-3.5" />
                Avatar: {state.avatar.showOnHome ? 'Ativo' : 'Oculto'}
              </button>
              <button
                type="button"
                onClick={onResetWidgets}
                className="min-h-[48px] sm:min-h-[40px] px-3 py-1.5 rounded-xl bg-[#03454F] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-semibold flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {state.widgets.map((widget, idx) => (
              <div
                key={widget.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#EEF6F7] dark:bg-[#083842] px-3 py-2"
              >
                <label className="flex items-center gap-2.5 text-xs font-semibold text-[#03454F] dark:text-[#E4F5F6] cursor-pointer min-w-0 min-h-[48px] sm:min-h-[32px]">
                  <input
                    type="checkbox"
                    checked={widget.visible}
                    onChange={() => toggleWidget(widget.id)}
                    className="w-5 h-5 accent-[#007E89]"
                  />
                  <span className="truncate">{widget.label}</span>
                </label>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveWidget(idx, -1)}
                    className="min-w-[48px] min-h-[48px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-xl hover:bg-[#D2F5F7] dark:hover:bg-[#0B4A56] disabled:opacity-30"
                    aria-label={`Mover ${widget.label} para cima`}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === state.widgets.length - 1}
                    onClick={() => moveWidget(idx, 1)}
                    className="min-w-[48px] min-h-[48px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-xl hover:bg-[#D2F5F7] dark:hover:bg-[#0B4A56] disabled:opacity-30"
                    aria-label={`Mover ${widget.label} para baixo`}
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-4">
        {state.widgets.map((w) => renderWidget(w))}
      </div>
    </div>
  );
};
