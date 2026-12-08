import { fetchMarketBenchmarks } from './src/services/marketBenchmarks';
import 'dotenv/config';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import http from 'node:http';
import path from 'node:path';
import { z } from 'zod';
import { isSqlConfigured } from './src/db/index.ts';
import {
  createCommunityPost,
  deleteUserAccountData,
  getOrCreateUser,
  getUserStateByUid,
  listCommunityPosts,
  setPostLike,
  upsertUserStateByUid,
} from './src/db/users.ts';
import { type AuthenticatedRequest, optionalAuth, requireAuth } from './src/middleware/auth.ts';
import { dailyVariation } from './src/utils/marketQuote.ts';
import {
  B3_CATALOG,
  inferAssetMetadataFromTicker,
  normalizeB3Ticker,
  type B3CatalogEntry,
} from './src/data/b3Catalog.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_GROUPS = new Set([
  'Dividendos',
  'Fundos imobiliários',
  'Investimento em valor',
  'Renda fixa',
  'Iniciantes',
  'Independência financeira',
  'Investimentos internacionais',
]);

const RESERVED_NAME_PATTERN = /\b(nilo|oficial|admin|administrador|moderador|suporte|sistema|equipe)\b/i;

const FORBIDDEN_POST_PATTERNS = [
  /garantid[oa]/i,
  /compre meu curso/i,
  /lucro certo/i,
  /\bpix\b/i,
  /whatsapp/i,
  /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/,
];

const SharedAllocationItemSchema = z.object({
  label: z.string().trim().min(1).max(60),
  pct: z.number().finite().min(0).max(100),
});

const CreatePostSchema = z.object({
  content: z.string().trim().min(1).max(1000),
  group: z.string().trim().refine((g) => ALLOWED_GROUPS.has(g), {
    message: 'Grupo inválido.',
  }),
  nickname: z.string().trim().min(2).max(40).optional(),
  sharedAllocation: z.array(SharedAllocationItemSchema).max(10).nullable().optional(),
});

const NiloStatePayloadSchema = z
  .object({
    version: z.number().int().positive().optional(),
    theme: z.enum(['light', 'dark']).optional(),
    hideValues: z.boolean().optional(),
    profile: z
      .object({
        name: z.string().max(120),
        email: z.string().max(180).optional(),
      })
      .passthrough(),
    assets: z.array(z.object({ ticker: z.string().min(1) }).passthrough()).max(500),
    portfolioTransactions: z
      .array(
        z
          .object({
            id: z.string().min(1),
            ticker: z.string().min(1),
            type: z.enum(['compra', 'venda']),
            quantity: z.number().finite().nonnegative(),
            unitPrice: z.number().finite().nonnegative(),
            date: z.string().min(1),
          })
          .passthrough()
      )
      .max(5000),
    transactions: z
      .array(
        z
          .object({
            id: z.string().min(1),
            type: z.enum(['receita', 'despesa', 'aporte', 'reserva']),
            amount: z.number().finite().nonnegative(),
            date: z.string().min(1),
          })
          .passthrough()
      )
      .max(10000),
    dividends: z.array(z.record(z.string(), z.unknown())).max(5000).optional(),
    goals: z.array(z.record(z.string(), z.unknown())).max(200).optional(),
  })
  .passthrough();

interface LiveQuoteResult {
  ticker: string;
  name: string;
  price: number;
  dayChangePct: number;
  updatedAt: string;
  source: string;
  stale?: boolean;
  historyPoints: { label: string; value: number }[];
}

const QUOTE_CACHE = new Map<string, { data: LiveQuoteResult; expiresAt: number }>();
const QUOTE_TTL_MS = 60_000;
const SEARCH_CACHE = new Map<string, { items: B3CatalogEntry[]; expiresAt: number }>();
const SEARCH_TTL_MS = 5 * 60_000;
const TICKER_REGEX = /^[A-Z]{4}\d{1,2}[A-Z]?$/;

function getAllowedCorsOrigins(): Set<string> {
  const origins = new Set<string>([
    'https://localhost',
    'http://localhost',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'capacitor://localhost',
  ]);
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) {
    try {
      origins.add(new URL(appUrl).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }
  const extra = process.env.ALLOWED_ORIGINS?.trim();
  if (extra) {
    for (const entry of extra.split(',')) {
      const clean = entry.trim();
      if (clean) origins.add(clean);
    }
  }
  return origins;
}

async function searchDynamicB3Catalog(rawQuery: string): Promise<B3CatalogEntry[]> {
  const cleanQuery = rawQuery.trim();
  const normalizedTicker = normalizeB3Ticker(cleanQuery);
  const queryLower = cleanQuery.toLowerCase();

  const localMatches = B3_CATALOG.filter((item) => {
    if (!queryLower) return true;
    return (
      item.ticker.toLowerCase().includes(queryLower) ||
      item.ticker.includes(normalizedTicker) ||
      item.name.toLowerCase().includes(queryLower) ||
      item.sector.toLowerCase().includes(queryLower) ||
      item.assetClass.toLowerCase().includes(queryLower) ||
      item.typeLabel.toLowerCase().includes(queryLower)
    );
  });

  if (cleanQuery.length < 2) {
    return localMatches;
  }

  const cacheKey = normalizedTicker || queryLower;
  const cached = SEARCH_CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.items;
  }

  const merged = new Map<string, B3CatalogEntry>();
  for (const item of localMatches) {
    merged.set(item.ticker, item);
  }

  try {
    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(
      cleanQuery
    )}&quotesCount=16&newsCount=0&lang=pt-BR&region=BR`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(3500),
    });
    if (response.ok) {
      const json = (await response.json()) as {
        quotes?: Array<{
          symbol?: string;
          shortname?: string;
          longname?: string;
          exchange?: string;
        }>;
      };
      for (const q of json.quotes ?? []) {
        const sym = (q.symbol ?? '').trim().toUpperCase();
        if (!sym.endsWith('.SA') && q.exchange !== 'SAO') continue;
        const ticker = normalizeB3Ticker(sym);
        if (!TICKER_REGEX.test(ticker) || merged.has(ticker)) continue;
        const meta = inferAssetMetadataFromTicker(ticker, q.shortname || q.longname || ticker);
        merged.set(ticker, {
          ticker: meta.ticker,
          name: meta.name,
          assetClass: meta.assetClass,
          sector: meta.sector,
          typeLabel: meta.typeLabel,
          isBankOrInsurer: meta.isBankOrInsurer,
        });
      }
    }
  } catch {
    // Provider fallback: return local B3 directory matches cleanly
  }

  if (TICKER_REGEX.test(normalizedTicker) && !merged.has(normalizedTicker)) {
    const inferred = inferAssetMetadataFromTicker(normalizedTicker);
    merged.set(inferred.ticker, {
      ticker: inferred.ticker,
      name: inferred.name,
      assetClass: inferred.assetClass,
      sector: inferred.sector,
      typeLabel: inferred.typeLabel,
      isBankOrInsurer: inferred.isBankOrInsurer,
    });
  }

  const items = Array.from(merged.values());
  SEARCH_CACHE.set(cacheKey, { items, expiresAt: Date.now() + SEARCH_TTL_MS });
  return items;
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

async function fetchB3Quote(ticker: string, hostIndex = 0): Promise<LiveQuoteResult | null> {
  const clean = ticker.trim().toUpperCase();
  if (!TICKER_REGEX.test(clean)) return null;

  const cached = QUOTE_CACHE.get(clean);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const hosts =
    hostIndex % 2 === 0
      ? ['query1.finance.yahoo.com', 'query2.finance.yahoo.com']
      : ['query2.finance.yahoo.com', 'query1.finance.yahoo.com'];

  for (const host of hosts) {
    try {
      const url = `https://${host}/v8/finance/chart/${encodeURIComponent(clean)}.SA?interval=1d&range=1mo`;
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          Accept: 'application/json',
        },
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

      const quoteData: LiveQuoteResult = {
        ticker: clean,
        name: (meta.shortName || meta.longName || clean).trim(),
        price,
        dayChangePct: Number(rawPct.toFixed(2)),
        updatedAt: formatSaoPauloTimestamp(meta.regularMarketTime),
        source: 'Cotação com atraso (~15 min) · B3 via Yahoo Finance',
        stale: false,
        historyPoints: recentHistory,
      };

      QUOTE_CACHE.set(clean, { data: quoteData, expiresAt: Date.now() + QUOTE_TTL_MS });
      return quoteData;
    } catch {
      // Try next host
    }
  }

  // Fallback to stale cached quote when external provider fails
  if (cached) {
    return {
      ...cached.data,
      stale: true,
      source: 'Cotação com atraso (~15 min) · Cache desatualizado',
    };
  }

  return null;
}

function resolveAuthorDisplayName(tokenName: string, nickname?: string): string {
  if (nickname) {
    const cleanNick = nickname.trim().slice(0, 40);
    if (cleanNick.length >= 2 && !RESERVED_NAME_PATTERN.test(cleanNick)) {
      return cleanNick;
    }
  }
  const cleanTokenName = tokenName.trim().slice(0, 60);
  if (cleanTokenName && !RESERVED_NAME_PATTERN.test(cleanTokenName)) {
    return cleanTokenName;
  }
  return 'Investidor Nilo';
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      frameguard: false,
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          scriptSrc: [
            "'self'",
            ...(IS_PROD ? [] : ["'unsafe-inline'", "'unsafe-eval'"]),
            'https://apis.google.com',
            'https://www.gstatic.com',
          ],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https://*.googleusercontent.com'],
          connectSrc: [
            "'self'",
            'https://identitytoolkit.googleapis.com',
            'https://securetoken.googleapis.com',
            'https://www.googleapis.com',
            'https://firebaseinstallations.googleapis.com',
            'https://firestore.googleapis.com',
            'https://*.googleapis.com',
            ...(!IS_PROD
              ? [
                  'http://127.0.0.1:9099',
                  'http://localhost:9099',
                  ...(process.env.VITE_FIREBASE_AUTH_EMULATOR_URL
                    ? [process.env.VITE_FIREBASE_AUTH_EMULATOR_URL]
                    : []),
                ]
              : []),
          ],
          frameSrc: [
            "'self'",
            'https://*.firebaseapp.com',
            'https://accounts.google.com',
          ],
          objectSrc: ["'none'"],
        },
      },
    })
  );

  app.use(express.json({ limit: '1mb' }));

  const allowedCorsOrigins = getAllowedCorsOrigins();
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedCorsOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  const readLimiter = rateLimit({
    windowMs: 60_000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Muitas requisições. Aguarde um instante.' },
  });

  const writeLimiter = rateLimit({
    windowMs: 60_000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Limite de alterações atingido. Tente novamente em instantes.' },
  });

  const likeLimiter = rateLimit({
    windowMs: 60_000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Muitas curtidas em sequência. Aguarde um momento.' },
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'nilo', dbConfigured: isSqlConfigured });
  });

  app.get('/api/market/search', readLimiter, async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const assetClass = typeof req.query.class === 'string' ? req.query.class.trim() : '';
    const sector = typeof req.query.sector === 'string' ? req.query.sector.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 18));

    const allItems = await searchDynamicB3Catalog(q);
    const filtered = allItems.filter((item) => {
      if (assetClass && assetClass !== 'Todos' && item.assetClass !== assetClass) return false;
      if (sector && sector !== 'Todos' && item.sector !== sector) return false;
      return true;
    });

    const start = (page - 1) * limit;
    const items = filtered.slice(start, start + limit);
    res.json({
      items,
      total: filtered.length,
      page,
      limit,
      hasMore: start + limit < filtered.length,
      source: 'Diretório B3 + Yahoo Finance (sem recomendações)',
    });
  });

  app.get('/api/market/benchmarks', readLimiter, async (req, res) => {
    const { from, through } = req.query;
    if (typeof from !== 'string' || typeof through !== 'string') {
      res.status(400).json({ error: 'Informe o período da comparação.' });
      return;
    }
    try {
      const result = await fetchMarketBenchmarks(from, through);
      if (!result) {
        res.status(400).json({ error: 'Período indisponível. Use um intervalo de até um ano.' });
        return;
      }
      res.json(result);
    } catch {
      res.status(502).json({ error: 'Comparações indisponíveis.' });
    }
  });

  app.get('/api/market/quotes', readLimiter, async (req, res) => {
    const rawTickers = typeof req.query.tickers === 'string' ? req.query.tickers : '';
    const requested = Array.from(
      new Set(
        rawTickers
          .split(',')
          .map((t) => t.trim().toUpperCase())
          .filter((t) => TICKER_REGEX.test(t))
      )
    ).slice(0, 25);

    if (requested.length === 0) {
      res.status(400).json({ error: 'Informe ao menos um ticker B3 válido (ex: ITSA4,BBAS3).' });
      return;
    }

    const quotes: Record<string, LiveQuoteResult> = {};
    const unavailableTickers: string[] = [];

    for (let i = 0; i < requested.length; i += 3) {
      const batch = requested.slice(i, i + 3);
      const settled = await Promise.allSettled(
        batch.map((t, idx) => fetchB3Quote(t, i + idx))
      );
      settled.forEach((item, idx) => {
        const ticker = batch[idx];
        if (item.status === 'fulfilled' && item.value) {
          quotes[item.value.ticker] = item.value;
        } else {
          unavailableTickers.push(ticker);
        }
      });
      if (i + 3 < requested.length) {
        await new Promise((r) => setTimeout(r, 60));
      }
    }

    const hasStale = Object.values(quotes).some((q) => q.stale);
    res.json({
      quotes,
      fetchedAt: formatSaoPauloTimestamp(),
      count: Object.keys(quotes).length,
      unavailableTickers,
      providerUnavailable: unavailableTickers.length === requested.length || hasStale,
    });
  });

  app.use('/api/me/state', (_req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    next();
  });

  app.get('/api/me/state', readLimiter, requireAuth, async (req: AuthenticatedRequest, res) => {
    if (!isSqlConfigured) {
      res.status(503).json({ error: 'Nuvem indisponível' });
      return;
    }
    try {
      const user = req.user!;
      await getOrCreateUser(user.uid, user.email, user.name);
      const saved = await getUserStateByUid(user.uid);
      res.json({
        state: saved ? saved.stateJson : null,
        version: saved ? saved.version : 0,
        updatedAt: saved ? saved.updatedAt : null,
      });
    } catch {
      res.status(503).json({ error: 'Nuvem indisponível' });
    }
  });

  app.put('/api/me/state', writeLimiter, requireAuth, async (req: AuthenticatedRequest, res) => {
    if (!isSqlConfigured) {
      res.status(503).json({ error: 'Nuvem indisponível' });
      return;
    }
    try {
      const user = req.user!;
      const body = req.body as { state?: unknown; version?: unknown; stateVersion?: unknown };
      const parsedState = NiloStatePayloadSchema.safeParse(body?.state);
      if (!parsedState.success) {
        res.status(400).json({ error: 'Estrutura de estado inválida.' });
        return;
      }

      const serializedLength = Buffer.byteLength(JSON.stringify(parsedState.data), 'utf8');
      if (serializedLength > 950_000) {
        res.status(413).json({ error: 'Tamanho do estado excede o limite permitido.' });
        return;
      }

      const clientVersion = body.version ?? body.stateVersion;
      if (typeof clientVersion !== 'number' || !Number.isSafeInteger(clientVersion) || clientVersion < 0) {
        res.status(400).json({ error: 'Informe uma versão válida do estado para sincronizar.' });
        return;
      }

      const saved = await upsertUserStateByUid(
        user.uid,
        user.email,
        user.name,
        parsedState.data,
        clientVersion
      );
      if (!saved) {
        const currentSaved = await getUserStateByUid(req.user!.uid);
        res.status(409).json({
          error: 'Conflito de versão de estado: a nuvem possui alterações mais recentes.',
          serverVersion: currentSaved ? currentSaved.version : 0,
          serverState: currentSaved ? currentSaved.stateJson : null,
          updatedAt: currentSaved ? currentSaved.updatedAt : null,
        });
        return;
      }
      res.json({
        ok: true,
        version: saved.version,
        stateVersion: saved.version,
        updatedAt: saved.updatedAt,
      });
    } catch (err: unknown) {
      const statusCode = (err as { statusCode?: number }).statusCode;
      if (statusCode === 409) {
        const currentSaved = await getUserStateByUid(req.user!.uid);
        res.status(409).json({
          error: 'Conflito de versão de estado: a nuvem possui alterações mais recentes.',
          serverVersion: currentSaved ? currentSaved.version : 0,
          serverState: currentSaved ? currentSaved.stateJson : null,
          updatedAt: currentSaved ? currentSaved.updatedAt : null,
        });
        return;
      }
      res.status(503).json({ error: 'Nuvem indisponível' });
    }
  });

  app.delete('/api/me/state', writeLimiter, requireAuth, async (req: AuthenticatedRequest, res) => {
    if (!isSqlConfigured) {
      res.status(503).json({ error: 'Nuvem indisponível' });
      return;
    }
    try {
      const user = req.user!;
      await deleteUserAccountData(user.uid);
      res.json({ ok: true });
    } catch {
      res.status(503).json({ error: 'Nuvem indisponível' });
    }
  });

  app.get('/api/community/posts', readLimiter, optionalAuth, async (req: AuthenticatedRequest, res) => {
    if (!isSqlConfigured) {
      res.status(503).json({ error: 'Nuvem indisponível' });
      return;
    }
    try {
      const rows = await listCommunityPosts(req.user?.uid);
      res.json({
        posts: rows.map((r) => ({
          id: `db_${r.id}`,
          dbId: r.id,
          authorName: r.authorName,
          authorHandle: 'Investidor autenticado',
          isOfficial: false,
          group: r.groupName,
          createdAt: new Date(r.createdAt).toLocaleDateString('pt-BR'),
          content: r.content,
          likes: r.likes,
          likedByMe: r.userLiked,
          sharedAllocation: Array.isArray(r.sharedAllocationJson)
            ? r.sharedAllocationJson
            : undefined,
          comments: [],
        })),
      });
    } catch {
      res.status(503).json({ error: 'Nuvem indisponível' });
    }
  });

  app.post('/api/community/posts', writeLimiter, requireAuth, async (req: AuthenticatedRequest, res) => {
    if (!isSqlConfigured) {
      res.status(503).json({ error: 'Nuvem indisponível' });
      return;
    }
    try {
      const user = req.user!;
      const parsed = CreatePostSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Dados inválidos para publicação.',
        });
        return;
      }

      const { content, group, nickname, sharedAllocation } = parsed.data;

      if (nickname && RESERVED_NAME_PATTERN.test(nickname)) {
        res.status(400).json({ error: 'Apelido contém termo reservado.' });
        return;
      }

      if (FORBIDDEN_POST_PATTERNS.some((rx) => rx.test(content))) {
        res.status(400).json({
          error:
            'Publicação bloqueada pelas diretrizes de segurança do Nilo (sem promessas de retorno garantido, vendas ou dados sensíveis).',
        });
        return;
      }

      const authorName = resolveAuthorDisplayName(user.name, nickname);

      const created = await createCommunityPost({
        uid: user.uid,
        email: user.email,
        displayName: user.name,
        authorName,
        groupName: group,
        content,
        sharedAllocation: sharedAllocation ?? null,
      });

      res.status(201).json({
        post: {
          id: `db_${created.id}`,
          dbId: created.id,
          authorName: created.authorName,
          authorHandle: 'Investidor autenticado',
          isOfficial: false,
          group: created.groupName,
          createdAt: 'Agora',
          content: created.content,
          likes: created.likes,
          likedByMe: false,
          sharedAllocation: Array.isArray(created.sharedAllocationJson)
            ? created.sharedAllocationJson
            : undefined,
          comments: [],
        },
      });
    } catch {
      res.status(503).json({ error: 'Nuvem indisponível' });
    }
  });

  app.post('/api/community/posts/:id/like', likeLimiter, requireAuth, async (req: AuthenticatedRequest, res) => {
    if (!isSqlConfigured) {
      res.status(503).json({ error: 'Nuvem indisponível' });
      return;
    }
    try {
      const user = req.user!;
      const rawId = String(req.params.id ?? '').replace(/^db_/, '');
      const postId = Number(rawId);
      if (!Number.isInteger(postId) || postId <= 0) {
        res.status(400).json({ error: 'Identificador inválido.' });
        return;
      }
      const desiredLiked = typeof req.body?.liked === 'boolean' ? req.body.liked : undefined;
      const result = await setPostLike(user.uid, user.email, user.name, postId, desiredLiked);
      if (!result) {
        res.status(404).json({ error: 'Publicação não encontrada.' });
        return;
      }
      res.json({ likes: result.likes, likedByMe: result.userLiked });
    } catch {
      res.status(503).json({ error: 'Nuvem indisponível' });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint não encontrado.' });
  });

  app.get('/.well-known/assetlinks.json', (_req, res) => {
    const raw = process.env.ASSETLINKS_SHA256 || '';
    const sha256_cert_fingerprints = raw
      ? raw.split(',').map((s) => s.trim()).filter(Boolean)
      : [];
    res.json([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: 'br.com.nilo.app',
          sha256_cert_fingerprints,
        },
      },
    ]);
  });

  if (!IS_PROD) {
    if (process.env.K_SERVICE && !process.env.DISABLE_HMR) {
      process.env.DISABLE_HMR = 'true';
    }
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: disableHmr ? false : { server: httpServer },
        watch: disableHmr ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Nilo server listening on http://0.0.0.0:${PORT}`);
    if (!isSqlConfigured) {
      console.log(
        '[Nilo] DATABASE_URL / SQL_HOST não configurado — operando em modo local (rotas /api/me/state e /api/community/* responderão 503 Nuvem indisponível).'
      );
    }
  });
}

process.on('unhandledRejection', (reason) => {
  console.error('[Nilo Server] unhandledRejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[Nilo Server] uncaughtException:', err);
});

startServer().catch((err) => {
  console.error('[Nilo Server] Erro ao iniciar servidor:', err);
});
