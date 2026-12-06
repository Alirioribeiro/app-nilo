import { useState } from 'react';
import type { ExpenseCategory, FixedBill, NiloAppState, Transaction } from '../types/nilo';
import { FIXED_BILL_PREFIX } from '../utils/fixedBills';
import { formatBRL } from '../utils/finance';

interface Props {
  state: NiloAppState;
  categories: readonly ExpenseCategory[];
  today: string;
  onSave: (bill: FixedBill) => void;
  onPayment: (transaction: Transaction) => void;
  onPause: (bill: FixedBill) => void;
}

export function FixedBillsPanel({ state, categories, today, onSave, onPayment, onPause }: Props) {
  const [bill, setBill] = useState<FixedBill | null>(null);
  const [payment, setPayment] = useState<Transaction | null>(null);
  const [show, setShow] = useState<'todas' | 'a-vencer' | 'vencidas' | 'pagas'>('todas');
  const occurrences = state.transactions.filter((tx) =>
    tx.id.startsWith(FIXED_BILL_PREFIX) && tx.id.endsWith(':' + today.slice(0, 7)));
  const pending = occurrences.filter((tx) => !tx.paid);
  const nextAlert = pending.filter((tx) => {
    const days = (Date.parse(tx.dueDate ?? tx.date) - Date.parse(today)) / 86400000;
    const billId = tx.id.slice(FIXED_BILL_PREFIX.length, -8);
    return (days === 0 || days === 2) && !state.fixedBills?.find((bill) => bill.id === billId)?.muteReminder;
  });
  const amount = (value: number) => formatBRL(value, state.hideValues);
  return (
    <section className="nilo-cartao p-4 space-y-3" aria-label="Contas fixas">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-sm font-bold">Contas fixas</h2>
        <button type="button" className="nilo-botao min-h-[44px] px-3" onClick={() => setBill({
          id: crypto.randomUUID(), title: '', category: categories[0], amount: 0, dueDay: Number(today.slice(-2)), startsOn: today, active: true,
        })}>Nova conta fixa</button>
      </div>
      {bill && (
        <form className="grid gap-2 sm:grid-cols-2" onSubmit={(event) => {
          event.preventDefault();
          if (!bill.title.trim() || bill.amount <= 0) return;
          onSave({ ...bill, title: bill.title.trim() });
          setBill(null);
        }}>
          <label>Nome <input required className="nilo-input w-full" value={bill.title} onChange={(e) => setBill({ ...bill, title: e.target.value })} /></label>
          <label>Categoria <select className="nilo-input w-full" value={bill.category} onChange={(e) => setBill({ ...bill, category: e.target.value as ExpenseCategory })}>
            {categories.map((category) => <option key={category}>{category}</option>)}
          </select></label>
          <label>Valor previsto <input required type="number" min="0.01" step=".01" className="nilo-input w-full" value={bill.amount || ''} onChange={(e) => setBill({ ...bill, amount: Number(e.target.value) })} /></label>
          <label>Dia do vencimento <input required type="number" min="1" max="31" className="nilo-input w-full" value={bill.dueDay} onChange={(e) => setBill({ ...bill, dueDay: Number(e.target.value) })} /></label>
          <label>Início <input required type="date" className="nilo-input w-full" value={bill.startsOn} onChange={(e) => setBill({ ...bill, startsOn: e.target.value })} /></label>
          <label>Forma de pagamento <input className="nilo-input w-full" value={bill.paymentMethod ?? ''} onChange={(e) => setBill({ ...bill, paymentMethod: e.target.value })} /></label>
          <button className="nilo-botao min-h-[44px]" type="submit">Salvar conta</button>
          <button className="nilo-botao min-h-[44px]" type="button" onClick={() => setBill(null)}>Cancelar</button>
        </form>
      )}
      {(state.fixedBills ?? []).map((item) => (
        <div key={item.id} className="flex flex-wrap items-center gap-x-3 text-sm">
          <span>{item.title} · {item.active ? 'Ativa' : 'Pausada'}</span>
          <button type="button" className="min-h-[44px] underline" onClick={() => setBill(item)}>Editar</button>
          <button type="button" className="min-h-[44px] underline" onClick={() => onPause(item)}>
            {item.active ? 'Pausar' : 'Reativar'}
          </button>
        </div>
      ))}
      {nextAlert.length > 0 && <p role="status" className="text-sm">Confira os próximos vencimentos de {nextAlert.map((tx) => tx.title).join(', ')}.</p>}
      <label className="text-sm">Contas do mês <select className="nilo-input" value={show} onChange={(e) => setShow(e.target.value as typeof show)}>
        <option value="todas">Todas</option><option value="a-vencer">A vencer</option><option value="vencidas">Vencidas</option><option value="pagas">Pagas</option>
      </select></label>
      <p className="text-sm">Total a pagar {amount(pending.reduce((sum, tx) => sum + tx.amount, 0))}</p>
      {occurrences.map((tx) => {
        const dueDate = tx.dueDate ?? tx.date;
        const status = tx.paid ? 'pagas' : dueDate < today ? 'vencidas' : 'a-vencer';
        if (show !== 'todas' && status !== show) return null;
        return (
          <div key={tx.id} className="flex flex-wrap items-center gap-x-3 border-t border-divisor text-sm">
            <span>{tx.title} · {amount(tx.amount)} · {tx.paid ? 'Paga' : status === 'vencidas' ? 'Vencida' : 'A vencer'} · {dueDate.split('-').reverse().join('/')}</span>
            <button type="button" className="min-h-[44px] underline" onClick={() => {
              if (!tx.paid) setPayment({ ...tx, fixedBillExpectedAmount: tx.amount, date: today, paid: true });
              else {
                const billId = tx.id.slice(FIXED_BILL_PREFIX.length, -8);
                const original = state.fixedBills?.find((record) => record.id === billId);
                onPayment({ ...tx, date: dueDate, paid: false, amount: tx.fixedBillExpectedAmount ?? original?.amount ?? tx.amount });
              }
            }}>{tx.paid ? 'Desfazer baixa' : 'Dar baixa'}</button>
          </div>
        );
      })}
      {payment && <form className="flex flex-wrap gap-2" onSubmit={(e) => {
        e.preventDefault();
        onPayment(payment);
        setPayment(null);
      }}>
        <label>Valor pago <input required className="nilo-input" type="number" min=".01" step=".01" value={payment.amount || ''} onChange={(e) => setPayment({ ...payment, amount: Number(e.target.value) })} /></label>
        <label>Data do pagamento <input required className="nilo-input" type="date" max={today} value={payment.date} onChange={(e) => setPayment({ ...payment, date: e.target.value })} /></label>
        <button type="submit" className="nilo-botao min-h-[44px]">Confirmar pagamento</button>
        <button type="button" className="nilo-botao min-h-[44px]" onClick={() => setPayment(null)}>Cancelar</button>
      </form>}
    </section>
  );
}
