import { useEffect, useMemo, useState } from 'react';
import type { PortfolioDailySnapshot } from '../types/nilo';
import { apiUrl } from '../lib/api';
import { formatBRL, formatPercent } from '../utils/finance';
import { getPortfolioHistory } from '../utils/portfolioHistory';

const PERIODS = [['1M', 30], ['3M', 91], ['6M', 182], ['1A', 365], ['Todo o período', null]] as const;

export function PortfolioHistoryPanel({ snapshots, hide }: { snapshots?: PortfolioDailySnapshot[]; hide: boolean }) {
  const [days, setDays] = useState<number | null>(30);
  const [activeDate, setActiveDate] = useState('');
  const series = useMemo(() => getPortfolioHistory(snapshots ?? [], days), [snapshots, days]);
  const from = series[0]?.date;
  const through = series.at(-1)?.date;
  const point = series.find(({ date }) => date === activeDate) ?? series.at(-1);
  const [benchmarks, setBenchmarks] = useState<{ from: string; through: string; cdiPct: number | null; ibovespaPct: number | null } | null>(null);

  useEffect(() => {
    if (!from || !through || from === through || Date.parse(through) - Date.parse(from) > 366 * 86400000) return;
    const controller = new AbortController();
    fetch(apiUrl('/api/market/benchmarks?' + new URLSearchParams({ from, through })), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (!controller.signal.aborted) setBenchmarks({ ...data, from, through });
      }).catch(() => {});
    return () => controller.abort();
  }, [from, through]);

  const matching = benchmarks?.from === from && benchmarks?.through === through ? benchmarks : null;
  const percent = (value: number | null | undefined) => value == null ? 'Indisponível' : formatPercent(value, true, hide);
  const highest = Math.max(1, ...series.map(({ marketValue }) => marketValue));

  return (
    <section className="nilo-cartao p-4 space-y-3" aria-label="Evolução patrimonial">
      <h2 className="font-display font-bold">Evolução patrimonial</h2>
      <div className="flex flex-wrap gap-2">{PERIODS.map(([label, count]) => (
        <button type="button" key={label} aria-pressed={days === count} className="nilo-botao min-h-[44px] px-3 border border-divisor" onClick={() => setDays(count)}>{label}</button>
      ))}</div>
      {point ? (
        <>
          <label className="block text-sm">Data registrada
            <select className="nilo-input ml-2" value={point.date} onChange={(e) => setActiveDate(e.target.value)}>
              {series.map(({ date }) => <option key={date} value={date}>{date.split('-').reverse().join('/')}</option>)}
            </select>
          </label>
          {!hide && <div className="h-28 flex items-end gap-0.5 overflow-auto" aria-hidden="true">
            {series.map((daily) => <div key={daily.date} title={daily.date} className="min-w-1 flex-1 rounded-t bg-petroleo" style={{ height: Math.max(1, daily.marketValue / highest * 100) + '%' }} />)}
          </div>}
          <p className="text-sm">Patrimônio {formatBRL(point.marketValue, hide)} · Custo da posição {formatBRL(point.cost, hide)} · Retorno até a data {percent(series.length > 1 ? point.returnPct : null)}</p>
          <p className="text-sm">Carteira {percent(series.length > 1 ? series.at(-1)?.returnPct : null)} · CDI {percent(matching?.cdiPct)} · Ibovespa {percent(matching?.ibovespaPct)}</p>
          <p className="text-xs text-texto-secundario">Rentabilidade estimada ajustada pelos fluxos entre registros. CDI e Ibovespa comparam o intervalo completo de {from?.split('-').reverse().join('/')} a {through?.split('-').reverse().join('/')}. Fontes dos índices: Banco Central e Yahoo Finance.</p>
        </>
      ) : <p className="text-sm">Atualize as cotações da carteira para iniciar o histórico diário.</p>}
    </section>
  );
}
