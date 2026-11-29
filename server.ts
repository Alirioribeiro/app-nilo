import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createCommunityPost,
  deleteUserAccountData,
  getUserStateByUid,
  setPostLike,
  listCommunityPosts,
  upsertUserStateByUid,
} from './src/db/users.ts';
import { type AuthenticatedRequest, requireAuth } from './src/middleware/auth.ts';

import { validateState } from './src/utils/stateValidation.ts';
import { dailyVariation } from './src/utils/marketQuote.ts';
import { getAdminAuth } from './src/lib/firebase-admin.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const FORBIDDEN_POST_PATTERNS = [
  /garantid[oa]/i,
  /compre meu curso/i,
  /lucro certo/i,
  /pix/i,
  /whatsapp/i,
  /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/,
];

interface LiveQuoteResult {
  ticker: string;
  name: string;
  price: number;
  dayChangePct: number;
  updatedAt: string;
  source: string;
  historyPoints: { label: string; value: number }[];
}

const QUOTE_CACHE = new Map<string, { data: LiveQuoteResult; expiresAt: number }>();
const QUOTE_TTL_MS = 60_000;
const TICKER_REGEX = /^[A-Z]{4}\d{1,2}[A-Z]?$/;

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
      const pairs: { label: string; value: number }[] = [];
      for (let i = 0; i < Math.min(timestamps.length, closes.length); i++) {
        const c = closes[i];
        if (typeof c === 'number' && c > 0) {
          const d = new Date(timestamps[i] * 1000);
          const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
          pairs.push({ label, value: Number(c.toFixed(2)) });
        }
      }
      const rawPct = dailyVariation(price, meta, timestamps, closes);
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
        source: 'B3 via Yahoo Finance (pode haver atraso)',
        historyPoints: recentHistory,
      };

      QUOTE_CACHE.set(clean, { data: quoteData, expiresAt: Date.now() + QUOTE_TTL_MS });
      return quoteData;
    } catch {
      // Try next host
    }
  }
  return null;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));
  app.use('/api/me', (_req,res,next)=>{res.set('Cache-Control','no-store');next();});

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'nilo' });
  });

  app.get('/api/market/quotes', async (req, res) => {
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
    for (let i = 0; i < requested.length; i += 3) {
      const batch = requested.slice(i, i + 3);
      const settled = await Promise.allSettled(
        batch.map((t, idx) => fetchB3Quote(t, i + idx))
      );
      for (const item of settled) {
        if (item.status === 'fulfilled' && item.value) {
          quotes[item.value.ticker] = item.value;
        }
      }
      if (i + 3 < requested.length) {
        await new Promise((r) => setTimeout(r, 60));
      }
    }

    res.json({
      quotes,
      fetchedAt: formatSaoPauloTimestamp(),
      count: Object.keys(quotes).length,
    });
  });

  app.get('/api/me/state', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!;
      res.set("Cache-Control","no-store");
      const saved = await getUserStateByUid(user.uid);
      res.json({
        state: saved ? saved.stateJson : null,
        updatedAt: saved ? saved.updatedAt : null,
        version: saved?.version ?? 0,
      });
    } catch {
      res.status(500).json({ error: 'Não foi possível carregar os dados salvos.' });
    }
  });

  app.put('/api/me/state', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!;
      const body = req.body as { state?: unknown; version?: number };
      const state = validateState(body?.state);
      if (!state || !Number.isSafeInteger(body?.version) || body.version! < 0) {
        res.status(400).json({ error: 'Estrutura de estado inválida.' });
        return;
      }
      const saved = await upsertUserStateByUid(user.uid, user.email, user.name, state, body.version!);
      if (!saved) { res.status(409).json({error: "Conflito de versão"}); return; }
      res.json({ ok: true, updatedAt: saved.updatedAt, version: saved.version });
    } catch {
      res.status(500).json({ error: 'Não foi possível sincronizar os dados.' });
    }
  });

  app.delete('/api/me/state', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!;
      await deleteUserAccountData(user.uid);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Não foi possível excluir os dados na nuvem.' });
    }
  });

  app.get('/api/community/posts', async (req, res) => {
    try {
      res.set('Cache-Control','no-store');
      let uid: string | undefined;
      if (req.headers.authorization?.startsWith('Bearer ')) {
        try { uid = (await getAdminAuth().verifyIdToken(req.headers.authorization.slice(7))).uid; } catch { res.status(401).json({error:'Sessão inválida'}); return; }
      }
      const rows = await listCommunityPosts(30, uid);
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
          likedByMe: r.likedByMe,
          sharedAllocation: Array.isArray(r.sharedAllocationJson)
            ? r.sharedAllocationJson
            : undefined,
          comments: [],
        })),
      });
    } catch {
      res.status(500).json({ error: 'Não foi possível carregar a comunidade.' });
    }
  });

  app.post('/api/community/posts', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!;
      const body = req.body as {
        content?: unknown;
        group?: unknown;
        authorName?: unknown;
        sharedAllocation?: unknown;
      };

      const content = typeof body.content === 'string' ? body.content.trim() : '';
      const groupName = typeof body.group === 'string' ? body.group.trim() : 'Iniciantes';
      const authorName =
        typeof body.authorName === 'string' && body.authorName.trim()
          ? body.authorName.trim().slice(0, 60)
          : user.name;

      if (!content || content.length > 1000) {
        res.status(400).json({ error: 'Conteúdo deve ter entre 1 e 1000 caracteres.' });
        return;
      }

      if (FORBIDDEN_POST_PATTERNS.some((rx) => rx.test(content))) {
        res.status(400).json({
          error:
            'Publicação bloqueada pelas diretrizes de segurança do Nilo (sem promessas de retorno garantido, vendas ou dados sensíveis).',
        });
        return;
      }

      const sharedAllocation = Array.isArray(body.sharedAllocation)
        ? body.sharedAllocation
            .filter(
              (item): item is { label: string; pct: number } =>
                Boolean(item) &&
                typeof item === 'object' &&
                typeof (item as { label?: unknown }).label === 'string' &&
                typeof (item as { pct?: unknown }).pct === 'number'
            )
            .slice(0, 10)
        : null;

      const created = await createCommunityPost({
        uid: user.uid,
        email: user.email,
        displayName: user.name,
        authorName,
        groupName: groupName.slice(0, 60),
        content,
        sharedAllocation,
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
          sharedAllocation: Array.isArray(created.sharedAllocationJson)
            ? created.sharedAllocationJson
            : undefined,
          comments: [],
        },
      });
    } catch {
      res.status(500).json({ error: 'Erro ao publicar na comunidade.' });
    }
  });

  app.post('/api/community/posts/:id/like', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const rawId = String(req.params.id ?? '').replace(/^db_/, '');
      const postId = Number(rawId);
      if (!Number.isInteger(postId) || postId <= 0) {
        res.status(400).json({ error: 'Identificador inválido.' });
        return;
      }
      if (typeof req.body?.liked !== "boolean") { res.status(400).json({error:"Informe liked booleano"}); return; }
      const user = req.user!;
      const updated = await setPostLike(user.uid, user.email, user.name, postId, req.body.liked);
      if (!updated) {
        res.status(404).json({ error: 'Publicação não encontrada.' });
        return;
      }
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Erro ao registrar curtida.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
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
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Nilo server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
