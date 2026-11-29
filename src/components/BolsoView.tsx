import { formatSalaryCommitment } from '../utils/finance';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Car,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  Edit3,
  GraduationCap,
  HeartPulse,
  Home,
  MoreHorizontal,
  PiggyBank,
  Plus,
  Repeat,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Utensils,
  Wallet,
} from 'lucide-react';
import {
  BudgetConfig,
  ExpenseCategory,
  FinancialGoal,
  NiloAppState,
  PayslipData,
  Transaction,
  TransactionType,
} from '../types/nilo';
import { computeMonthlyCashflow, formatBRL, formatNumber } from '../utils/finance';
import { AllocationDonut } from './Charts';

export type BolsoSubTab = 'visao' | 'holerite' | 'lancamentos' | 'orcamento' | 'metas';

const CATEGORIES: ExpenseCategory[] = [
  'Moradia',
  'Alimentação',
  'Transporte',
  'Saúde',
  'Educação',
  'Lazer',
  'Dívidas',
  'Investimentos',
  'Outros',
];

const CONSUMPTION_COLORS = [
  '#007E89',
  '#00B8BD',
  '#03454F',
  '#22A06B',
  '#E59922',
  '#E05A6D',
  '#4EA8DE',
];

const CATEGORY_META: Record<
  ExpenseCategory,
  { Icon: React.ComponentType<{ className?: string }>; badgeClass: string; barColor: string }
> = {
  Moradia: {
    Icon: Home,
    badgeClass: 'bg-[#EEF6F7] dark:bg-[#083842] text-[#007E89] dark:text-[#00D2D6]',
    barColor: '#007E89',
  },
  Alimentação: {
    Icon: Utensils,
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    barColor: '#E59922',
  },
  Transporte: {
    Icon: Car,
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    barColor: '#4EA8DE',
  },
  Saúde: {
    Icon: HeartPulse,
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    barColor: '#22A06B',
  },
  Educação: {
    Icon: GraduationCap,
    badgeClass: 'bg-[#E4F5F6] dark:bg-[#084A56] text-[#03454F] dark:text-[#7CE8EC]',
    barColor: '#03454F',
  },
  Lazer: {
    Icon: Sparkles,
    badgeClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
    barColor: '#00B8BD',
  },
  Dívidas: {
    Icon: CreditCard,
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    barColor: '#E05A6D',
  },
  Investimentos: {
    Icon: TrendingUp,
    badgeClass: 'bg-[#007E89]/15 text-[#007E89] dark:text-[#00D2D6]',
    barColor: '#007E89',
  },
  Outros: {
    Icon: MoreHorizontal,
    badgeClass: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
    barColor: '#4E6F75',
  },
};

function shiftMonth(isoMonth: string, delta: number): string {
  const [yStr, mStr] = isoMonth.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return isoMonth;
  const dt = new Date(y, m - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthPillLabel(isoMonth: string, currentMonth: string): string {
  if (isoMonth === currentMonth) return 'Esse mês';
  const [yStr, mStr] = isoMonth.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return isoMonth;
  const label = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

interface BolsoViewProps {
  state: NiloAppState;
  subTab: BolsoSubTab;
  onChangeSubTab: (t: BolsoSubTab) => void;
  onSavePayslip: (p: PayslipData) => void;
  onAddTransaction: (tx: Omit<Transaction, 'id'>) => void;
  onUpdateTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onUpdateBudget: (b: BudgetConfig) => void;
  onAddGoal: (g: Omit<FinancialGoal, 'id'>) => void;
  onUpdateGoal: (g: FinancialGoal) => void;
  onDeleteGoal: (id: string) => void;
}

export const BolsoView: React.FC<BolsoViewProps> = ({
  state,
  subTab,
  onChangeSubTab,
  onSavePayslip,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onUpdateBudget,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
}) => {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(state.payslip.referenceMonth || currentMonth);
  const cashflow = computeMonthlyCashflow(state, selectedMonth);

  const [payslipDraft, setPayslipDraft] = useState<PayslipData>(state.payslip);
  const [payslipSavedMsg, setPayslipSavedMsg] = useState('');

  useEffect(() => {
    setPayslipDraft(state.payslip);
  }, [state.payslip]);

  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [txFilter, setTxFilter] = useState<'todos' | 'pendentes' | 'assinaturas' | 'recorrentes'>('todos');
  const [consumptionMode, setConsumptionMode] = useState<'despesa' | 'receita' | 'aporte'>('despesa');
  const [expenseKindFilter, setExpenseKindFilter] = useState<'todas' | 'fixas' | 'variaveis'>('todas');
  const [showGoalForm, setShowGoalForm] = useState(false);

  const [txForm, setTxForm] = useState<{
    title: string;
    amount: string;
    type: TransactionType;
    category: ExpenseCategory;
    date: string;
    dueDate: string;
    paid: boolean;
    recurring: boolean;
    isSubscription: boolean;
  }>({
    title: '',
    amount: '',
    type: 'despesa',
    category: 'Moradia',
    date: `${selectedMonth}-15`,
    dueDate: `${selectedMonth}-20`,
    paid: false,
    recurring: false,
    isSubscription: false,
  });

  const [goalForm, setGoalForm] = useState({
    name: '',
    targetAmount: '',
    currentAmount: '',
    deadline: '2027-12',
    monthlyContribution: '',
    isEmergencyReserve: false,
  });

  const monthPillOptions = useMemo(
    () => [-1, 0, 1].map((delta) => shiftMonth(selectedMonth, delta)),
    [selectedMonth]
  );

  const monthTransactions = useMemo(() => {
    return state.transactions
      .filter((t) => t.date.startsWith(selectedMonth))
      .filter((t) => {
        if (txFilter === 'pendentes') return !t.paid;
        if (txFilter === 'assinaturas') return Boolean(t.isSubscription);
        if (txFilter === 'recorrentes') return t.recurring;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.transactions, selectedMonth, txFilter]);

  const categoryBreakdown = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const cat of CATEGORIES) totals[cat] = 0;
    for (const t of state.transactions) {
      if (!t.date.startsWith(selectedMonth)) continue;
      if (consumptionMode === 'despesa' && t.type === 'despesa') {
        if (expenseKindFilter === 'fixas' && !t.recurring) continue;
        if (expenseKindFilter === 'variaveis' && t.recurring) continue;
        totals[t.category] = (totals[t.category] ?? 0) + t.amount;
      } else if (consumptionMode === 'receita' && t.type === 'receita') {
        totals[t.category] = (totals[t.category] ?? 0) + t.amount;
      } else if (consumptionMode === 'aporte' && (t.type === 'aporte' || t.type === 'reserva')) {
        totals[t.category] = (totals[t.category] ?? 0) + t.amount;
      }
    }
    const totalVal = Object.values(totals).reduce((a, b) => a + b, 0);
    return CATEGORIES.map((cat) => ({
      category: cat,
      spent: totals[cat] ?? 0,
      limit: state.budget.categoryLimits[cat] ?? 0,
      sharePct: totalVal > 0 ? ((totals[cat] ?? 0) / totalVal) * 100 : 0,
    }))
      .filter((c) => c.spent > 0 || (consumptionMode === 'despesa' && c.limit > 0))
      .sort((a, b) => b.spent - a.spent);
  }, [state.transactions, state.budget.categoryLimits, selectedMonth, consumptionMode, expenseKindFilter]);

  const budgetUsedPct =
    state.budget.overallLimit > 0
      ? (cashflow.expensesPlanned / state.budget.overallLimit) * 100
      : 0;

  const totalGoalsCurrent = state.goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalGoalsMonthly = state.goals.reduce((s, g) => s + g.monthlyContribution, 0);

  const handleTxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.max(0, Number(txForm.amount.replace(',', '.')));
    if (!txForm.title.trim() || !Number.isFinite(num) || num <= 0) return;

    if (editingTxId) {
      onUpdateTransaction({
        id: editingTxId,
        title: txForm.title.trim(),
        amount: num,
        type: txForm.type,
        category: txForm.category,
        date: txForm.date,
        dueDate: txForm.dueDate || txForm.date,
        paid: txForm.paid,
        recurring: txForm.recurring,
        isSubscription: txForm.isSubscription,
      });
      setEditingTxId(null);
    } else {
      onAddTransaction({
        title: txForm.title.trim(),
        amount: num,
        type: txForm.type,
        category: txForm.category,
        date: txForm.date,
        dueDate: txForm.dueDate || txForm.date,
        paid: txForm.paid,
        recurring: txForm.recurring,
        isSubscription: txForm.isSubscription,
      });
    }
    setTxForm({
      title: '',
      amount: '',
      type: 'despesa',
      category: 'Moradia',
      date: `${selectedMonth}-15`,
      dueDate: `${selectedMonth}-20`,
      paid: false,
      recurring: false,
      isSubscription: false,
    });
  };

  const startEditTx = (tx: Transaction) => {
    setEditingTxId(tx.id);
    setTxForm({
      title: tx.title,
      amount: String(tx.amount),
      type: tx.type,
      category: tx.category,
      date: tx.date,
      dueDate: tx.dueDate ?? tx.date,
      paid: tx.paid,
      recurring: tx.recurring,
      isSubscription: Boolean(tx.isSubscription),
    });
    onChangeSubTab('lancamentos');
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Math.max(0, Number(goalForm.targetAmount.replace(',', '.')));
    const current = Math.max(0, Number(goalForm.currentAmount.replace(',', '.') || '0'));
    const monthly = Math.max(0, Number(goalForm.monthlyContribution.replace(',', '.') || '0'));
    if (!goalForm.name.trim() || target <= 0) return;

    onAddGoal({
      name: goalForm.name.trim(),
      targetAmount: target,
      currentAmount: current,
      deadline: goalForm.deadline,
      monthlyContribution: monthly,
      isEmergencyReserve: goalForm.isEmergencyReserve,
    });
    setGoalForm({
      name: '',
      targetAmount: '',
      currentAmount: '',
      deadline: '2027-12',
      monthlyContribution: '',
      isEmergencyReserve: false,
    });
    setShowGoalForm(false);
  };

  const subTabs: { id: BolsoSubTab; label: string; shortLabel: string }[] = [
    { id: 'visao', label: 'Consumo Total', shortLabel: 'Resumo' },
    { id: 'lancamentos', label: 'Histórico', shortLabel: 'Lançar' },
    { id: 'metas', label: 'Planejamento', shortLabel: 'Metas' },
    { id: 'orcamento', label: 'Orçamento', shortLabel: 'Orçam.' },
    { id: 'holerite', label: 'Salário', shortLabel: 'Salário' },
  ];

  const cardSurface =
    'rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 shadow-[0_2px_10px_rgba(3,69,79,0.03)]';

  const MonthSelectorStrip = () => (
    <div className="flex items-center justify-between gap-2 py-1">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {monthPillOptions.map((m) => {
          const active = m === selectedMonth;
          return (
            <button
              key={m}
              type="button"
              onClick={() => setSelectedMonth(m)}
              className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#007E89] dark:bg-[#00B8BD] text-white dark:text-[#022A31]'
                  : 'text-[#4E6F75] dark:text-[#9AC9CE] hover:bg-[#EEF6F7] dark:hover:bg-[#083842]'
              }`}
            >
              {formatMonthPillLabel(m, currentMonth)}
            </button>
          );
        })}
      </div>

      <input
        type="month"
        aria-label="Escolher mês específico"
        value={selectedMonth}
        onChange={(e) => setSelectedMonth(e.target.value)}
        className="min-h-[44px] sm:min-h-[36px] px-2.5 rounded-xl bg-[#EEF6F7] dark:bg-[#083842] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-bold tabular-nums text-[#03454F] dark:text-white shrink-0"
      />
    </div>
  );

  const activeTotalSpent = categoryBreakdown.reduce((s, c) => s + c.spent, 0);
  const donutItems = categoryBreakdown
    .filter((c) => c.spent > 0)
    .slice(0, 6)
    .map((c) => ({
      label: c.category,
      value: c.spent,
      pct: activeTotalSpent > 0 ? (c.spent / activeTotalSpent) * 100 : 0,
    }));

  return (
    <div className="space-y-4">
      {/* Cabeçalho Bolso limpo estilo Nubank × Nilo */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#03454F] dark:text-white leading-tight">
            {subTab === 'metas'
              ? 'Planejamento'
              : subTab === 'visao'
              ? 'Consumo Total'
              : subTab === 'lancamentos'
              ? 'Histórico e Lançamentos'
              : subTab === 'orcamento'
              ? 'Orçamento por Categoria'
              : 'Salário e Holerite'}
          </h1>
          <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
            Controle financeiro mensal e planejamento de objetivos no Nilo.
          </p>
        </div>
      </div>

      {/* Sub-navegação limpa */}
      <div className="p-1 rounded-2xl bg-[#EEF6F7] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54] grid grid-cols-5 sm:flex lg:bg-transparent lg:dark:bg-transparent lg:border-0 lg:p-0 lg:flex-wrap items-center gap-1 lg:gap-2">
        {subTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onChangeSubTab(t.id)}
            className={`min-h-[48px] sm:min-h-[38px] sm:flex-1 lg:flex-initial px-1 sm:px-3 lg:px-4 py-1.5 lg:py-2 rounded-xl lg:rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap truncate transition-all ${
              subTab === t.id
                ? 'bg-[#007E89] text-white dark:bg-[#00B8BD] dark:text-[#022A31] shadow-xs'
                : 'text-[#4E6F75] dark:text-[#9DE2E8] hover:bg-white/70 dark:hover:bg-[#05363F] lg:bg-white lg:dark:bg-[#052E36] lg:border lg:border-[#E2EFF0] lg:dark:border-[#0E4A54]'
            }`}
          >
            <span className="sm:hidden">{t.shortLabel}</span>
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </div>

      {subTab === 'visao' && (
        <div className="space-y-4">
          <MonthSelectorStrip />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Coluna 1: Transações + Rosca + Categorias com barra fina (inspirado no telefone 4 da referência) */}
            <div className={`lg:col-span-7 ${cardSurface} space-y-5`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-extrabold text-[#03454F] dark:text-white">
                  Transações
                </h2>
                <span className="text-xs font-bold text-[#4E6F75] dark:text-[#9AC9CE] tabular-nums">
                  Total: {formatBRL(activeTotalSpent, state.hideValues)}
                </span>
              </div>

              <div className="flex justify-center py-1">
                <AllocationDonut
                  items={donutItems}
                  centerLabel={consumptionMode === 'despesa' ? 'Gastos' : consumptionMode === 'receita' ? 'Entradas' : 'Aportes'}
                  hideValues={state.hideValues}
                  colors={CONSUMPTION_COLORS}
                  stacked
                />
              </div>

              {/* Botões segmentados estilo Nubank (1 sólido ativo + 2 contornados) */}
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['despesa', 'Despesas'],
                    ['receita', 'Receitas'],
                    ['aporte', 'Aportes'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setConsumptionMode(mode)}
                    className={`min-h-[44px] px-3 rounded-xl text-xs font-extrabold transition-all ${
                      consumptionMode === mode
                        ? 'bg-[#007E89] dark:bg-[#00B8BD] text-white dark:text-[#022A31]'
                        : 'bg-white dark:bg-[#032930] border border-[#007E89]/40 dark:border-[#00B8BD]/40 text-[#007E89] dark:text-[#00D2D6]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Linhas de categoria com ícone circular, barra fina e valor/percentual */}
              <div className="divide-y divide-[#E2EFF0] dark:divide-[#0E4A54]">
                {categoryBreakdown.filter((c) => c.spent > 0).length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                    Nenhum registro desta natureza em {selectedMonth}.
                  </p>
                ) : (
                  categoryBreakdown
                    .filter((c) => c.spent > 0)
                    .map((c, idx) => {
                      const meta = CATEGORY_META[c.category] ?? CATEGORY_META.Outros;
                      const CatIcon = meta.Icon;
                      const barColor = CONSUMPTION_COLORS[idx % CONSUMPTION_COLORS.length];
                      const budgetDelta =
                        consumptionMode === 'despesa' && c.limit > 0
                          ? ((c.spent - c.limit) / c.limit) * 100
                          : null;

                      return (
                        <div key={c.category} className="py-3 flex items-center gap-3 tabular-nums">
                          <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${meta.badgeClass}`}>
                            <CatIcon className="w-4 h-4" />
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <span className="text-xs font-extrabold text-[#03454F] dark:text-white truncate">
                                {c.category}
                              </span>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-xs font-extrabold text-[#03454F] dark:text-white">
                                  {formatBRL(c.spent, state.hideValues)}
                                </span>
                                <span
                                  className={`text-[11px] font-bold w-10 text-right ${
                                    budgetDelta !== null && budgetDelta > 0
                                      ? 'text-rose-600 dark:text-rose-300'
                                      : 'text-[#007E89] dark:text-[#00D2D6]'
                                  }`}
                                >
                                  {budgetDelta !== null
                                    ? `${budgetDelta > 0 ? '+' : ''}${formatNumber(budgetDelta, 0)}%`
                                    : `${formatNumber(c.sharePct, 0)}%`}
                                </span>
                              </div>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#EEF6F7] dark:bg-[#02252B] overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${Math.max(4, Math.min(100, c.sharePct))}%`,
                                  backgroundColor: barColor,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            </div>

            {/* Coluna 2: Resumo Mensal & Barras Verticais (inspirado no telefone 5 da referência) */}
            <div className="lg:col-span-5 space-y-4">
              <div className={`${cardSurface} space-y-5`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-extrabold text-[#03454F] dark:text-white">
                    Fluxo e Orçamento
                  </h2>
                  <span className="text-xs font-bold text-[#007E89] dark:text-[#00D2D6] tabular-nums">
                    Comp. {formatSalaryCommitment(cashflow.salaryCommitmentPct, 0)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 items-end">
                  <div className="space-y-3 tabular-nums">
                    <div>
                      <p className="text-[11px] font-semibold text-[#4E6F75] dark:text-[#9AC9CE]">
                        Renda Mensal
                      </p>
                      <p className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
                        {formatBRL(cashflow.totalIncomePlanned, state.hideValues)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-[#4E6F75] dark:text-[#9AC9CE]">
                        Valor Utilizado
                      </p>
                      <p className="font-display text-base font-extrabold text-rose-600 dark:text-rose-300">
                        {formatBRL(cashflow.expensesPlanned, state.hideValues)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-[#4E6F75] dark:text-[#9AC9CE]">
                        Saldo Disponível
                      </p>
                      <p className="font-display text-base font-extrabold text-emerald-700 dark:text-emerald-300">
                        {formatBRL(cashflow.projectedBalance, state.hideValues)}
                      </p>
                    </div>
                  </div>

                  {/* Barras verticais por principais categorias */}
                  <div className="flex items-end justify-end gap-2 h-28 pt-3">
                    {categoryBreakdown
                      .filter((c) => c.spent > 0)
                      .slice(0, 4)
                      .map((c, idx) => (
                        <div key={c.category} className="flex flex-col items-center gap-1 h-full justify-end flex-1">
                          <span className="text-[10px] font-bold text-[#4E6F75] dark:text-[#9AC9CE] tabular-nums">
                            {formatNumber(c.sharePct, 0)}%
                          </span>
                          <div
                            className="w-full max-w-[28px] rounded-t-md transition-all"
                            style={{
                              height: `${Math.max(14, Math.min(100, c.sharePct * 1.4))}%`,
                              backgroundColor: CONSUMPTION_COLORS[idx % CONSUMPTION_COLORS.length],
                            }}
                            title={`${c.category}: ${formatNumber(c.sharePct, 1)}%`}
                          />
                        </div>
                      ))}
                  </div>
                </div>

                {/* Toggle Todas | Fixas | Variáveis */}
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['todas', 'Todas'],
                      ['fixas', 'Fixas'],
                      ['variaveis', 'Variáveis'],
                    ] as const
                  ).map(([kind, label]) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => {
                        setConsumptionMode('despesa');
                        setExpenseKindFilter(kind);
                      }}
                      className={`min-h-[42px] px-2 rounded-xl text-xs font-extrabold transition-all ${
                        expenseKindFilter === kind && consumptionMode === 'despesa'
                          ? 'bg-[#007E89] dark:bg-[#00B8BD] text-white dark:text-[#022A31]'
                          : 'bg-white dark:bg-[#032930] border border-[#007E89]/40 dark:border-[#00B8BD]/40 text-[#007E89] dark:text-[#00D2D6]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Barra de Orçamento Mensal */}
                <div className="pt-2 border-t border-[#E2EFF0] dark:border-[#0E4A54]">
                  <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                    <span className="font-bold text-[#03454F] dark:text-white">Limite do orçamento</span>
                    <span className="font-extrabold text-[#007E89] dark:text-[#00D2D6]">
                      {formatNumber(budgetUsedPct, 0)}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EEF6F7] dark:bg-[#02252B] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        budgetUsedPct > 100
                          ? 'bg-rose-600'
                          : budgetUsedPct >= state.budget.alertThresholdPercent
                          ? 'bg-amber-500'
                          : 'bg-[#007E89] dark:bg-[#00B8BD]'
                      }`}
                      style={{ width: `${Math.min(100, budgetUsedPct)}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#4E6F75] dark:text-[#9AC9CE] tabular-nums">
                    {formatBRL(cashflow.expensesPlanned, state.hideValues)} de {formatBRL(state.budget.overallLimit, state.hideValues)} definidos
                  </p>
                  {budgetUsedPct >= state.budget.alertThresholdPercent && (
                    <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        {budgetUsedPct > 100
                          ? 'Limite geral ultrapassado neste mês.'
                          : `Atenção: atingiu ${formatNumber(budgetUsedPct, 0)}% do orçamento.`}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setTxForm((prev) => ({ ...prev, type: 'despesa' }));
                      onChangeSubTab('lancamentos');
                    }}
                    className="min-h-[48px] px-6 rounded-full bg-[#EEF6F7] dark:bg-[#083842] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-extrabold text-[#03454F] dark:text-white flex items-center gap-2 hover:bg-[#D2F5F7] dark:hover:bg-[#0B4A56] transition-colors"
                  >
                    <Plus className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6]" />
                    Nova despesa
                  </button>
                </div>
              </div>

              {/* Cards compactos de Receitas / Despesas / Aportes */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-3 tabular-nums">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>Receitas</span>
                  </div>
                  <p className="mt-1 font-display text-sm font-extrabold text-[#03454F] dark:text-white truncate">
                    {formatBRL(cashflow.totalIncomePlanned, state.hideValues)}
                  </p>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-3 tabular-nums">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>Despesas</span>
                  </div>
                  <p className="mt-1 font-display text-sm font-extrabold text-[#03454F] dark:text-white truncate">
                    {formatBRL(cashflow.expensesPlanned, state.hideValues)}
                  </p>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-3 tabular-nums">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-[#007E89] dark:text-[#00D2D6]">
                    <PiggyBank className="w-3.5 h-3.5" />
                    <span>Aportes</span>
                  </div>
                  <p className="mt-1 font-display text-sm font-extrabold text-[#03454F] dark:text-white truncate">
                    {formatBRL(cashflow.aportesPlanned, state.hideValues)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'holerite' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSavePayslip(payslipDraft);
              setPayslipSavedMsg('Holerite salvo e aplicado ao cálculo de comprometimento.');
              setTimeout(() => setPayslipSavedMsg(''), 3500);
            }}
            className={`${cardSurface} space-y-4`}
          >
            <h2 className="font-display text-lg font-extrabold text-[#03454F] dark:text-white">
              Cadastro de Salário e Holerite
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-semibold space-y-1">
                <span>Mês de referência</span>
                <input
                  type="month"
                  value={payslipDraft.referenceMonth}
                  onChange={(e) =>
                    setPayslipDraft({ ...payslipDraft, referenceMonth: e.target.value })
                  }
                  className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54]"
                />
              </label>
              <label className="text-xs font-semibold space-y-1">
                <span>Dia do recebimento</span>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={payslipDraft.payday}
                  onChange={(e) =>
                    setPayslipDraft({
                      ...payslipDraft,
                      payday: Math.min(31, Math.max(1, Number(e.target.value) || 1)),
                    })
                  }
                  className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
                />
              </label>
              <label className="text-xs font-semibold space-y-1">
                <span>Salário bruto (R$)</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={payslipDraft.grossSalary}
                  onChange={(e) =>
                    setPayslipDraft({
                      ...payslipDraft,
                      grossSalary: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
                />
              </label>
              <label className="text-xs font-semibold space-y-1">
                <span>Descontos INSS/IRRF (R$)</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={payslipDraft.discounts}
                  onChange={(e) =>
                    setPayslipDraft({
                      ...payslipDraft,
                      discounts: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
                />
              </label>
              <label className="text-xs font-semibold space-y-1">
                <span>Salário líquido (R$)</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={payslipDraft.netSalary}
                  onChange={(e) =>
                    setPayslipDraft({
                      ...payslipDraft,
                      netSalary: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
                />
              </label>
              <label className="text-xs font-semibold space-y-1">
                <span>Benefícios VA/VR (R$)</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={payslipDraft.benefits}
                  onChange={(e) =>
                    setPayslipDraft({
                      ...payslipDraft,
                      benefits: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
                />
              </label>
              <label className="text-xs font-semibold space-y-1 sm:col-span-2">
                <span>Outras receitas mensais (R$)</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={payslipDraft.otherIncome}
                  onChange={(e) =>
                    setPayslipDraft({
                      ...payslipDraft,
                      otherIncome: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto min-h-[48px] sm:min-h-[44px] px-6 py-2.5 rounded-full bg-[#007E89] dark:bg-[#00B8BD] hover:opacity-95 text-white dark:text-[#022A31] text-sm font-bold transition-opacity"
            >
              Salvar holerite
            </button>
            {payslipSavedMsg && (
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {payslipSavedMsg}
              </p>
            )}
          </form>

          <div className={`${cardSurface} space-y-3`}>
            <h2 className="font-display text-lg font-extrabold text-[#03454F] dark:text-white">
              Metodologia de Comprometimento Salarial
            </h2>
            <p className="text-sm text-[#03454F] dark:text-[#E4F5F6]">
              Comprometimento atual no mês {selectedMonth}:{' '}
              <strong className="font-display text-xl tabular-nums text-[#007E89] dark:text-[#00D2D6]">
                {formatSalaryCommitment(cashflow.salaryCommitmentPct, 1)}
              </strong>
            </p>
            <div className="rounded-2xl bg-[#EEF6F7] dark:bg-[#083842] p-4 text-xs space-y-2 text-[#4E6F75] dark:text-[#9AC9CE]">
              <p>
                <strong>Fórmula aplicada:</strong> Despesas previstas no mês ({formatBRL(cashflow.expensesPlanned, state.hideValues)}) ÷ (Salário líquido + Outras receitas) ({formatBRL(state.payslip.netSalary + state.payslip.otherIncome, state.hideValues)}).
              </p>
              <p>
                Benefícios específicos (VA/VR) são somados na capacidade total de renda, mas mantidos separados da base salarial líquida para maior rigor.
              </p>
              <p>
                Referência educativa: manter despesas totais abaixo de 70% da renda líquida favorece constância em reserva e aportes.
              </p>
            </div>
          </div>
        </div>
      )}

      {subTab === 'lancamentos' && (
        <div className="space-y-4">
          <MonthSelectorStrip />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <form
              onSubmit={handleTxSubmit}
              className={`${cardSurface} space-y-3 h-fit`}
            >
              <h2 className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
                {editingTxId ? 'Editar lançamento' : 'Novo lançamento'}
              </h2>

              <label className="block text-xs font-semibold space-y-1">
                <span>Descrição</span>
                <input
                  type="text"
                  required
                  placeholder="Ex.: Energia elétrica, Aporte FIIs..."
                  value={txForm.title}
                  onChange={(e) => setTxForm({ ...txForm, title: e.target.value })}
                  className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="text-xs font-semibold space-y-1">
                  <span>Valor (R$)</span>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={txForm.amount}
                    onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                    className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
                  />
                </label>

                <label className="text-xs font-semibold space-y-1">
                  <span>Tipo</span>
                  <select
                    value={txForm.type}
                    onChange={(e) =>
                      setTxForm({ ...txForm, type: e.target.value as TransactionType })
                    }
                    className="w-full min-h-[48px] sm:min-h-[42px] px-2.5 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54]"
                  >
                    <option value="despesa">Despesa</option>
                    <option value="receita">Receita extra</option>
                    <option value="aporte">Aporte investimentos</option>
                    <option value="reserva">Transferência reserva</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="text-xs font-semibold space-y-1">
                  <span>Categoria</span>
                  <select
                    value={txForm.category}
                    onChange={(e) =>
                      setTxForm({ ...txForm, category: e.target.value as ExpenseCategory })
                    }
                    className="w-full min-h-[48px] sm:min-h-[42px] px-2.5 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-semibold space-y-1">
                  <span>Data / Vencimento</span>
                  <input
                    type="date"
                    value={txForm.dueDate}
                    onChange={(e) =>
                      setTxForm({ ...txForm, date: e.target.value, dueDate: e.target.value })
                    }
                    className="w-full min-h-[48px] sm:min-h-[42px] px-2.5 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54]"
                  />
                </label>
              </div>

              <div className="space-y-1 pt-1 text-xs font-medium">
                <label className="flex items-center gap-2.5 cursor-pointer min-h-[48px] sm:min-h-[32px]">
                  <input
                    type="checkbox"
                    checked={txForm.paid}
                    onChange={(e) => setTxForm({ ...txForm, paid: e.target.checked })}
                    className="w-5 h-5 accent-[#007E89]"
                  />
                  <span>Já pago / efetivado</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer min-h-[48px] sm:min-h-[32px]">
                  <input
                    type="checkbox"
                    checked={txForm.recurring}
                    onChange={(e) => setTxForm({ ...txForm, recurring: e.target.checked })}
                    className="w-5 h-5 accent-[#007E89]"
                  />
                  <span>Lançamento recorrente mensal</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer min-h-[48px] sm:min-h-[32px]">
                  <input
                    type="checkbox"
                    checked={txForm.isSubscription}
                    onChange={(e) =>
                      setTxForm({ ...txForm, isSubscription: e.target.checked })
                    }
                    className="w-5 h-5 accent-[#007E89]"
                  />
                  <span>Assinatura (streaming, apps, serviços)</span>
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[48px] sm:min-h-[44px] px-4 py-2 rounded-full bg-[#007E89] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  {editingTxId ? 'Salvar alterações' : 'Registrar'}
                </button>
                {editingTxId && (
                  <button
                    type="button"
                    onClick={() => setEditingTxId(null)}
                    className="min-h-[48px] sm:min-h-[44px] px-4 py-2 rounded-full bg-[#EEF6F7] dark:bg-[#083842] text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>

            {/* Histórico de entradas/lançamentos estilo Nubank com ícones circulares sólidos */}
            <div className={`lg:col-span-2 ${cardSurface} space-y-4`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-extrabold text-[#03454F] dark:text-white">
                  Histórico de movimentações
                </h2>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['todos', 'pendentes', 'recorrentes', 'assinaturas'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTxFilter(f)}
                      className={`min-h-[44px] sm:min-h-[34px] px-3 py-1 rounded-full text-xs font-bold capitalize ${
                        txFilter === f
                          ? 'bg-[#007E89] text-white dark:bg-[#00B8BD] dark:text-[#022A31]'
                          : 'bg-[#EEF6F7] dark:bg-[#083842] text-[#4E6F75] dark:text-[#9AC9CE]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {monthTransactions.length === 0 ? (
                <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] py-6 text-center">
                  Nenhum lançamento encontrado para este filtro no mês selecionado.
                </p>
              ) : (
                <ul className="divide-y divide-[#E2EFF0] dark:divide-[#0E4A54]">
                  {monthTransactions.map((tx) => {
                    return (
                      <li
                        key={tx.id}
                        className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="w-10 h-10 rounded-full bg-[#007E89] dark:bg-[#00B8BD] text-white dark:text-[#022A31] flex items-center justify-center shrink-0">
                            <DollarSign className="w-5 h-5" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-sm font-extrabold text-[#03454F] dark:text-white truncate">
                                {tx.title}
                              </p>
                              {tx.recurring && (
                                <Repeat
                                  className="w-3.5 h-3.5 text-[#007E89] dark:text-[#00D2D6] shrink-0"
                                  aria-label="Recorrente"
                                />
                              )}
                            </div>
                            <p className="text-xs font-semibold text-[#4E6F75] dark:text-[#9AC9CE] mt-0.5 tabular-nums">
                              {tx.type === 'receita' ? '+' : tx.type === 'despesa' ? '−' : ''}
                              {formatBRL(tx.amount, state.hideValues)} · {tx.category}
                              {tx.isSubscription ? ' · Assinatura' : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[11px] font-semibold text-[#4E6F75] dark:text-[#9AC9CE] tabular-nums mr-1">
                            {tx.dueDate ?? tx.date}
                          </span>

                          <button
                            type="button"
                            onClick={() => onUpdateTransaction({ ...tx, paid: !tx.paid })}
                            className={`min-h-[44px] sm:min-h-[34px] px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                              tx.paid
                                ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                            }`}
                            title="Alternar pago / pendente"
                          >
                            {tx.paid ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            {tx.paid ? 'Pago' : 'Pendente'}
                          </button>

                          <button
                            type="button"
                            onClick={() => startEditTx(tx)}
                            className="min-h-[48px] min-w-[48px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-full hover:bg-[#EEF6F7] dark:hover:bg-[#083842]"
                            aria-label={`Editar ${tx.title}`}
                          >
                            <Edit3 className="w-4 h-4 text-[#4E6F75] dark:text-[#9AC9CE]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(tx.id)}
                            className="min-h-[48px] min-w-[48px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-full text-rose-600 hover:bg-rose-500/10"
                            aria-label={`Excluir ${tx.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'orcamento' && (
        <div className={`${cardSurface} space-y-5`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-xs font-semibold space-y-1">
              <span>Limite geral mensal de despesas (R$)</span>
              <input
                type="number"
                min={0}
                value={state.budget.overallLimit}
                onChange={(e) =>
                  onUpdateBudget({
                    ...state.budget,
                    overallLimit: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
              />
            </label>
            <label className="text-xs font-semibold space-y-1">
              <span>Alerta de aproximação do limite (%)</span>
              <input
                type="number"
                min={10}
                max={100}
                value={state.budget.alertThresholdPercent}
                onChange={(e) =>
                  onUpdateBudget({
                    ...state.budget,
                    alertThresholdPercent: Math.min(100, Math.max(10, Number(e.target.value) || 80)),
                  })
                }
                className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
              />
            </label>
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-sm font-extrabold text-[#03454F] dark:text-white">
              Limites por categoria vs realizado/previsto
            </h2>
            <div className="divide-y divide-[#E2EFF0] dark:divide-[#0E4A54] lg:divide-y-0 lg:grid lg:grid-cols-2 lg:gap-4">
              {CATEGORIES.filter((c) => c !== 'Investimentos').map((cat) => {
                const limit = state.budget.categoryLimits[cat] ?? 0;
                const spent =
                  categoryBreakdown.find((c) => c.category === cat)?.spent ?? 0;
                const pct = limit > 0 ? (spent / limit) * 100 : 0;
                const isNear = limit > 0 && pct >= state.budget.alertThresholdPercent;
                const meta = CATEGORY_META[cat] ?? CATEGORY_META.Outros;
                const CatIcon = meta.Icon;

                return (
                  <div
                    key={cat}
                    className="py-3.5 lg:p-3.5 lg:rounded-2xl lg:bg-[#EEF6F7] lg:dark:bg-[#083842] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${meta.badgeClass}`}>
                          <CatIcon className="w-4 h-4" />
                        </span>
                        <span className="text-xs font-extrabold text-[#03454F] dark:text-white">
                          {cat}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] tabular-nums">
                          {formatBRL(spent, state.hideValues)} /
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={limit}
                          aria-label={`Limite para ${cat}`}
                          onChange={(e) =>
                            onUpdateBudget({
                              ...state.budget,
                              categoryLimits: {
                                ...state.budget.categoryLimits,
                                [cat]: Math.max(0, Number(e.target.value) || 0),
                              },
                            })
                          }
                          className="w-24 min-h-[48px] sm:min-h-[36px] px-2 rounded-lg bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-semibold tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#E2EFF0] dark:bg-[#011D22] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct > 100
                            ? 'bg-rose-600'
                            : isNear
                            ? 'bg-amber-500'
                            : 'bg-[#007E89] dark:bg-[#00B8BD]'
                        }`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                    {isNear && (
                      <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                        {pct > 100 ? 'Limite excedido' : 'Próximo do limite'} ({formatNumber(pct, 0)}%)
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subTab === 'metas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Coluna principal de Planejamento & Metas inspirada nos telefones 1 e 2 da referência */}
          <div className={`lg:col-span-8 ${cardSurface} space-y-5`}>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#03454F] dark:text-white">
                Metas
              </h2>

              <div className="mt-3 divide-y divide-[#E2EFF0] dark:divide-[#0E4A54]">
                <div className="py-3 flex items-center gap-3.5">
                  <Wallet className="w-5 h-5 text-[#4E6F75] dark:text-[#9AC9CE] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                      Dinheiro total nas metas
                    </p>
                    <p className="font-display text-lg font-extrabold text-[#03454F] dark:text-white tabular-nums">
                      {formatBRL(totalGoalsCurrent, state.hideValues)}
                    </p>
                  </div>
                </div>

                <div className="py-3 flex items-center gap-3.5">
                  <ShieldCheck className="w-5 h-5 text-[#4E6F75] dark:text-[#9AC9CE] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                      Reserva de emergência e aporte mensal planejado
                    </p>
                    <p className="font-display text-base font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {formatNumber(cashflow.emergencyMonths, 1)} meses cobertos · +{formatBRL(totalGoalsMonthly, state.hideValues)}/mês
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="divide-y divide-[#E2EFF0] dark:divide-[#0E4A54] border-t border-[#E2EFF0] dark:border-[#0E4A54]">
              {state.goals.map((g) => {
                const pct = g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0;
                return (
                  <div key={g.id} className="py-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-11 h-11 rounded-full bg-[#007E89] dark:bg-[#00B8BD] text-white dark:text-[#022A31] flex items-center justify-center shrink-0">
                          {g.isEmergencyReserve ? (
                            <ShieldCheck className="w-5 h-5" />
                          ) : (
                            <Target className="w-5 h-5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-display text-sm sm:text-base font-extrabold text-[#03454F] dark:text-white truncate">
                            {g.name}
                          </h3>
                          <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE]">
                            Prazo {g.deadline} · +{formatBRL(g.monthlyContribution, state.hideValues)}/mês
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0 tabular-nums">
                        <p className="font-display text-sm font-extrabold text-[#03454F] dark:text-white">
                          {formatBRL(g.targetAmount, state.hideValues)}
                        </p>
                        <p className="text-[11px] font-bold text-[#007E89] dark:text-[#00D2D6]">
                          {formatNumber(pct, 0)}%
                        </p>
                      </div>
                    </div>

                    <div className="h-1.5 rounded-full bg-[#EEF6F7] dark:bg-[#02252B] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#007E89] dark:bg-[#00B8BD] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#03454F] dark:text-[#E4F5F6] tabular-nums">
                        Saldo atual: {formatBRL(g.currentAmount, state.hideValues)}
                      </p>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateGoal({
                              ...g,
                              currentAmount: g.currentAmount + Math.max(50, g.monthlyContribution),
                            })
                          }
                          className="min-h-[44px] sm:min-h-[34px] px-3.5 py-1 rounded-full bg-[#EEF6F7] dark:bg-[#083842] hover:bg-[#D2F5F7] dark:hover:bg-[#0B4A56] text-[#007E89] dark:text-[#00D2D6] text-xs font-extrabold"
                        >
                          + Aportar {formatBRL(Math.max(50, g.monthlyContribution), state.hideValues)}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteGoal(g.id)}
                          className="min-h-[48px] min-w-[48px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-full text-rose-600 hover:bg-rose-500/10"
                          aria-label={`Excluir ${g.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-center pt-1 lg:hidden">
              <button
                type="button"
                onClick={() => setShowGoalForm((v) => !v)}
                className="min-h-[48px] px-6 rounded-full bg-[#EEF6F7] dark:bg-[#083842] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-extrabold text-[#03454F] dark:text-white flex items-center gap-2"
              >
                <Plus className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6]" />
                {showGoalForm ? 'Ocultar formulário' : 'Nova meta'}
              </button>
            </div>
          </div>

          {/* Formulário Nova Meta (sempre visível no desktop, expansível no mobile ao tocar "+ Nova meta") */}
          <form
            onSubmit={handleGoalSubmit}
            className={`${showGoalForm ? 'block' : 'hidden lg:block'} lg:col-span-4 ${cardSurface} space-y-3 h-fit`}
          >
            <h2 className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
              Nova meta financeira
            </h2>
            <label className="block text-xs font-semibold space-y-1">
              <span>Nome da meta</span>
              <input
                type="text"
                required
                placeholder="Ex.: Reserva 12 meses, Viagem..."
                value={goalForm.name}
                onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })}
                className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-xs font-semibold space-y-1">
                <span>Objetivo (R$)</span>
                <input
                  type="number"
                  required
                  min={1}
                  value={goalForm.targetAmount}
                  onChange={(e) => setGoalForm({ ...goalForm, targetAmount: e.target.value })}
                  className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
                />
              </label>
              <label className="text-xs font-semibold space-y-1">
                <span>Acumulado (R$)</span>
                <input
                  type="number"
                  min={0}
                  value={goalForm.currentAmount}
                  onChange={(e) => setGoalForm({ ...goalForm, currentAmount: e.target.value })}
                  className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-xs font-semibold space-y-1">
                <span>Aporte mensal (R$)</span>
                <input
                  type="number"
                  min={0}
                  value={goalForm.monthlyContribution}
                  onChange={(e) =>
                    setGoalForm({ ...goalForm, monthlyContribution: e.target.value })
                  }
                  className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
                />
              </label>
              <label className="text-xs font-semibold space-y-1">
                <span>Prazo</span>
                <input
                  type="month"
                  value={goalForm.deadline}
                  onChange={(e) => setGoalForm({ ...goalForm, deadline: e.target.value })}
                  className="w-full min-h-[48px] sm:min-h-[42px] px-2.5 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54]"
                />
              </label>
            </div>
            <label className="flex items-center gap-2.5 text-xs font-medium cursor-pointer min-h-[48px] sm:min-h-[32px]">
              <input
                type="checkbox"
                checked={goalForm.isEmergencyReserve}
                onChange={(e) =>
                  setGoalForm({ ...goalForm, isEmergencyReserve: e.target.checked })
                }
                className="w-5 h-5 accent-[#007E89]"
              />
              <span>Definir como Reserva de Emergência</span>
            </label>
            <button
              type="submit"
              className="w-full min-h-[48px] sm:min-h-[44px] px-4 py-2 rounded-full bg-[#007E89] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-extrabold"
            >
              Criar meta
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
