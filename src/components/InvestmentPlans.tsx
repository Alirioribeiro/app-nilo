import { useState } from 'react';
import type { Asset, PriceAlert } from '../types/nilo';
import { ALLOCATION_GROUPS, planAllocation } from '../utils/investmentPlans';
import { formatBRL, formatNumber, type PortfolioPosition } from '../utils/finance';

export function AllocationPlan({ target, positions, hide, onSave }: {
  target?: number[];
  positions: PortfolioPosition[];
  hide: boolean;
  onSave: (target: number[]) => void;
}) {
  const [draft, setDraft] = useState(target ?? [50, 30, 20, 0]);
  const [cash, setCash] = useState(0);
  const { valid, incomplete, remaining, groups } = planAllocation(positions, draft, cash);
  return (
    <section className="nilo-cartao p-4 space-y-3" aria-label="Metas de alocação">
      <h2 className="font-display font-bold">Metas de alocação</h2>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (valid) onSave(draft); }}>
        <div className="grid gap-3 sm:grid-cols-2">
          {groups.map((group, index) => (
            <div key={group.name}>
              <label className="block text-sm">{ALLOCATION_GROUPS[index]} · Meta (%)
                <input className="nilo-input w-full" type="number" min="0" max="100" step=".01" value={draft[index]} onChange={(e) => {
                  const value = Number(e.target.value);
                  setDraft((previous) => previous.map((weight, i) => i === index ? value : weight));
                }} />
              </label>
              <p className="text-xs text-texto-secundario">Atual {hide ? '••%' : formatNumber(group.current, 1) + '%'}
                {valid && !incomplete && !hide ? ' · Desvio ' + formatNumber(group.current - draft[index], 1) + ' p.p.' : ''}
              </p>
              {valid && !incomplete && <p className="text-xs">Diferença para a meta {formatBRL(group.gap, hide)} · Aporte sugerido {formatBRL(group.suggestion, hide)}</p>}
            </div>
          ))}
        </div>
        <label className="block text-sm">Aporte para simular (R$)
          <input className="nilo-input w-full" type="number" min="0" step=".01" value={cash} onChange={(e) => setCash(Number(e.target.value))} />
        </label>
        {!valid && <p className="text-sm">As metas precisam somar 100%.</p>}
        {incomplete && <p className="text-sm">Há posição sem cotação válida. A alocação é parcial e a sugestão fica indisponível.</p>}
        {valid && !incomplete && <p className="text-sm">Saldo em caixa {formatBRL(remaining, hide)}</p>}
        <button type="submit" className="nilo-botao min-h-[44px] px-3" disabled={!valid}>Salvar metas</button>
      </form>
    </section>
  );
}

function saoPauloMinute() {
  return new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date()).replace(',', '');
}

export function PriceAlertsPanel({ asset, alerts, onUpdate }: {
  asset: Asset;
  alerts: PriceAlert[];
  onUpdate: (update: (alerts: PriceAlert[]) => PriceAlert[]) => void;
}) {
  const [metric, setMetric] = useState<PriceAlert['metric']>('price');
  const [direction, setDirection] = useState<PriceAlert['direction']>('above');
  const [target, setTarget] = useState('');
  const change = (id: string, transform: (alert: PriceAlert) => PriceAlert) =>
    onUpdate((current) => current.map((alert) => alert.id === id ? transform(alert) : alert));

  return (
    <section className="nilo-cartao p-4 space-y-3" aria-label={`Alertas de ${asset.ticker}`}>
      <h2 className="font-display font-bold">Alertas de {asset.ticker}</h2>
      <p className="text-xs text-texto-secundario">Verificados ao atualizar cotações com o Nilo aberto. {asset.source} · {asset.updatedAt}</p>
      <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => {
        e.preventDefault();
        const value = Number(target);
        if (!target || !Number.isFinite(value) || (metric === 'price' && value <= 0)) return;
        const alert: PriceAlert = { id: crypto.randomUUID(), ticker: asset.ticker, metric, direction, target: value, active: true, startedAt: saoPauloMinute() };
        onUpdate((current) => [...current, alert]);
        setTarget('');
      }}>
        <label>Tipo <select className="nilo-input" value={metric} onChange={(e) => setMetric(e.target.value as PriceAlert['metric'])}>
          <option value="price">Preço (R$)</option><option value="daily">Variação diária (%)</option>
        </select></label>
        <label>Regra <select className="nilo-input" value={direction} onChange={(e) => setDirection(e.target.value as PriceAlert['direction'])}>
          <option value="above">Igual ou acima</option><option value="below">Igual ou abaixo</option>
        </select></label>
        <label>Alvo <input className="nilo-input w-24" required type="number" step=".01" min={metric === 'price' ? '.01' : undefined} value={target} onChange={(e) => setTarget(e.target.value)} /></label>
        <button className="nilo-botao min-h-[44px] px-3" type="submit">Criar alerta</button>
      </form>
      {alerts.filter((alert) => alert.ticker === asset.ticker).map((alert) => (
        <div key={alert.id} className="flex flex-wrap items-center gap-3 text-sm border-t border-divisor">
          <span>{alert.direction === 'above' ? 'A partir de' : 'Até'} {alert.metric === 'price' ? formatBRL(alert.target) : formatNumber(alert.target) + '%'} · {alert.triggeredAt ? `Disparado em ${alert.triggeredAt}` : alert.active ? 'Ativo' : 'Pausado'}</span>
          <button type="button" className="min-h-[44px] underline" onClick={() => change(alert.id, (current) =>
            current.active && !current.triggeredAt ? { ...current, active: false }
              : { ...current, active: true, startedAt: saoPauloMinute(), triggeredAt: undefined, triggerValue: undefined }
          )}>{alert.active && !alert.triggeredAt ? 'Pausar' : 'Reativar'}</button>
          <button type="button" className="min-h-[44px] underline" onClick={() => onUpdate((current) => current.filter(({ id }) => id !== alert.id))}>Excluir</button>
        </div>
      ))}
    </section>
  );
}
