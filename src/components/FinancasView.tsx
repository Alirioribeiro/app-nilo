import { FixedBillsPanel } from './FixedBillsPanel';
import type { FixedBill } from '../types/nilo';
import { getBudgetWeek, sumCategorySpending } from '../utils/budgetSpending';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Banknote,
  Building2,
  Calendar,
  CalendarCheck,
  Car,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  FileText,
  Flag,
  GraduationCap,
  Heart,
  Home,
  type LucideIcon,
  MoreHorizontal,
  Pencil,
  Plus,
  Repeat,
  Scale,
  ShieldCheck,
  Sparkles,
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
import { AvatarPortrait } from './AvatarPortrait';
import { useToast } from './ui/Toast';
import { Dialog } from './ui/Dialog';

export type FinancasSubTab = 'visao' | 'holerite' | 'lancamentos' | 'orcamento' | 'metas';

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
  '#03454F',
  '#007E89',
  '#2A9D8F',
  '#1F8A70',
  '#C9A24A',
  '#B84A4A',
  '#5E7F82',
];

const CATEGORY_META: Record<
  ExpenseCategory,
  { Icon: LucideIcon; badgeClass: string }
> = {
  Moradia: {
    Icon: Home,
    badgeClass: 'bg-superficie-suave text-petroleo',
  },
  Alimentação: {
    Icon: Utensils,
    badgeClass: 'bg-superficie-suave text-petroleo',
  },
  Transporte: {
    Icon: Car,
    badgeClass: 'bg-superficie-suave text-petroleo',
  },
  Saúde: {
    Icon: Heart,
    badgeClass: 'bg-superficie-suave text-positivo',
  },
  Educação: {
    Icon: GraduationCap,
    badgeClass: 'bg-superficie-suave text-petroleo',
  },
  Lazer: {
    Icon: Sparkles,
    badgeClass: 'bg-superficie-suave text-acao',
  },
  Dívidas: {
    Icon: CreditCard,
    badgeClass: 'bg-superficie-suave text-negativo',
  },
  Investimentos: {
    Icon: TrendingUp,
    badgeClass: 'bg-superficie-suave text-positivo',
  },
  Outros: {
    Icon: MoreHorizontal,
    badgeClass: 'bg-superficie-suave text-texto-secundario',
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

interface FinancasViewProps {
  state: NiloAppState;
  subTab: FinancasSubTab;
  onChangeSubTab: (t: FinancasSubTab) => void;
  onSavePayslip: (p: PayslipData) => void;
  onAddTransaction: (tx: Omit<Transaction, 'id'>) => void;
  onUpdateTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onRestoreTransaction?: (tx: Transaction) => void;
  onUpdateBudget: (b: BudgetConfig) => void;
  onSaveFixedBill: (bill: FixedBill) => void;
  onAddGoal: (g: Omit<FinancialGoal, 'id'>) => void;
  onUpdateGoal: (g: FinancialGoal) => void;
  onDeleteGoal: (id: string) => void;
}

export const FinancasView: React.FC<FinancasViewProps> = ({
  state,
  subTab,
  onChangeSubTab,
  onSavePayslip,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onRestoreTransaction,
  onUpdateBudget,
  onSaveFixedBill,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
}) => {
  const toast = useToast();
  const currentMonth = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(state.payslip.referenceMonth || currentMonth);
  const cashflow = computeMonthlyCashflow(state, selectedMonth);

  const [payslipDraft, setPayslipDraft] = useState<PayslipData>(state.payslip);

  useEffect(() => {
    setPayslipDraft(state.payslip);
  }, [state.payslip]);

  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [isSubmittingTx, setIsSubmittingTx] = useState(false);
  const [txToDelete, setTxToDelete] = useState<Transaction | null>(null);
  const [goalToDelete, setGoalToDelete] = useState<FinancialGoal | null>(null);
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

  const budgetToday = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  const budgetWeek = getBudgetWeek(budgetToday);
  const monthlySpending = useMemo(() => sumCategorySpending(
    state.transactions, `${selectedMonth}-01`, `${selectedMonth}-31`
  ), [state.transactions, selectedMonth]);
  const weeklySpending = useMemo(() => Array.from(sumCategorySpending(
    state.transactions, budgetWeek.from, budgetToday
  )).filter(([, amount]) => amount.paidCents > 0)
    .sort(([, left], [, right]) => right.paidCents - left.paidCents),
  [state.transactions, budgetWeek.from, budgetToday]);
  const weeklyTotal = weeklySpending.reduce((sum, [, amount]) => sum + amount.paidCents, 0);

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
    if (isSubmittingTx) return;
    const num = Math.max(0, Number(txForm.amount.replace(',', '.')));
    if (!txForm.title.trim() || !Number.isFinite(num) || num <= 0) {
      toast.error('Dados inválidos.', 'Informe descrição e valor maior que zero.');
      return;
    }

    setIsSubmittingTx(true);
    try {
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
        toast.success('Lançamento atualizado.', txForm.title.trim());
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
        toast.success('Lançamento registrado.', txForm.title.trim());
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
    } finally {
      setTimeout(() => setIsSubmittingTx(false), 180);
    }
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
    if (!goalForm.name.trim() || target <= 0) {
      toast.error('Dados inválidos.', 'Informe o nome e o objetivo financeiro da meta.');
      return;
    }

    onAddGoal({
      name: goalForm.name.trim(),
      targetAmount: target,
      currentAmount: current,
      deadline: goalForm.deadline,
      monthlyContribution: monthly,
      isEmergencyReserve: goalForm.isEmergencyReserve,
    });
    toast.success('Meta criada.', goalForm.name.trim());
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

  const subTabs: { id: FinancasSubTab; label: string; Icon: LucideIcon }[] = [
    { id: 'visao', label: 'Visão Geral', Icon: Wallet },
    { id: 'lancamentos', label: 'Movimentações', Icon: Repeat },
    { id: 'metas', label: 'Cofres e Metas', Icon: Flag },
    { id: 'orcamento', label: 'Equilíbrio', Icon: Scale },
    { id: 'holerite', label: 'Minha Renda', Icon: Banknote },
  ];

  const nextCommitment = useMemo(() => {
    const pending = state.transactions
      .filter((t) => t.type === 'despesa' && !t.paid)
      .sort((a, b) => (a.dueDate ?? a.date).localeCompare(b.dueDate ?? b.date));
    return pending[0] ?? null;
  }, [state.transactions]);

  const cardSurface = 'rounded-[16px] bg-superficie border border-divisor p-5';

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
              className={`nilo-botao min-h-[44px] px-4 py-1.5 rounded-full text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-petroleo text-white'
                  : 'bg-superficie-suave text-texto hover:bg-divisor'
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
        className="min-h-[44px] px-3 rounded-xl bg-superficie-suave border border-divisor text-[12px] font-semibold nilo-numero text-texto shrink-0 focus:outline-none focus:ring-2 focus:ring-acao"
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

  const financasGrid: {
    label: string;
    Icon: LucideIcon;
    accentGold?: boolean;
    onClick: () => void;
  }[] = [
    {
      label: 'Contas',
      Icon: Building2,
      onClick: () => {
        setTxFilter('todos');
        onChangeSubTab('lancamentos');
      },
    },
    {
      label: 'Cartões',
      Icon: CreditCard,
      onClick: () => {
        setTxFilter('pendentes');
        onChangeSubTab('lancamentos');
      },
    },
    {
      label: 'Movimentações',
      Icon: Repeat,
      accentGold: true,
      onClick: () => {
        setTxFilter('todos');
        onChangeSubTab('lancamentos');
      },
    },
    {
      label: 'Minha Renda',
      Icon: Banknote,
      onClick: () => onChangeSubTab('holerite'),
    },
    {
      label: 'Cofres',
      Icon: Wallet,
      onClick: () => onChangeSubTab('metas'),
    },
    {
      label: 'Compromissos',
      Icon: CalendarCheck,
      accentGold: true,
      onClick: () => {
        setTxFilter('pendentes');
        onChangeSubTab('lancamentos');
      },
    },
    {
      label: 'Equilíbrio',
      Icon: Scale,
      onClick: () => onChangeSubTab('orcamento'),
    },
    {
      label: 'Agenda',
      Icon: Calendar,
      onClick: () => {
        setTxFilter('recorrentes');
        onChangeSubTab('lancamentos');
      },
    },
    {
      label: 'Relatórios',
      Icon: FileText,
      accentGold: true,
      onClick: () => {
        document.getElementById('financas-relatorios')?.scrollIntoView({ behavior: 'smooth' });
      },
    },
  ];

  const isProjectedPositive = cashflow.projectedBalance >= 0;

  return (
    <div className="w-full max-w-[1120px] mx-auto space-y-4">
      {/* Título principal em Title Case apenas na visão principal (subviews usam barra circular de voltar) */}
      {subTab === 'visao' && (
        <header className="space-y-1">
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-texto leading-tight">
            Finanças
          </h1>
          <p className="text-[13px] text-texto-secundario">
            Organize seu dinheiro, acompanhe sua rotina e mantenha o controle.
          </p>
        </header>
      )}

      {/* SegmentedTabs roláveis com altura 44px */}
      <div
        role="tablist"
        aria-label="Seções de Finanças"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1"
      >
        {subTabs.map(({ id, label, Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeSubTab(id)}
              className={`nilo-botao min-h-[44px] h-11 px-4 rounded-xl text-[13px] font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao ${
                active
                  ? 'bg-petroleo text-white'
                  : 'bg-superficie-suave text-texto hover:bg-divisor'
              }`}
            >
              <Icon size={20} strokeWidth={1.9} className="shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {subTab === 'visao' && (
        <div className="space-y-4">
          {/* Cartão de resumo em petróleo (#03454F) */}
          <button
            type="button"
            onClick={() => onChangeSubTab('lancamentos')}
            className="nilo-botao w-full rounded-[16px] bg-petroleo text-white p-5 text-left border border-petroleo-medio focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dourado"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[13px] font-medium text-white/85">
                <Wallet size={20} strokeWidth={1.9} className="text-dourado" aria-hidden="true" />
                <span>Saldo disponível</span>
              </div>
              <ChevronRight size={20} className="text-white/80" aria-hidden="true" />
            </div>
            <p className="mt-2 text-[30px] sm:text-[34px] font-bold tracking-tight text-white nilo-numero inline-flex items-center gap-2">
              {isProjectedPositive ? (
                <ArrowUp size={22} className="text-white/85 shrink-0" aria-hidden="true" />
              ) : (
                <ArrowDown size={22} className="text-white/85 shrink-0" aria-hidden="true" />
              )}
              <span>
                {isProjectedPositive ? '+' : '−'}
                {formatBRL(Math.abs(cashflow.projectedBalance), state.hideValues)}
              </span>
            </p>
            <p className="mt-1.5 text-[12px] text-white/80 nilo-numero">
              Previsto para {formatMonthPillLabel(selectedMonth, currentMonth)} · Ver movimentações
            </p>
          </button>

          {/* Grade 3x3 de ações rápidas */}
          <div className="grid grid-cols-3 gap-2">
            {financasGrid.map(({ label, Icon, accentGold, onClick }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                className="nilo-cartao nilo-botao p-3 flex flex-col items-center justify-center gap-2 min-h-[84px] hover:border-acao/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
              >
                <Icon
                  size={24}
                  strokeWidth={1.9}
                  aria-hidden="true"
                  className={accentGold ? 'text-dourado-texto' : 'text-petroleo'}
                />
                <span className="text-[11.5px] font-semibold text-texto text-center leading-tight line-clamp-1">
                  {label}
                </span>
              </button>
            ))}
          </div>

          {/* Próximo compromisso */}
          <button
            type="button"
            onClick={() => {
              setTxFilter('pendentes');
              onChangeSubTab('lancamentos');
            }}
            className="nilo-cartao nilo-botao w-full p-4 flex items-center justify-between gap-3 text-left hover:border-acao/40"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-superficie-suave border border-borda-sutil flex items-center justify-center text-petroleo shrink-0">
                <CalendarCheck size={20} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-texto">Próximo compromisso</p>
                <p className="text-[12px] text-texto-secundario truncate">
                  {nextCommitment
                    ? `${nextCommitment.title} · Vence em ${nextCommitment.dueDate ?? nextCommitment.date}`
                    : 'Nenhum compromisso pendente no momento'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 nilo-numero">
              {nextCommitment && (
                <span className="text-[14px] font-bold text-negativo inline-flex items-center gap-1">
                  <ArrowDown size={14} aria-hidden="true" />
                  −{formatBRL(nextCommitment.amount, state.hideValues)}
                </span>
              )}
              <ChevronRight size={18} className="text-texto-secundario" aria-hidden="true" />
            </div>
          </button>

          <div id="financas-relatorios" className="pt-1">
            <MonthSelectorStrip />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Coluna 1: Transações + Rosca + Categorias */}
            <div className={`lg:col-span-7 ${cardSurface} space-y-5`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[18px] font-bold text-texto">Transações</h2>
                <span className="text-[12px] font-bold text-texto-secundario nilo-numero">
                  Total: {formatBRL(activeTotalSpent, state.hideValues)}
                </span>
              </div>

              <div className="flex justify-center py-1">
                <AllocationDonut
                  items={donutItems}
                  centerLabel={
                    consumptionMode === 'despesa'
                      ? 'Gastos'
                      : consumptionMode === 'receita'
                      ? 'Entradas'
                      : 'Aportes'
                  }
                  hideValues={state.hideValues}
                  colors={CONSUMPTION_COLORS}
                  stacked
                />
              </div>

              {/* Botões segmentados */}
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
                    className={`nilo-botao min-h-[44px] px-3 rounded-xl text-[12px] font-semibold transition-colors ${
                      consumptionMode === mode
                        ? 'bg-petroleo text-white'
                        : 'bg-superficie-suave text-texto hover:bg-divisor'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Linhas de categoria com divisores #B9D6D1 */}
              <div className="divide-y divide-borda-sutil">
                {categoryBreakdown.filter((c) => c.spent > 0).length === 0 ? (
                  <div className="py-6 flex flex-col items-center gap-2 text-center">
                    <AvatarPortrait
                      mood="analitico"
                      size={44}
                      alt="Nilo em modo analítico"
                    />
                    <p className="text-[12px] text-texto-secundario">
                      Nenhum registro desta natureza em {selectedMonth}.
                    </p>
                  </div>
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
                        <div key={c.category} className="py-3 flex items-center gap-3 nilo-numero">
                          <span
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${meta.badgeClass}`}
                          >
                            <CatIcon size={20} strokeWidth={1.9} aria-hidden="true" />
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <span className="text-[13px] font-bold text-texto truncate">
                                {c.category}
                              </span>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-[13px] font-bold text-texto">
                                  {formatBRL(c.spent, state.hideValues)}
                                </span>
                                {budgetDelta !== null ? (
                                  <span
                                    className={`text-[11px] font-bold inline-flex items-center gap-0.5 justify-end min-w-[46px] ${
                                      budgetDelta > 0 ? 'text-negativo' : 'text-positivo'
                                    }`}
                                  >
                                    {budgetDelta > 0 ? (
                                      <ArrowUp size={12} aria-hidden="true" />
                                    ) : (
                                      <CheckCircle2 size={12} aria-hidden="true" />
                                    )}
                                    <span>
                                      {budgetDelta > 0 ? '+' : ''}
                                      {formatNumber(budgetDelta, 0)}%
                                    </span>
                                  </span>
                                ) : (
                                  <span className="text-[11px] font-semibold text-texto-secundario w-10 text-right">
                                    {formatNumber(c.sharePct, 0)}%
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="h-1.5 rounded-full bg-fundo overflow-hidden">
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

            {/* Coluna 2: Resumo Mensal & Barras Verticais */}
            <div className="lg:col-span-5 space-y-4">
              <div className={`${cardSurface} space-y-5`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[18px] font-bold text-texto">Fluxo e Orçamento</h2>
                  <span className="text-[12px] font-bold text-acao nilo-numero">
                    {cashflow.salaryCommitmentPct !== null
                      ? `Comp. ${formatNumber(cashflow.salaryCommitmentPct, 0)}%`
                      : 'Sem salário no mês'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 items-end">
                  <div className="space-y-3 nilo-numero">
                    <div>
                      <p className="text-[11px] font-semibold text-texto-secundario">
                        Renda Mensal
                      </p>
                      <p className="text-[16px] font-bold text-positivo inline-flex items-center gap-1">
                        <ArrowUp size={15} aria-hidden="true" />
                        <span>+{formatBRL(cashflow.totalIncomePlanned, state.hideValues)}</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-texto-secundario">
                        Valor Utilizado
                      </p>
                      <p className="text-[16px] font-bold text-negativo inline-flex items-center gap-1">
                        <ArrowDown size={15} aria-hidden="true" />
                        <span>−{formatBRL(cashflow.expensesPlanned, state.hideValues)}</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-texto-secundario">
                        Saldo Disponível
                      </p>
                      <p
                        className={`text-[16px] font-bold inline-flex items-center gap-1 ${
                          isProjectedPositive ? 'text-positivo' : 'text-negativo'
                        }`}
                      >
                        {isProjectedPositive ? (
                          <ArrowUp size={15} aria-hidden="true" />
                        ) : (
                          <ArrowDown size={15} aria-hidden="true" />
                        )}
                        <span>
                          {isProjectedPositive ? '+' : '−'}
                          {formatBRL(Math.abs(cashflow.projectedBalance), state.hideValues)}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Barras verticais */}
                  <div className="flex items-end justify-end gap-2 h-28 pt-3">
                    {categoryBreakdown
                      .filter((c) => c.spent > 0)
                      .slice(0, 4)
                      .map((c, idx) => (
                        <div
                          key={c.category}
                          className="flex flex-col items-center gap-1 h-full justify-end flex-1"
                        >
                          <span className="text-[10px] font-bold text-texto-secundario nilo-numero">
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
                      className={`nilo-botao min-h-[44px] px-2 rounded-xl text-[12px] font-semibold transition-colors ${
                        expenseKindFilter === kind && consumptionMode === 'despesa'
                          ? 'bg-petroleo text-white'
                          : 'bg-superficie-suave text-texto hover:bg-divisor'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Barra de Orçamento Mensal */}
                <div className="pt-3 border-t border-borda-sutil">
                  <div className="flex items-center justify-between text-[12px] mb-1.5 nilo-numero">
                    <span className="font-bold text-texto">Limite do orçamento</span>
                    <span className="font-bold text-petroleo">
                      {formatNumber(budgetUsedPct, 0)}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-fundo overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        budgetUsedPct > 100
                          ? 'bg-negativo'
                          : budgetUsedPct >= state.budget.alertThresholdPercent
                          ? 'bg-dourado'
                          : 'bg-petroleo'
                      }`}
                      style={{ width: `${Math.min(100, budgetUsedPct)}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-texto-secundario nilo-numero">
                    {formatBRL(cashflow.expensesPlanned, state.hideValues)} de{' '}
                    {formatBRL(state.budget.overallLimit, state.hideValues)} definidos
                  </p>
                  {budgetUsedPct >= state.budget.alertThresholdPercent && (
                    <div
                      className={`mt-2 flex items-center gap-1.5 text-[12px] font-semibold ${
                        budgetUsedPct > 100 ? 'text-negativo' : 'text-petroleo'
                      }`}
                    >
                      <AlertTriangle size={16} className="shrink-0" aria-hidden="true" />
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
                    className="nilo-botao min-h-[44px] px-6 rounded-full bg-superficie-suave border border-borda-sutil text-[12px] font-semibold text-texto inline-flex items-center gap-2 hover:bg-divisor transition-colors"
                  >
                    <Plus size={18} className="text-petroleo" aria-hidden="true" />
                    <span>Nova despesa</span>
                  </button>
                </div>
              </div>

              {/* Cards compactos de Receitas / Despesas / Aportes */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-[16px] bg-superficie border border-divisor p-3 nilo-numero">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-positivo">
                    <ArrowUp size={13} aria-hidden="true" />
                    <span>Receitas</span>
                  </div>
                  <p className="mt-1 text-[13px] font-bold text-positivo truncate">
                    +{formatBRL(cashflow.totalIncomePlanned, state.hideValues)}
                  </p>
                </div>

                <div className="rounded-[16px] bg-superficie border border-divisor p-3 nilo-numero">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-negativo">
                    <ArrowDown size={13} aria-hidden="true" />
                    <span>Despesas</span>
                  </div>
                  <p className="mt-1 text-[13px] font-bold text-negativo truncate">
                    −{formatBRL(cashflow.expensesPlanned, state.hideValues)}
                  </p>
                </div>

                <div className="rounded-[16px] bg-superficie border border-divisor p-3 nilo-numero">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-petroleo">
                    <TrendingUp size={13} aria-hidden="true" />
                    <span>Aportes</span>
                  </div>
                  <p className="mt-1 text-[13px] font-bold text-petroleo truncate">
                    +{formatBRL(cashflow.aportesPlanned, state.hideValues)}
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
              toast.success('Holerite salvo.', 'Aplicado ao cálculo de comprometimento.');
            }}
            className={`${cardSurface} space-y-4`}
          >
            <h2 className="text-[18px] font-bold text-texto">
              Cadastro de Salário e Holerite
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-[12px] font-semibold text-texto space-y-1">
                <span>Mês de referência</span>
                <input
                  type="month"
                  value={payslipDraft.referenceMonth}
                  onChange={(e) =>
                    setPayslipDraft({ ...payslipDraft, referenceMonth: e.target.value })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto"
                />
              </label>
              <label className="text-[12px] font-semibold text-texto space-y-1">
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
                  className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
                />
              </label>
              <label className="text-[12px] font-semibold text-texto space-y-1">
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
                  className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
                />
              </label>
              <label className="text-[12px] font-semibold text-texto space-y-1">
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
                  className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
                />
              </label>
              <label className="text-[12px] font-semibold text-texto space-y-1">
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
                  className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
                />
              </label>
              <label className="text-[12px] font-semibold text-texto space-y-1">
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
                  className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
                />
              </label>
              <label className="text-[12px] font-semibold text-texto space-y-1 sm:col-span-2">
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
                  className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
                />
              </label>
            </div>

            <button
              type="submit"
              className="nilo-botao w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full bg-petroleo hover:bg-petroleo-medio text-white text-[13px] font-semibold transition-colors"
            >
              Salvar holerite
            </button>
          </form>

          <div className={`${cardSurface} space-y-3`}>
            <h2 className="text-[18px] font-bold text-texto">
              Metodologia de Comprometimento Salarial
            </h2>
            <p className="text-[14px] text-texto">
              Comprometimento atual no mês {selectedMonth}:{' '}
              <strong className="text-[20px] nilo-numero text-petroleo">
                {cashflow.salaryCommitmentPct !== null
                  ? `${formatNumber(cashflow.salaryCommitmentPct, 1)}%`
                  : 'Indisponível (holerite de outra competência)'}
              </strong>
            </p>
            <div className="rounded-[12px] bg-superficie-suave border border-borda-sutil p-4 text-[12px] space-y-2 text-texto">
              <p>
                <strong>Fórmula aplicada:</strong> Despesas previstas no mês (
                {formatBRL(cashflow.expensesPlanned, state.hideValues)}) ÷ (Salário líquido + Outras
                receitas) (
                {formatBRL(
                  state.payslip.netSalary + state.payslip.otherIncome,
                  state.hideValues
                )}
                ).
              </p>
              <p className="text-texto-secundario">
                Benefícios específicos (VA/VR) são somados na capacidade total de renda, mas
                mantidos separados da base salarial líquida para maior rigor.
              </p>
              <p className="text-texto-secundario">
                Referência educativa: manter despesas totais abaixo de 70% da renda líquida
                favorece constância em reserva e aportes.
              </p>
            </div>
          </div>
        </div>
      )}

      {subTab === 'lancamentos' && (
        <div className="space-y-4">
          <MonthSelectorStrip />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <form onSubmit={handleTxSubmit} className={`${cardSurface} space-y-3 h-fit`}>
              <h2 className="text-[16px] font-bold text-texto">
                {editingTxId ? 'Editar lançamento' : 'Novo lançamento'}
              </h2>

              <label className="block text-[12px] font-semibold text-texto space-y-1">
                <span>Descrição</span>
                <input
                  type="text"
                  required
                  placeholder="Ex.: Energia elétrica, Aporte FIIs..."
                  value={txForm.title}
                  onChange={(e) => setTxForm({ ...txForm, title: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="text-[12px] font-semibold text-texto space-y-1">
                  <span>Valor (R$)</span>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={txForm.amount}
                    onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
                  />
                </label>

                <label className="text-[12px] font-semibold text-texto space-y-1">
                  <span>Tipo</span>
                  <select
                    value={txForm.type}
                    onChange={(e) =>
                      setTxForm({ ...txForm, type: e.target.value as TransactionType })
                    }
                    className="w-full min-h-[44px] px-2.5 rounded-xl bg-fundo border border-divisor text-texto"
                  >
                    <option value="despesa">Despesa</option>
                    <option value="receita">Receita extra</option>
                    <option value="aporte">Aporte investimentos</option>
                    <option value="reserva">Transferência reserva</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="text-[12px] font-semibold text-texto space-y-1">
                  <span>Categoria</span>
                  <select
                    value={txForm.category}
                    onChange={(e) =>
                      setTxForm({ ...txForm, category: e.target.value as ExpenseCategory })
                    }
                    className="w-full min-h-[44px] px-2.5 rounded-xl bg-fundo border border-divisor text-texto"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-[12px] font-semibold text-texto space-y-1">
                  <span>Data / Vencimento</span>
                  <input
                    type="date"
                    value={txForm.dueDate}
                    onChange={(e) =>
                      setTxForm({ ...txForm, date: e.target.value, dueDate: e.target.value })
                    }
                    className="w-full min-h-[44px] px-2.5 rounded-xl bg-fundo border border-divisor text-texto"
                  />
                </label>
              </div>

              <div className="space-y-1 pt-1 text-[12px] font-medium text-texto">
                <label className="flex items-center gap-2.5 cursor-pointer min-h-[44px]">
                  <input
                    type="checkbox"
                    checked={txForm.paid}
                    onChange={(e) => setTxForm({ ...txForm, paid: e.target.checked })}
                    className="w-5 h-5 accent-petroleo"
                  />
                  <span>Já pago / efetivado</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer min-h-[44px]">
                  <input
                    type="checkbox"
                    checked={txForm.recurring}
                    onChange={(e) => setTxForm({ ...txForm, recurring: e.target.checked })}
                    className="w-5 h-5 accent-petroleo"
                  />
                  <span>Lançamento recorrente mensal</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer min-h-[44px]">
                  <input
                    type="checkbox"
                    checked={txForm.isSubscription}
                    onChange={(e) =>
                      setTxForm({ ...txForm, isSubscription: e.target.checked })
                    }
                    className="w-5 h-5 accent-petroleo"
                  />
                  <span>Assinatura (streaming, apps, serviços)</span>
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isSubmittingTx}
                  className="nilo-botao flex-1 min-h-[44px] px-4 py-2 rounded-full bg-petroleo hover:bg-petroleo-medio text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <Plus size={18} aria-hidden="true" />
                  <span>{editingTxId ? 'Salvar alterações' : 'Registrar'}</span>
                </button>
                {editingTxId && (
                  <button
                    type="button"
                    onClick={() => setEditingTxId(null)}
                    className="nilo-botao min-h-[44px] px-4 py-2 rounded-full bg-superficie-suave text-texto text-[12px] font-semibold"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>

            {/* Histórico de movimentações com divisores #B9D6D1 */}
            <div className={`lg:col-span-2 ${cardSurface} space-y-4`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[18px] font-bold text-texto">
                  Histórico de movimentações
                </h2>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['todos', 'pendentes', 'recorrentes', 'assinaturas'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTxFilter(f)}
                      className={`nilo-botao min-h-[44px] px-3.5 py-1 rounded-full text-[12px] font-semibold capitalize transition-colors ${
                        txFilter === f
                          ? 'bg-petroleo text-white'
                          : 'bg-superficie-suave text-texto hover:bg-divisor'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {monthTransactions.length === 0 ? (
                <div className="py-8 flex flex-col items-center gap-2.5 text-center">
                  <AvatarPortrait
                    mood="analitico"
                    size={52}
                    alt="Nilo em modo analítico"
                  />
                  <p className="text-[12px] text-texto-secundario max-w-xs">
                    Nenhum lançamento encontrado para este filtro no mês selecionado.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-borda-sutil">
                  {monthTransactions.map((tx) => {
                    const isIncome = tx.type === 'receita';
                    const isExpense = tx.type === 'despesa';
                    const toneClass = isIncome
                      ? 'text-positivo'
                      : isExpense
                      ? 'text-negativo'
                      : 'text-petroleo';

                    return (
                      <li
                        key={tx.id}
                        className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="w-10 h-10 rounded-full bg-superficie-suave border border-borda-sutil text-petroleo flex items-center justify-center shrink-0">
                            {isIncome ? (
                              <ArrowUp size={20} className="text-positivo" aria-hidden="true" />
                            ) : isExpense ? (
                              <ArrowDown size={20} className="text-negativo" aria-hidden="true" />
                            ) : (
                              <TrendingUp size={20} className="text-petroleo" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-[14px] font-bold text-texto truncate">
                                {tx.title}
                              </p>
                              {tx.recurring && (
                                <Repeat
                                  size={14}
                                  className="text-acao shrink-0"
                                  aria-label="Recorrente"
                                />
                              )}
                            </div>
                            <p className="text-[12px] mt-0.5 nilo-numero flex flex-wrap items-center gap-1.5">
                              <span className={`font-bold inline-flex items-center gap-0.5 ${toneClass}`}>
                                {isIncome ? (
                                  <ArrowUp size={12} aria-hidden="true" />
                                ) : isExpense ? (
                                  <ArrowDown size={12} aria-hidden="true" />
                                ) : (
                                  <TrendingUp size={12} aria-hidden="true" />
                                )}
                                {isExpense ? '−' : '+'}
                                {formatBRL(tx.amount, state.hideValues)}
                              </span>
                              <span className="text-texto-secundario">
                                · {tx.category}
                                {tx.isSubscription ? ' · Assinatura' : ''}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[11px] font-semibold text-texto-secundario nilo-numero mr-1">
                            {tx.dueDate ?? tx.date}
                          </span>

                          <button
                            type="button"
                            onClick={() => {
                              onUpdateTransaction({ ...tx, paid: !tx.paid });
                              toast.info(tx.paid ? 'Marcado como pendente.' : 'Marcado como pago.', tx.title);
                            }}
                            className={`nilo-botao min-h-[44px] px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                              tx.paid
                                ? 'bg-superficie-suave text-positivo'
                                : 'bg-fundo border border-divisor text-texto-secundario'
                            }`}
                            title="Alternar pago / pendente"
                          >
                            {tx.paid ? (
                              <CheckCircle2 size={14} aria-hidden="true" />
                            ) : (
                              <Clock size={14} aria-hidden="true" />
                            )}
                            <span>{tx.paid ? 'Pago' : 'Pendente'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => startEditTx(tx)}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-fundo transition-colors"
                            aria-label={`Editar ${tx.title}`}
                          >
                            <Pencil size={18} className="text-texto-secundario" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setTxToDelete(tx)}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-negativo hover:bg-fundo transition-colors"
                            aria-label={`Excluir ${tx.title}`}
                          >
                            <Trash2 size={18} aria-hidden="true" />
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
            <label className="text-[12px] font-semibold text-texto space-y-1">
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
                className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
              />
            </label>
            <label className="text-[12px] font-semibold text-texto space-y-1">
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
                className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
              />
            </label>
          </div>

          <FixedBillsPanel state={state} categories={CATEGORIES} today={budgetToday} onSave={onSaveFixedBill} onPayment={onUpdateTransaction} onPause={(bill) => onSaveFixedBill({ ...bill, active: !bill.active })} />
          <section className="nilo-cartao p-4 space-y-2" aria-label="Resumo semanal">
            <h2 className="font-display text-sm font-extrabold text-petroleo">Resumo da semana atual</h2>
            <p className="text-sm text-texto">Pago de {budgetWeek.from.split('-').reverse().join('/')} até hoje: {formatBRL(weeklyTotal / 100, state.hideValues)}</p>
            {weeklySpending.length > 0 && (
              <ul className="text-xs text-texto-secundario space-y-1">
                {weeklySpending.slice(0, 3).map(([category, amount]) => (
                  <li key={category}>{category} · {formatBRL(amount.paidCents / 100, state.hideValues)}</li>
                ))}
              </ul>
            )}
          </section>
          <div className="space-y-3">
            <h2 className="text-[15px] font-bold text-texto">
              Limites por categoria vs realizado/previsto
            </h2>
            <div className="divide-y divide-borda-sutil lg:divide-y-0 lg:grid lg:grid-cols-2 lg:gap-3">
              {CATEGORIES.filter((c) => c !== 'Investimentos').map((cat) => {
                const limit = state.budget.categoryLimits[cat] ?? 0;
                const category = monthlySpending.get(cat);
                const spent = (category?.paidCents ?? 0) / 100;
                const planned = (category?.plannedCents ?? 0) / 100;
                const pct = limit > 0 ? (spent / limit) * 100 : 0;
                const atLimit = limit > 0 && pct >= 100;
                const isNear = limit > 0 && pct >= state.budget.alertThresholdPercent;
                const meta = CATEGORY_META[cat] ?? CATEGORY_META.Outros;
                const CatIcon = meta.Icon;

                return (
                  <div
                    key={cat}
                    className="py-3.5 lg:p-3.5 lg:rounded-[16px] lg:bg-fundo lg:border lg:border-divisor space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${meta.badgeClass}`}
                        >
                          <CatIcon size={18} strokeWidth={1.9} aria-hidden="true" />
                        </span>
                        <span className="text-[13px] font-bold text-texto">{cat}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[12px] text-texto-secundario nilo-numero">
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
                          className="w-24 min-h-[44px] px-2.5 rounded-lg bg-superficie border border-divisor text-[12px] font-semibold text-texto nilo-numero"
                        />
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-divisor/50 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          atLimit
                            ? 'bg-negativo'
                            : isNear
                            ? 'bg-dourado'
                            : 'bg-petroleo'
                        }`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                    <p className="text-xs text-texto-secundario">
                      Previsto {formatBRL(planned, state.hideValues)}
                      {limit > 0 && ` · Restante ${formatBRL(Math.max(0, limit - spent), state.hideValues)}`}
                    </p>
                    {(atLimit || isNear) && (
                      <p
                        className={`text-[11px] font-semibold inline-flex items-center gap-1 ${
                          atLimit ? 'text-negativo' : 'text-petroleo'
                        }`}
                      >
                        <AlertTriangle size={13} aria-hidden="true" />
                        <span>
                          {pct > 100 ? 'Limite excedido' : atLimit ? 'Limite atingido' : 'Próximo do limite'} (
                          {formatNumber(pct, 0)}%)
                        </span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => toast.success('Orçamento atualizado.')}
              className="nilo-botao min-h-[44px] px-6 rounded-full bg-petroleo hover:bg-petroleo-medio text-white text-[13px] font-semibold transition-colors"
            >
              Salvar orçamento
            </button>
          </div>
        </div>
      )}

      {subTab === 'metas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`lg:col-span-8 ${cardSurface} space-y-5`}>
            {state.goals.some((g) => g.targetAmount > 0 && g.currentAmount >= g.targetAmount) && (
              <div className="rounded-[12px] bg-superficie-suave border border-borda-sutil p-3.5 flex items-center gap-3">
                <AvatarPortrait
                  mood="conquista"
                  size={44}
                  alt="Nilo celebrando meta alcançada"
                />
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-petroleo">
                    Meta financeira alcançada!
                  </p>
                  <p className="text-[12px] text-texto-secundario">
                    Você completou 100% de um cofre planejado. Considere direcionar novos aportes para o próximo objetivo.
                  </p>
                </div>
              </div>
            )}

            <div>
              <h2 className="text-[18px] font-bold text-texto">Metas</h2>

              <div className="mt-3 divide-y divide-borda-sutil">
                <div className="py-3 flex items-center gap-3.5">
                  <Wallet size={22} strokeWidth={1.9} className="text-petroleo shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[12px] text-texto-secundario">
                      Dinheiro total nas metas
                    </p>
                    <p className="text-[18px] font-bold text-texto nilo-numero">
                      {formatBRL(totalGoalsCurrent, state.hideValues)}
                    </p>
                  </div>
                </div>

                <div className="py-3 flex items-center gap-3.5">
                  <ShieldCheck size={22} strokeWidth={1.9} className="text-positivo shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[12px] text-texto-secundario">
                      Reserva de emergência e aporte mensal planejado
                    </p>
                    <p className="text-[16px] font-bold text-positivo nilo-numero inline-flex items-center gap-1.5">
                      <ArrowUp size={14} aria-hidden="true" />
                      <span>
                        {formatNumber(cashflow.emergencyMonths, 1)} meses cobertos · +
                        {formatBRL(totalGoalsMonthly, state.hideValues)}/mês
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="divide-y divide-borda-sutil border-t border-borda-sutil">
              {state.goals.map((g) => {
                const pct =
                  g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0;
                return (
                  <div key={g.id} className="py-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-11 h-11 rounded-full bg-petroleo text-white flex items-center justify-center shrink-0">
                          {g.isEmergencyReserve ? (
                            <ShieldCheck size={20} strokeWidth={1.9} aria-hidden="true" />
                          ) : (
                            <Flag size={20} strokeWidth={1.9} aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-[15px] font-bold text-texto truncate">{g.name}</h3>
                          <p className="text-[11px] text-texto-secundario nilo-numero">
                            Prazo {g.deadline} · +{formatBRL(g.monthlyContribution, state.hideValues)}
                            /mês
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0 nilo-numero">
                        <p className="text-[14px] font-bold text-texto">
                          {formatBRL(g.targetAmount, state.hideValues)}
                        </p>
                        <p className="text-[11px] font-bold text-positivo">
                          {formatNumber(pct, 0)}%
                        </p>
                      </div>
                    </div>

                    <div className="h-1.5 rounded-full bg-fundo overflow-hidden">
                      <div
                        className="h-full rounded-full bg-petroleo transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[12px] font-bold text-texto nilo-numero">
                        Saldo atual: {formatBRL(g.currentAmount, state.hideValues)}
                      </p>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const aporteVal = Math.max(50, g.monthlyContribution);
                            const newAmount = g.currentAmount + aporteVal;
                            onUpdateGoal({
                              ...g,
                              currentAmount: newAmount,
                            });
                            if (newAmount >= g.targetAmount) {
                              toast.success('Meta atingida!', g.name);
                            } else {
                              toast.success('Aporte na meta registrado.', g.name);
                            }
                          }}
                          className="nilo-botao min-h-[44px] px-3.5 py-1 rounded-full bg-superficie-suave hover:bg-divisor text-petroleo text-[12px] font-semibold inline-flex items-center gap-1"
                        >
                          <Plus size={14} aria-hidden="true" />
                          <span>
                            Aportar{' '}
                            {formatBRL(Math.max(50, g.monthlyContribution), state.hideValues)}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setGoalToDelete(g)}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-negativo hover:bg-fundo transition-colors"
                          aria-label={`Excluir ${g.name}`}
                        >
                          <Trash2 size={18} aria-hidden="true" />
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
                className="nilo-botao min-h-[44px] px-6 rounded-full bg-superficie-suave border border-borda-sutil text-[12px] font-semibold text-texto inline-flex items-center gap-2"
              >
                <Plus size={16} className="text-petroleo" aria-hidden="true" />
                <span>{showGoalForm ? 'Ocultar formulário' : 'Nova meta'}</span>
              </button>
            </div>
          </div>

          {/* Formulário Nova Meta */}
          <form
            onSubmit={handleGoalSubmit}
            className={`${
              showGoalForm ? 'block' : 'hidden lg:block'
            } lg:col-span-4 ${cardSurface} space-y-3 h-fit`}
          >
            <h2 className="text-[16px] font-bold text-texto">Nova meta financeira</h2>
            <label className="block text-[12px] font-semibold text-texto space-y-1">
              <span>Nome da meta</span>
              <input
                type="text"
                required
                placeholder="Ex.: Reserva 12 meses, Viagem..."
                value={goalForm.name}
                onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })}
                className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto"
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-[12px] font-semibold text-texto space-y-1">
                <span>Objetivo (R$)</span>
                <input
                  type="number"
                  required
                  min={1}
                  value={goalForm.targetAmount}
                  onChange={(e) => setGoalForm({ ...goalForm, targetAmount: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
                />
              </label>
              <label className="text-[12px] font-semibold text-texto space-y-1">
                <span>Acumulado (R$)</span>
                <input
                  type="number"
                  min={0}
                  value={goalForm.currentAmount}
                  onChange={(e) => setGoalForm({ ...goalForm, currentAmount: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-[12px] font-semibold text-texto space-y-1">
                <span>Aporte mensal (R$)</span>
                <input
                  type="number"
                  min={0}
                  value={goalForm.monthlyContribution}
                  onChange={(e) =>
                    setGoalForm({ ...goalForm, monthlyContribution: e.target.value })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
                />
              </label>
              <label className="text-[12px] font-semibold text-texto space-y-1">
                <span>Prazo</span>
                <input
                  type="month"
                  value={goalForm.deadline}
                  onChange={(e) => setGoalForm({ ...goalForm, deadline: e.target.value })}
                  className="w-full min-h-[44px] px-2.5 rounded-xl bg-fundo border border-divisor text-texto"
                />
              </label>
            </div>
            <label className="flex items-center gap-2.5 text-[12px] font-medium text-texto cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={goalForm.isEmergencyReserve}
                onChange={(e) =>
                  setGoalForm({ ...goalForm, isEmergencyReserve: e.target.checked })
                }
                className="w-5 h-5 accent-petroleo"
              />
              <span>Definir como Reserva de Emergência</span>
            </label>
            <button
              type="submit"
              className="nilo-botao w-full min-h-[44px] px-4 py-2 rounded-full bg-petroleo hover:bg-petroleo-medio text-white text-[13px] font-semibold"
            >
              Criar meta
            </button>
          </form>
        </div>
      )}

      <Dialog
        open={Boolean(txToDelete)}
        title="Excluir lançamento?"
        description={
          txToDelete
            ? `Tem certeza que deseja excluir "${txToDelete.title}" (${formatBRL(txToDelete.amount, state.hideValues)})?`
            : ''
        }
        confirmLabel="Excluir"
        cancelLabel="Cancelar"
        variant="destructive"
        onCancel={() => setTxToDelete(null)}
        onConfirm={() => {
          if (!txToDelete) return;
          const snapshot = txToDelete;
          setTxToDelete(null);
          onDeleteTransaction(snapshot.id);
          toast.info('Lançamento excluído.', snapshot.title, {
            actionLabel: 'Desfazer',
            onAction: () => {
              onRestoreTransaction?.(snapshot);
              toast.success('Lançamento restaurado.', snapshot.title);
            },
          });
        }}
      />

      <Dialog
        open={Boolean(goalToDelete)}
        title="Excluir meta financeira?"
        description={
          goalToDelete
            ? `Deseja remover "${goalToDelete.name}"? Essa ação remove a meta da sua lista de cofres.`
            : ''
        }
        confirmLabel="Excluir"
        cancelLabel="Cancelar"
        variant="destructive"
        onCancel={() => setGoalToDelete(null)}
        onConfirm={() => {
          if (!goalToDelete) return;
          const deletedName = goalToDelete.name;
          const id = goalToDelete.id;
          setGoalToDelete(null);
          onDeleteGoal(id);
          toast.info('Meta excluída.', deletedName);
        }}
      />
    </div>
  );
};

