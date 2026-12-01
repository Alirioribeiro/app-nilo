import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Banknote,
  Calculator,
  Calendar,
  CalendarClock,
  Car,
  ChevronRight,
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
  Search,
  Tag,
  TrendingDown,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
} from 'lucide-react';
import { MainTab, NiloAppState, Transaction } from '../types/nilo';
import {
  computeMonthlyCashflow,
  computePortfolioSummary,
  formatBRL,
  formatPercent,
} from '../utils/finance';
import { AvatarPortrait, formatCompactUserName } from './AvatarPortrait';
import { TransactionRow } from './ui/TransactionRow';

interface HomeDashboardProps {
  state: NiloAppState;
  unreadNotifications?: number;
  onOpenNotifications?: () => void;
  onToggleHideValues: () => void;
  onNavigateTab: (tab: MainTab, subview?: string) => void;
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
}) => {
  const [editingWidgets, setEditingWidgets] = useState(false);
  const [visibleWidgets, setVisibleWidgets] = useState({
    orcamento: true,
    vencimentos: true,
    movimentacoes: true,
    dica: true,
  });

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

  const firstName = formatCompactUserName(state.profile.name);

  const monthlyContributionGoal = Math.max(1, state.profile.monthlyContributionGoal);
  const aportesProgressPct = Math.min(
    100,
    Math.round((Math.max(0, cashflow.aportesRealized) / monthlyContributionGoal) * 100)
  );
  const goalAchieved = aportesProgressPct >= 100;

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
        .sort((a, b) => (b.dueDate ?? b.date).localeCompare(a.dueDate ?? b.date))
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

  return (
    <div className="w-full max-w-[1120px] mx-auto space-y-4">
      {/* 1. Saudação com primeiro nome, mascote oficial e ocultar valores */}
      <section
        aria-label="Boas-vindas"
        className="nilo-cartao p-4 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <AvatarPortrait
            mood={goalAchieved ? 'conquista' : 'feliz'}
            size={48}
            alt="Coruja Nilo"
          />
          <div className="min-w-0">
            <h1 className="text-[18px] sm:text-[20px] font-bold text-texto leading-tight truncate">
              Olá, {firstName}!
            </h1>
            <p className="text-[12px] text-texto-secundario mt-0.5 leading-snug">
              {goalAchieved
                ? 'Meta mensal de aportes atingida! Continue firme.'
                : 'Seu painel de patrimônio e finanças do mês.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleHideValues}
          aria-label={state.hideValues ? 'Mostrar valores' : 'Ocultar valores'}
          className="nilo-botao min-h-[44px] min-w-[44px] px-3 rounded-xl bg-superficie-suave border border-borda-sutil text-petroleo text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0 hover:bg-divisor/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
        >
          {state.hideValues ? <Eye size={20} /> : <EyeOff size={20} />}
          <span>{state.hideValues ? 'Mostrar' : 'Ocultar'}</span>
        </button>
      </section>

      {/* 2. Patrimônio investido (separado do orçamento mensal) */}
      <section
        aria-label="Patrimônio investido"
        className="rounded-[16px] bg-petroleo text-superficie p-5 border border-petroleo-medio"
      >
        <button
          type="button"
          onClick={() => onNavigateTab('investir', 'carteira')}
          className="nilo-botao w-full text-left rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-superficie"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[13px] font-medium text-superficie/85">
              <TrendingUp size={24} className="text-dourado shrink-0" />
              <span>Patrimônio investido</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-superficie/90">
              <span>Carteira</span>
              <ChevronRight size={16} />
            </span>
          </div>

          <p className="mt-2 text-[30px] sm:text-[34px] font-bold tracking-tight text-superficie nilo-numero leading-tight">
            {formatBRL(portfolio.totalMarketValue, state.hideValues)}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-superficie/85">
            <span className="inline-flex items-center gap-1.5 font-semibold nilo-numero">
              {isInvestedPositive ? (
                <TrendingUp size={16} className="text-dourado shrink-0" aria-hidden="true" />
              ) : (
                <TrendingDown size={16} className="text-dourado shrink-0" aria-hidden="true" />
              )}
              <span>
                {formatPercent(investedReturnPct, true, state.hideValues).replace(/^-/, '−')} acumulado
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {portfolio.positions.length}{' '}
                {portfolio.positions.length === 1 ? 'ativo' : 'ativos'}
              </span>
            </span>

            {otherAssetsTotal > 0 && (
              <span className="text-[12px] text-superficie/80 nilo-numero">
                Outros bens: {formatBRL(otherAssetsTotal, state.hideValues)}
              </span>
            )}
          </div>
        </button>
      </section>

      {/* 3. Indicadores em grade (Proventos, Meta de aportes, Saldo do orçamento) */}
      <section aria-label="Resumo financeiro" className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('investir', 'carteira')}
          className="nilo-cartao nilo-botao p-4 text-left flex flex-col justify-between gap-2.5 hover:border-acao/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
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
          className="nilo-cartao nilo-botao p-4 text-left flex flex-col justify-between gap-2.5 hover:border-acao/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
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
              {aportesProgressPct}% de {formatBRL(state.profile.monthlyContributionGoal, state.hideValues)}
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
          className="col-span-2 md:col-span-1 nilo-cartao nilo-botao p-4 text-left flex flex-col justify-between gap-2.5 hover:border-acao/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-texto-secundario min-w-0">
              <Wallet size={20} className="text-petroleo shrink-0" />
              <span className="truncate">Saldo do orçamento</span>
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
              Disponível previsto no mês
            </p>
          </div>
        </button>
      </section>

      {/* 4. Orçamento do mês (separado do patrimônio investido) */}
      {visibleWidgets.orcamento && (
        <button
          type="button"
          onClick={() => onNavigateTab('financas', 'visao')}
          className="nilo-cartao nilo-botao w-full p-4 text-left hover:border-acao/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-superficie-suave border border-borda-sutil flex items-center justify-center text-petroleo shrink-0">
                <Calendar size={24} />
              </span>
              <span className="text-[14px] font-bold text-petroleo">Orçamento do mês</span>
            </div>
            <ChevronRight size={18} className="text-texto-secundario" />
          </div>

          <div className="mt-3.5 space-y-2.5">
            <div
              className="h-3 w-full rounded-full bg-fundo border border-divisor overflow-hidden flex"
              role="img"
              aria-label={`Receitas ${incomePct}% e Despesas ${expensePct}%`}
            >
              <div className="h-full bg-petroleo" style={{ width: `${incomePct}%` }} />
              <div className="h-full bg-dourado" style={{ width: `${expensePct}%` }} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[13px] nilo-numero">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-fundo px-3 py-2 border border-divisor">
                <span className="flex items-center gap-1.5 text-texto-secundario font-medium">
                  <ArrowUp size={15} className="text-positivo" />
                  Receitas ({incomePct}%)
                </span>
                <span className="font-bold text-positivo">
                  +{formatBRL(cashflow.totalIncomePlanned, state.hideValues)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-fundo px-3 py-2 border border-divisor">
                <span className="flex items-center gap-1.5 text-texto-secundario font-medium">
                  <ArrowDown size={15} className="text-negativo" />
                  Despesas ({expensePct}%)
                </span>
                <span className="font-bold text-negativo">
                  −{formatBRL(cashflow.expensesPlanned, state.hideValues)}
                </span>
              </div>
            </div>
          </div>
        </button>
      )}

      {/* 5. Banner Nilo Fusion */}
      <button
        type="button"
        onClick={() => onNavigateTab('investir', 'motor')}
        className="nilo-botao w-full rounded-[16px] bg-petroleo text-superficie p-4 border border-petroleo-medio flex items-center justify-between gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dourado"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-11 h-11 rounded-xl bg-petroleo-medio border border-superficie/15 text-dourado flex items-center justify-center shrink-0">
            <Zap size={24} />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-bold text-superficie leading-tight">Nilo Fusion</p>
            <p className="text-[12px] text-superficie/80 mt-0.5 leading-snug">
              Priorização inteligente de aportes conforme qualidade e preço-teto.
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

      {/* 6. Atalhos em grade de 3 colunas no celular (gap 8px), ícones 24px com rótulo visível */}
      <section aria-label="Atalhos rápidos" className="space-y-2">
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

      {/* 7. Próximos vencimentos */}
      {visibleWidgets.vencimentos && (
        <section aria-label="Próximos vencimentos" className="nilo-cartao p-4 space-y-2.5">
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
      )}

      {/* 8. Meus widgets */}
      <section aria-label="Meus widgets" className="nilo-cartao p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-superficie-suave border border-borda-sutil flex items-center justify-center text-petroleo shrink-0">
              <Layers size={24} />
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
          <div className="pt-2 border-t border-divisor grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                ['orcamento', 'Orçamento'],
                ['vencimentos', 'Vencimentos'],
                ['movimentacoes', 'Movimentações'],
                ['dica', 'Dica do dia'],
              ] as const
            ).map(([key, label]) => {
              const active = visibleWidgets[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setVisibleWidgets((prev) => ({ ...prev, [key]: !prev[key] }))
                  }
                  className={`nilo-botao min-h-[44px] px-3 py-1.5 rounded-xl text-[12px] font-semibold border transition-colors ${
                    active
                      ? 'bg-petroleo text-superficie border-petroleo'
                      : 'bg-fundo text-texto-secundario border-divisor'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 9. Últimas movimentações */}
      {visibleWidgets.movimentacoes && (
        <section aria-label="Últimas movimentações" className="space-y-3 pt-1">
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
      )}

      {/* 10. Dica do dia */}
      {visibleWidgets.dica && (
        <div className="nilo-cartao p-4 flex items-start gap-3">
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
      )}
    </div>
  );
};
