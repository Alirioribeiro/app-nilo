import type { B3CatalogEntry } from '../data/b3Catalog';
import { apiUrl } from '../lib/api';
import { auth, getCurrentIdToken } from '../lib/firebase';
import { CommunityPost, NiloAppState } from '../types/nilo';
import { dailyVariation } from '../utils/marketQuote';
import { CachedQuoteEntry, loadQuotesCache, saveQuotesCache } from './storage';

/**
 * Habilita sincronização em nuvem e consultas B3 quando Firebase está configurado
 * ou quando explicitamente ativado via VITE_CLOUD_ENABLED=true.
 */
export const CLOUD_ENABLED: boolean =
  import.meta.env.VITE_CLOUD_ENABLED !== 'false' &&
  (import.meta.env.VITE_CLOUD_ENABLED === 'true' || Boolean(auth));

export const MARKET_QUOTES_ENABLED: boolean =
  import.meta.env.VITE_CLOUD_ENABLED !== 'false';

export type CloudStatusReason =
  | 'disabled'
  | 'offline'
  | 'unauthenticated'
  | 'conflict'
  | 'error'
  | 'ok';

export interface CloudResponse<T = undefined> {
  ok: boolean;
  reason: CloudStatusReason;
  message: string;
  data?: T;
  statusCode?: number;
}

export interface CloudStatePayload {
  state: Partial<NiloAppState> | null;
  version: number;
  updatedAt: string | null;
}

export interface SyncPutResult {
  version: number;
  updatedAt: string | null;
  conflict?: boolean;
  serverVersion?: number;
  serverState?: Partial<NiloAppState> | null;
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
  if (!CLOUD_ENABLED) return 'Modo local';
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
      const timestamps = result.timestamp ?? [];
      const closes = result.indicators?.quote?.[0]?.close ?? [];
      const rawPct = dailyVariation(price, meta, timestamps, closes);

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
        source: 'Cotação com atraso (~15 min) · B3 via Yahoo Finance',
        stale: false,
        historyPoints: recentHistory,
      };
    } catch {
      // Tenta próximo host
    }
  }

  return null;
}

export async function searchB3Catalog(params: {
  query: string;
  assetClass?: string;
  sector?: string;
  page?: number;
  limit?: number;
}): Promise<{
  ok: boolean;
  items: B3CatalogEntry[];
  total: number;
  hasMore: boolean;
  source: string;
}> {
  if (!isOnline()) {
    return { ok: false, items: [], total: 0, hasMore: false, source: 'Sem conexão' };
  }

  try {
    const qs = new URLSearchParams();
    if (params.query.trim()) qs.set('q', params.query.trim());
    if (params.assetClass && params.assetClass !== 'Todos') qs.set('class', params.assetClass);
    if (params.sector && params.sector !== 'Todos') qs.set('sector', params.sector);
    qs.set('page', String(params.page ?? 1));
    qs.set('limit', String(params.limit ?? 18));

    const res = await fetch(apiUrl(`/api/market/search?${qs.toString()}`), {
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) {
      return { ok: false, items: [], total: 0, hasMore: false, source: 'Catálogo indisponível' };
    }
    const json = (await res.json()) as {
      items?: B3CatalogEntry[];
      total?: number;
      hasMore?: boolean;
      source?: string;
    };
    return {
      ok: true,
      items: Array.isArray(json.items) ? json.items : [],
      total: typeof json.total === 'number' ? json.total : 0,
      hasMore: Boolean(json.hasMore),
      source: json.source ?? 'Diretório B3',
    };
  } catch {
    return { ok: false, items: [], total: 0, hasMore: false, source: 'Catálogo indisponível' };
  }
}

export async function fetchQuotesWithCache(tickers: string[]): Promise<{
  ok: boolean;
  reason: CloudStatusReason;
  message: string;
  quotes: Record<string, CachedQuoteEntry>;
  fetchedAt: string | null;
}> {
  const cached = loadQuotesCache();

  if (import.meta.env.VITE_CLOUD_ENABLED === 'false') {
    return {
      ok: false,
      reason: 'disabled',
      message: 'Atualização online desativada',
      quotes: cached.quotes,
      fetchedAt: cached.fetchedAt,
    };
  }

  if (!isOnline()) {
    return {
      ok: false,
      reason: 'offline',
      message: 'Sem conexão — exibindo última cotação salva',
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

  try {
    const apiRes = await fetch(
      apiUrl(`/api/market/quotes?tickers=${encodeURIComponent(cleanList.join(','))}`),
      { signal: AbortSignal.timeout(6000) }
    );
    if (apiRes.ok) {
      const apiJson = (await apiRes.json()) as {
        quotes?: Record<string, LiveQuoteResult>;
      };
      if (apiJson.quotes && typeof apiJson.quotes === 'object') {
        for (const [t, q] of Object.entries(apiJson.quotes)) {
          if (q && typeof q.price === 'number' && q.price > 0) {
            freshQuotes[t] = q;
          }
        }
      }
    }
  } catch {
    // Fallback direto abaixo se o backend estiver inacessível
  }

  const missing = cleanList.filter((t) => !freshQuotes[t]);
  for (let i = 0; i < missing.length; i += 3) {
    const batch = missing.slice(i, i + 3);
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
      message: 'Fonte de cotações indisponível — usando última cotação salva',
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

  if (import.meta.env.VITE_CLOUD_ENABLED === 'false') {
    return {
      ok: false,
      reason: 'disabled',
      message: 'Atualização online desativada',
      quote: cachedEntry ? { ...cachedEntry, ticker: clean, name: clean, stale: true } : null,
    };
  }

  if (!isOnline()) {
    return {
      ok: false,
      reason: 'offline',
      message: 'Sem conexão — usando última cotação salva',
      quote: cachedEntry ? { ...cachedEntry, ticker: clean, name: clean, stale: true } : null,
    };
  }

  let live: LiveQuoteResult | null = null;
  try {
    const apiRes = await fetch(
      apiUrl(`/api/market/quotes?tickers=${encodeURIComponent(clean)}`),
      { signal: AbortSignal.timeout(5500) }
    );
    if (apiRes.ok) {
      const apiJson = (await apiRes.json()) as {
        quotes?: Record<string, LiveQuoteResult>;
      };
      const candidate = apiJson.quotes?.[clean];
      if (candidate && typeof candidate.price === 'number' && candidate.price > 0) {
        live = candidate;
      }
    }
  } catch {
    // Fallback direto abaixo
  }

  if (!live) {
    live = await fetchDirectYahooQuote(clean);
  }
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
    message: 'Cotação indisponível no momento — usando última cotação salva',
    quote: cachedEntry ? { ...cachedEntry, ticker: clean, name: clean, stale: true } : null,
  };
}

export async function fetchCloudState(expectedUid = auth?.currentUser?.uid ?? ''): Promise<CloudResponse<CloudStatePayload>> {
  if (!CLOUD_ENABLED) {
    return { ok: false, reason: 'disabled', message: 'Nuvem desativada neste ambiente' };
  }
  if (!isOnline()) {
    return { ok: false, reason: 'offline', message: 'Sem conexão' };
  }
  const user = auth?.currentUser;
  if (!user || user.uid !== expectedUid) {
    return { ok: false, reason: 'unauthenticated', message: 'Sessão alterada. Dados locais preservados.' };
  }
  const token = await user.getIdToken().catch(() => null);
  if (auth?.currentUser !== user) {
    return { ok: false, reason: 'unauthenticated', message: 'Sessão alterada. Dados locais preservados.' };
  }
  if (!token) {
    return { ok: false, reason: 'unauthenticated', message: 'Faça login para sincronizar.' };
  }

  try {
    const res = await fetch(apiUrl('/api/me/state'), {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return {
        ok: false,
        reason: 'error',
        statusCode: res.status,
        message: res.status === 503 ? 'Nuvem indisponível' : `Erro HTTP ${res.status}`,
      };
    }
    const data = (await res.json()) as CloudStatePayload;
    if (auth?.currentUser !== user) return { ok: false, reason: 'unauthenticated', message: 'Sessão alterada.' };
    return {
      ok: true,
      reason: 'ok',
      message: 'Sincronizado.',
      data,
    };
  } catch {
    return { ok: false, reason: 'error', message: 'Falha ao consultar nuvem.' };
  }
}

export async function syncCloudState(
  state: NiloAppState,
  version: number,
  expectedUid = auth?.currentUser?.uid ?? ''
): Promise<CloudResponse<SyncPutResult>> {
  if (!CLOUD_ENABLED) {
    return { ok: false, reason: 'disabled', message: 'Nuvem desativada neste ambiente' };
  }
  if (!isOnline()) {
    return { ok: false, reason: 'offline', message: 'Sem conexão' };
  }
  const user = auth?.currentUser;
  if (!user || user.uid !== expectedUid) {
    return { ok: false, reason: 'unauthenticated', message: 'Sessão alterada. Dados locais preservados.' };
  }
  const token = await user.getIdToken().catch(() => null);
  if (auth?.currentUser !== user) {
    return { ok: false, reason: 'unauthenticated', message: 'Sessão alterada. Dados locais preservados.' };
  }
  if (!token) {
    return { ok: false, reason: 'unauthenticated', message: 'Faça login para sincronizar.' };
  }

  try {
    const res = await fetch(apiUrl('/api/me/state'), {
      method: 'PUT',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ state, version }),
      signal: AbortSignal.timeout(10000),
    });

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      version?: number;
      updatedAt?: string | null;
      serverVersion?: number;
      serverState?: Partial<NiloAppState> | null;
      error?: string;
    };

    if (auth?.currentUser !== user) return { ok: false, reason: 'unauthenticated', message: 'Sessão alterada.' };

    if (res.status === 409) {
      return {
        ok: false,
        reason: 'conflict',
        statusCode: 409,
        message: data.error || 'Conflito de versão detectado.',
        data: {
          version: data.serverVersion ?? version,
          updatedAt: data.updatedAt ?? null,
          conflict: true,
          serverVersion: data.serverVersion,
          serverState: data.serverState ?? null,
        },
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        reason: 'error',
        statusCode: res.status,
        message: data.error || `Erro HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      reason: 'ok',
      message: 'Sincronizado.',
      data: {
        version: typeof data.version === 'number' ? data.version : version + 1,
        updatedAt: data.updatedAt ?? null,
      },
    };
  } catch {
    return { ok: false, reason: 'error', message: 'Sincronização pendente. Nova tentativa automática.' };
  }
}

export async function deleteCloudState(expectedUid = auth?.currentUser?.uid ?? ''): Promise<CloudResponse> {
  if (!CLOUD_ENABLED) {
    return { ok: false, reason: 'disabled', message: 'Nuvem desativada neste ambiente' };
  }
  if (!isOnline()) {
    return { ok: false, reason: 'offline', message: 'Sem conexão' };
  }
  const user = auth?.currentUser;
  if (!user || user.uid !== expectedUid) {
    return { ok: false, reason: 'unauthenticated', message: 'Sessão alterada. Dados locais preservados.' };
  }
  const token = await user.getIdToken().catch(() => null);
  if (auth?.currentUser !== user) {
    return { ok: false, reason: 'unauthenticated', message: 'Sessão alterada. Dados locais preservados.' };
  }
  if (!token) {
    return { ok: false, reason: 'unauthenticated', message: 'Sessão ausente para exclusão.' };
  }

  try {
    const res = await fetch(apiUrl('/api/me/state'), {
      method: 'DELETE',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return {
        ok: false,
        reason: 'error',
        statusCode: res.status,
        message: 'Exclusão não confirmada. Dados e sessão preservados.',
      };
    }
    const json = (await res.json()) as { ok?: boolean };
    if (!json.ok) {
      return {
        ok: false,
        reason: 'error',
        message: 'Exclusão não confirmada. Dados e sessão preservados.',
      };
    }
    return { ok: true, reason: 'ok', message: 'Conta e dados excluídos da nuvem.' };
  } catch {
    return {
      ok: false,
      reason: 'error',
      message: 'Exclusão não confirmada. Dados e sessão preservados.',
    };
  }
}

export async function fetchCommunityPosts(): Promise<CloudResponse<CommunityPost[]>> {
  if (!CLOUD_ENABLED) {
    return { ok: false, reason: 'disabled', message: 'Modo local', data: [] };
  }
  if (!isOnline()) {
    return { ok: false, reason: 'offline', message: 'Sem conexão', data: [] };
  }
  try {
    const token = await getCurrentIdToken();
    const res = await fetch(apiUrl('/api/community/posts'), {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return { ok: false, reason: 'error', message: 'Falha ao carregar feed', data: [] };
    const json = (await res.json()) as { posts?: CommunityPost[] };
    return { ok: true, reason: 'ok', message: 'OK', data: json.posts ?? [] };
  } catch {
    return { ok: false, reason: 'error', message: 'Falha ao carregar feed', data: [] };
  }
}

export async function publishCommunityPost(payload?: {
  content: string;
  group: string;
  nickname?: string;
  sharedAllocation?: { label: string; pct: number }[] | null;
}): Promise<CloudResponse<CommunityPost | null>> {
  if (!CLOUD_ENABLED || !payload) {
    return { ok: false, reason: 'disabled', message: 'Publicação indisponível', data: null };
  }
  if (!isOnline()) {
    return { ok: false, reason: 'offline', message: 'Sem conexão', data: null };
  }
  const token = await getCurrentIdToken();
  if (!token) {
    return { ok: false, reason: 'unauthenticated', message: 'Entre para publicar.', data: null };
  }
  try {
    const res = await fetch(apiUrl('/api/community/posts'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(6000),
    });
    const json = (await res.json().catch(() => ({}))) as { post?: CommunityPost; error?: string };
    if (!res.ok || !json.post) {
      return { ok: false, reason: 'error', message: json.error || 'Erro ao publicar.', data: null };
    }
    return { ok: true, reason: 'ok', message: 'Publicado', data: json.post };
  } catch {
    return { ok: false, reason: 'error', message: 'Erro ao publicar.', data: null };
  }
}

export async function toggleCommunityLike(
  postId?: string,
  desiredLiked?: boolean
): Promise<CloudResponse<{ likes: number; likedByMe: boolean }>> {
  if (!CLOUD_ENABLED || !postId) {
    return { ok: false, reason: 'disabled', message: 'Indisponível' };
  }
  if (!isOnline()) {
    return { ok: false, reason: 'offline', message: 'Sem conexão' };
  }
  const token = await getCurrentIdToken();
  if (!token) {
    return { ok: false, reason: 'unauthenticated', message: 'Entre para curtir.' };
  }
  try {
    const res = await fetch(apiUrl(`/api/community/posts/${encodeURIComponent(postId)}/like`), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(typeof desiredLiked === 'boolean' ? { liked: desiredLiked } : {}),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return { ok: false, reason: 'error', message: 'Erro ao curtir.' };
    const json = (await res.json()) as { likes: number; likedByMe: boolean };
    return { ok: true, reason: 'ok', message: 'OK', data: json };
  } catch {
    return { ok: false, reason: 'error', message: 'Erro ao curtir.' };
  }
}

export function getPremiumStatus(): CloudResponse<{ isPremium: boolean }> {
  return {
    ok: true,
    reason: 'ok',
    message: 'Gratuito',
    data: { isPremium: false },
  };
}
