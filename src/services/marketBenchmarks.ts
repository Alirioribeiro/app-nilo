type BenchmarkReturns = { cdiPct: number | null; ibovespaPct: number | null };

const DAY = 86400000;
const cache = new Map<string, { expires: number; value: BenchmarkReturns }>();

function bcbDate(value: string) {
  return value.split('-').reverse().join('/');
}

export async function fetchMarketBenchmarks(from: string, through: string): Promise<BenchmarkReturns | null> {
  const first = Date.parse(from);
  const last = Date.parse(through);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(through) ||
      !Number.isFinite(first) || !Number.isFinite(last) || first >= last || last > Date.now() + DAY ||
      new Date(first).toISOString().slice(0, 10) !== from || new Date(last).toISOString().slice(0, 10) !== through ||
      last - first > 366 * DAY) return null;

  const key = from + ':' + through;
  const saved = cache.get(key);
  if (saved && saved.expires > Date.now()) return saved.value;

  const request = async (url: string, marketIndex = false) => {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(6000),
      ...(marketIndex ? { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } } : {}),
    });
    if (!response.ok) throw new Error('Série de mercado indisponível.');
    return response.json();
  };
  const nextDay = new Date(first + DAY).toISOString().slice(0, 10);
  const cdiQuery = new URLSearchParams({ formato: 'json', dataInicial: bcbDate(nextDay), dataFinal: bcbDate(through) });
  const indexQuery = new URLSearchParams({
    interval: '1d',
    period1: String(Math.floor((first - 10 * DAY) / 1000)),
    period2: String(Math.floor((last + DAY) / 1000)),
  });
  const [cdi, ibovespa] = await Promise.allSettled([
    request('https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados?' + cdiQuery),
    request('https://query1.finance.yahoo.com/v8/finance/chart/%5EBVSP?' + indexQuery, true)
      .catch(() => request('https://query2.finance.yahoo.com/v8/finance/chart/%5EBVSP?' + indexQuery, true)),
  ]);

  let cdiPct = null;
  if (cdi.status === 'fulfilled' && Array.isArray(cdi.value) && cdi.value.length > 0) {
    const rates = cdi.value.map((entry: { valor?: string }) => typeof entry.valor === 'string' ? Number(entry.valor.replace(',', '.')) : NaN);
    if (rates.every(Number.isFinite)) cdiPct = (rates.reduce((factor, rate) => factor * (1 + rate / 100), 1) - 1) * 100;
  }

  let ibovespaPct = null;
  if (ibovespa.status === 'fulfilled') {
    const chart = ibovespa.value?.chart?.result?.[0];
    const timestamps: number[] = Array.isArray(chart?.timestamp) ? chart.timestamp : [];
    const closes: (number | null)[] = chart?.indicators?.quote?.[0]?.close ?? [];
    let start = 0;
    let end = 0;
    for (const [index, time] of timestamps.entries()) {
      const close = closes[index];
      if (!Number.isFinite(time) || typeof close !== 'number' || !Number.isFinite(close) || close <= 0) continue;
      const day = new Date(time * 1000);
      if (!Number.isFinite(day.getTime())) continue;
      const date = day.toISOString().slice(0, 10);
      if (date <= from) start = close;
      if (date <= through) end = close;
    }
    if (start > 0 && end > 0) ibovespaPct = (end / start - 1) * 100;
  }

  const value = { cdiPct, ibovespaPct };
  if (cache.size >= 128) cache.delete(cache.keys().next().value!);
  if (cdiPct !== null || ibovespaPct !== null) cache.set(key, { expires: Date.now() + 3600000, value });
  return value;
}
