import { useState } from 'react';
import type { FinancialGoal } from '../types/nilo';
import { calculateGoalProgress } from '../utils/financialGoals';
import { formatBRL } from '../utils/finance';
import { useToast } from './ui/Toast';

interface Props {
  goal: FinancialGoal;
  today: string;
  hide: boolean;
  onEdit: (goal: FinancialGoal) => void;
  onAdd: (id: string, amount: number, date: string) => void;
  onUndo: (id: string, contributionId: string) => void;
}

export function GoalActivity({ goal, today, hide, onEdit, onAdd, onUndo }: Props) {
  const toast = useToast();
  const [mode, setMode] = useState<'contribution' | 'edit' | null>(null);
  const [value, setValue] = useState('');
  const progress = calculateGoalProgress(goal, today.slice(0, 7));
  const money = (amount: number) => formatBRL(amount, hide);
  return (
    <div className="space-y-2 text-sm">
      {progress.remaining === 0
        ? <p className="font-semibold text-positivo">Meta concluída</p>
        : <p>Faltam {money(progress.remaining)} · {progress.monthlyRequired === null
          ? 'Atualize o prazo para recalcular' : `${money(progress.monthlyRequired)}/mês até o prazo`}
          {progress.forecast && ` · Projeção ${progress.forecast.split('-').reverse().join('/')}`}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="nilo-botao min-h-[44px] px-3" onClick={() => setMode('contribution')}>Registrar aporte</button>
        <button type="button" className="nilo-botao min-h-[44px] px-3" onClick={() => setMode('edit')}>Editar plano</button>
      </div>
      {mode === 'contribution' && (
        <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          const amount = Number(value);
          if (!Number.isFinite(amount) || amount < 0.01 || !Number.isSafeInteger(Math.round((goal.currentAmount + amount) * 100))) return;
          onAdd(goal.id, amount, today);
          setValue('');
          setMode(null);
          toast.success(goal.currentAmount < goal.targetAmount && goal.currentAmount + amount >= goal.targetAmount ? 'Meta atingida!' : 'Aporte na meta registrado.', goal.name);
        }}>
          <label>Valor do aporte <input className="nilo-input" type="number" min=".01" step=".01" required value={value} onChange={(e) => setValue(e.target.value)} /></label>
          <button className="nilo-botao min-h-[44px]" type="submit">Confirmar aporte</button>
          <button className="nilo-botao min-h-[44px]" type="button" onClick={() => setMode(null)}>Cancelar</button>
          <p className="w-full text-xs text-texto-secundario">O registro acompanha apenas o progresso do cofre.</p>
        </form>
      )}
      {mode === 'edit' && (
        <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const targetAmount = Number(form.get('target'));
          const monthlyContribution = Number(form.get('monthly'));
          const deadline = String(form.get('deadline') ?? '');
          if (!Number.isFinite(targetAmount) || targetAmount <= 0 || !Number.isFinite(monthlyContribution) ||
              monthlyContribution < 0 || !/^\d{4}-(0[1-9]|1[0-2])$/.test(deadline)) return;
          onEdit({ ...goal, targetAmount, monthlyContribution, deadline });
          setMode(null);
        }}>
          <label>Valor-alvo <input name="target" className="nilo-input" type="number" min=".01" step=".01" required defaultValue={goal.targetAmount} /></label>
          <label>Prazo <input name="deadline" className="nilo-input" type="month" required defaultValue={goal.deadline} /></label>
          <label>Aporte mensal planejado <input name="monthly" className="nilo-input" type="number" min="0" step=".01" required defaultValue={goal.monthlyContribution} /></label>
          <button className="nilo-botao min-h-[44px]" type="submit">Salvar plano</button>
          <button className="nilo-botao min-h-[44px]" type="button" onClick={() => setMode(null)}>Cancelar</button>
        </form>
      )}
      {!!goal.contributions?.length && <details>
        <summary>Histórico de aportes</summary>
        <ul>{[...goal.contributions].reverse().map((item) => <li key={item.id} className="flex flex-wrap items-center gap-x-3">
          <span>{item.date.split('-').reverse().join('/')} · {money(item.amount)}{item.reversed ? ' · Desfeito' : ''}</span>
          {!item.reversed && <button type="button" className="min-h-[44px] underline" onClick={() => onUndo(goal.id, item.id)}>Desfazer</button>}
        </li>)}</ul>
      </details>}
    </div>
  );
}
