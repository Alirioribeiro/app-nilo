import { auth } from '../lib/firebase';
import { CommunityPost, NiloAppState } from '../types/nilo';
import { CachedQuoteEntry, loadQuotesCache, saveQuotesCache } from './storage';

/**
 * Flag central de recursos online/nuvem.
 * Desligada por padrão para execução 100% local/offline-first.
 */
export const CLOUD_ENABLED: boolean =
  import.meta.env.VITE_CLOUD_ENABLED === 'true';

export type CloudStatusReason = 'disabled' | 'offline' | 'error' | 'ok';

export interface CloudResponse<T = undefined> {
  ok: boolean;
  reason: CloudStatusReason;
  message: string;
  data?: T;
}

export interface LiveQuoteResult extends CachedQuoteEntry {
  ticker: string;
  name: string;
}

const TICKER_REGEX = /^[A-Z]{4}\d{1,2}[A-Z]?$/;

function isOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

function formatSaoPauloTimestamp(epochSec?: number): string {
  const date = epochSec ? new Date(epochSec * 1000) : new Date();
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
}

function formatSaoPauloShortDate(epochSec: number): string {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
  }).formatToParts(new Date(epochSec * 1000));
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  return `${day}/${month}`;
}

export function getCloudStatusMessage(): string {
  if (!isOnline()) return 'Sem conexão';
  if (!CLOUD_ENABLED) return 'Disponível em breve';
  return 'Conectado';
}

async function fetchDirectYahooQuote(ticker: string): Promise<LiveQuoteResult | null> {
  const clean = ticker.trim().toUpperCase();
  if (!TICKER_REGEX.test(clean)) return null;

  const hosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
  for (const host of hosts) {
    try {
      const url = `https://${host}/v8/finance/chart/${encodeURIComponent(clean)}.SA?interval=1d&range=1mo`;
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(4500),
      });
      if (!response.ok) continue;

      const json = (await response.json()) as {
        chart?: {
          result?: Array<{
            meta?: {
              regularMarketPrice?: number;
              regularMarketChangePercent?: number;
              chartPreviousClose?: number;
              previousClose?: number;
              regularMarketTime?: number;
              shortName?: string;
              longName?: string;
            };
            timestamp?: number[];
            indicators?: {
              quote?: Array<{ close?: Array<number | null> }>;
            };
          }>;
        };
      };

      const result = json.chart?.result?.[0];
      const meta = result?.meta;
      if (!meta || typeof meta.regularMarketPrice !== 'number' || meta.regularMarketPrice <= 0) {
        continue;
      }

      const price = Number(meta.regularMarketPrice.toFixed(2));
      const prevClose = meta.chartPreviousClose ?? meta.previousClose ?? price;
      const rawPct =
        typeof meta.regularMarketChangePercent === 'number'
          ? meta.regularMarketChangePercent
          : prevClose > 0
          ? ((price - prevClose) / prevClose) * 100
          : 0;

      const timestamps = result.timestamp ?? [];
      const closes = result.indicators?.quote?.[0]?.close ?? [];
      const pairs: { label: string; value: number }[] = [];
      for (let i = 0; i < Math.min(timestamps.length, closes.length); i++) {
        const c = closes[i];
        if (typeof c === 'number' && c > 0) {
          pairs.push({
            label: formatSaoPauloShortDate(timestamps[i]),
            value: Number(c.toFixed(2)),
          });
        }
      }
      const recentHistory = pairs.slice(-6);
      if (recentHistory.length > 0) {
        recentHistory[recentHistory.length - 1] = { label: 'Atual', value: price };
      }

      return {
        ticker: clean,
        name: (meta.shortName || meta.longName || clean).trim(),
        price,
        dayChangePct: Number(rawPct.toFixed(2)),
        updatedAt: formatSaoPauloTimestamp(meta.regularMarketTime),
        source: 'Cotação com atraso (~15 min) · Yahoo Finance',
        stale: false,
        historyPoints: recentHistory,
      };
    } catch {
      // Tenta próximo host ou usa cache local
    }
  }

  return null;
}

export async function fetchQuotesWithCache(tickers: string[]): Promise<{
  ok: boolean;
  reason: CloudStatusReason;
  message: string;
  quotes: Record<string, CachedQuoteEntry>;
  fetchedAt: string | null;
}> {
  const cached = loadQuotesCache();

  if (!CLOUD_ENABLED) {
    return {
      ok: false,
      reason: 'disabled',
      message: 'Disponível em breve',
      quotes: cached.quotes,
      fetchedAt: cached.fetchedAt,
    };
  }

  if (!isOnline()) {
    return {
      ok: false,
      reason: 'offline',
      message: 'Sem conexão',
      quotes: cached.quotes,
      fetchedAt: cached.fetchedAt,
    };
  }

  const cleanList = Array.from(
    new Set(tickers.map((t) => t.trim().toUpperCase()).filter((t) => TICKER_REGEX.test(t)))
  ).slice(0, 25);

  if (cleanList.length === 0) {
    return {
      ok: false,
      reason: 'ok',
      message: 'Nenhum ticker B3 para atualizar',
      quotes: cached.quotes,
      fetchedAt: cached.fetchedAt,
    };
  }

  const freshQuotes: Record<string, CachedQuoteEntry> = {};
  for (let i = 0; i < cleanList.length; i += 3) {
    const batch = cleanList.slice(i, i + 3);
    const settled = await Promise.allSettled(batch.map((t) => fetchDirectYahooQuote(t)));
    for (const item of settled) {
      if (item.status === 'fulfilled' && item.value) {
        freshQuotes[item.value.ticker] = item.value;
      }
    }
  }

  const fetchedCount = Object.keys(freshQuotes).length;
  if (fetchedCount === 0) {
    return {
      ok: false,
      reason: 'error',
      message: 'Sem conexão — usando última cotação salva',
      quotes: cached.quotes,
      fetchedAt: cached.fetchedAt,
    };
  }

  const fetchedAt = formatSaoPauloTimestamp();
  saveQuotesCache(freshQuotes, fetchedAt);
  const updatedCache = loadQuotesCache();

  return {
    ok: true,
    reason: 'ok',
    message: `Atualizado em ${fetchedAt}`,
    quotes: updatedCache.quotes,
    fetchedAt: updatedCache.fetchedAt,
  };
}

export async function fetchSingleQuoteWithCache(ticker: string): Promise<{
  ok: boolean;
  reason: CloudStatusReason;
  message: string;
  quote: LiveQuoteResult | null;
}> {
  const clean = ticker.trim().toUpperCase();
  const cached = loadQuotesCache();
  const cachedEntry = cached.quotes[clean];

  if (!CLOUD_ENABLED) {
    return {
      ok: false,
      reason: 'disabled',
      message: 'Disponível em breve',
      quote: cachedEntry ? { ...cachedEntry, ticker: clean, name: clean, stale: true } : null,
    };
  }

  if (!isOnline()) {
    return {
      ok: false,
      reason: 'offline',
      message: 'Sem conexão',
      quote: cachedEntry ? { ...cachedEntry, ticker: clean, name: clean, stale: true } : null,
    };
  }

  const live = await fetchDirectYahooQuote(clean);
  if (live) {
    saveQuotesCache({ [clean]: live }, live.updatedAt);
    return {
      ok: true,
      reason: 'ok',
      message: `Atualizado em ${live.updatedAt}`,
      quote: live,
    };
  }

  return {
    ok: false,
    reason: 'error',
    message: 'Sem conexão — usando última cotação salva',
    quote: cachedEntry ? { ...cachedEntry, ticker: clean, name: clean, stale: true } : null,
  };
}

type RemoteState = { state: Partial<NiloAppState> | null; version: number };
async function accountRequest<T>(method: string, uid: string, body?: unknown): Promise<CloudResponse<T>> {
  if (!CLOUD_ENABLED) return {ok:false,reason:'disabled',message:'Nuvem desativada'};
  if (!isOnline()) return {ok:false,reason:'offline',message:'Sem conexão'};
  const user = auth?.currentUser;
  if (!user || user.uid !== uid) return {ok:false,reason:'error',message:'Sessão alterada'};
  try {
    const token = await user.getIdToken();
    if (auth?.currentUser?.uid !== uid) throw new Error('Sessão alterada');
    const response = await fetch('/api/me/state', {method, headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}, body:body === undefined ? undefined : JSON.stringify(body), cache:'no-store', signal:AbortSignal.timeout(15000)});
    if (auth?.currentUser?.uid !== uid) throw new Error('Sessão alterada');
    if (response.status === 409) return {ok:false,reason:'error',message:'Conflito: exporte seus dados antes de restaurar a nuvem.'};
    if (!response.ok) return {ok:false,reason:'error',message:'Operação não confirmada ('+response.status+')'};
    return {ok:true,reason:'ok',message:'Sincronizado.',data:await response.json() as T};
  } catch { return {ok:false,reason:'error',message:'Operação não confirmada. Dados locais preservados.'}; }
}
export function fetchCloudState(uid = auth?.currentUser?.uid ?? '') {
  return accountRequest<RemoteState>('GET',uid);
}
export function syncCloudState(state: NiloAppState, uid: string, version: number) {
  return accountRequest<{version:number}>('PUT',uid,{state,version});
}
export function deleteCloudState(uid = auth?.currentUser?.uid ?? '') {
  return accountRequest('DELETE',uid);
}

export async function fetchCommunityPosts(): Promise<CloudResponse<CommunityPost[]>> {
  if (!CLOUD_ENABLED) {
    return { ok: false, reason: 'disabled', message: 'Disponível em breve', data: [] };
  }
  if (!isOnline()) {
    return { ok: false, reason: 'offline', message: 'Sem conexão', data: [] };
  }
  return { ok: false, reason: 'disabled', message: 'Disponível em breve', data: [] };
}

export async function publishCommunityPost(): Promise<CloudResponse<CommunityPost | null>> {
  if (!CLOUD_ENABLED) {
    return { ok: false, reason: 'disabled', message: 'Disponível em breve', data: null };
  }
  if (!isOnline()) {
    return { ok: false, reason: 'offline', message: 'Sem conexão', data: null };
  }
  return { ok: false, reason: 'disabled', message: 'Disponível em breve', data: null };
}

export async function toggleCommunityLike(): Promise<CloudResponse> {
  if (!CLOUD_ENABLED) {
    return { ok: false, reason: 'disabled', message: 'Disponível em breve' };
  }
  if (!isOnline()) {
    return { ok: false, reason: 'offline', message: 'Sem conexão' };
  }
  return { ok: false, reason: 'disabled', message: 'Disponível em breve' };
}

export function getPremiumStatus(): CloudResponse<{ isPremium: boolean }> {
  if (!CLOUD_ENABLED) {
    return {
      ok: false,
      reason: 'disabled',
      message: 'Disponível em breve',
      data: { isPremium: false },
    };
  }
  return {
    ok: false,
    reason: 'disabled',
    message: 'Disponível em breve',
    data: { isPremium: false },
  };
}
