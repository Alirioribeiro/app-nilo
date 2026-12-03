import { DEFAULT_WIDGETS, INITIAL_STATE, createDemoState } from '../data/initialState';
import { DashboardWidgetConfig, NiloAppState } from '../types/nilo';

export interface AuthSession {
  uid: string;
  name: string;
  email: string;
  provider: 'email' | 'google' | 'demo';
  emailVerified?: boolean;
  createdAt: string;
}

export interface CachedQuoteEntry {
  price: number;
  dayChangePct: number;
  updatedAt: string;
  source: string;
  stale?: boolean;
  historyPoints?: { label: string; value: number }[];
}

export interface QuotesCachePayload {
  quotes: Record<string, CachedQuoteEntry>;
  fetchedAt: string | null;
}

export interface SyncMeta {
  version: number | null;
  pending: boolean;
  conflict: boolean;
  lastSyncedAt: string | null;
}

export const GUEST_UID = 'guest_offline';

const SESSION_KEY = 'nilo_auth_session_v1';
const USER_STATE_PREFIX = 'nilo_user_state_v1_';
const SYNC_META_PREFIX = 'nilo_sync_meta_v1_';
const LEGACY_STATE_KEY = 'nilo_app_state_v1';
const QUOTES_CACHE_KEY = 'nilo_quotes_cache_v1';

const IDB_NAME = 'nilo_offline_db';
const IDB_VERSION = 1;
const STORE_STATES = 'user_states';
const STORE_QUOTES = 'quotes_cache';
const STORE_SYNC = 'sync_meta';

let idbPromise: Promise<IDBDatabase | null> | null = null;

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (idbPromise) return idbPromise;

  idbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_STATES)) {
          db.createObjectStore(STORE_STATES);
        }
        if (!db.objectStoreNames.contains(STORE_QUOTES)) {
          db.createObjectStore(STORE_QUOTES);
        }
        if (!db.objectStoreNames.contains(STORE_SYNC)) {
          db.createObjectStore(STORE_SYNC);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return idbPromise;
}

async function idbPut(storeName: string, key: string, value: unknown): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openOfflineDb();
  if (!db) return null;
  return new Promise<T | null>((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function sameStateCanonical(a: unknown, b: unknown): boolean {
  const canon = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(canon);
    if (v && typeof v === 'object') {
      return Object.fromEntries(
        Object.entries(v as Record<string, unknown>)
          .sort(([k1], [k2]) => k1.localeCompare(k2))
          .map(([k, val]) => [k, canon(val)])
      );
    }
    return v;
  };
  return JSON.stringify(canon(a)) === JSON.stringify(canon(b));
}

export function loadAuthSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (!parsed || !parsed.uid || !parsed.email || !parsed.provider) return null;
    return {
      uid: parsed.uid,
      name: parsed.name || 'Investidor',
      email: parsed.email,
      provider: parsed.provider,
      emailVerified: parsed.emailVerified,
      createdAt: parsed.createdAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthSession): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore errors
  }
}

export function startDemoSession(): { session: AuthSession; state: NiloAppState } {
  const session: AuthSession = {
    uid: GUEST_UID,
    name: 'Visitante Offline',
    email: 'offline@nilo.local',
    provider: 'demo',
    createdAt: new Date().toISOString(),
  };
  const demoState = createDemoState();
  saveAuthSession(session);
  saveUserState(GUEST_UID, demoState);
  return { session, state: demoState };
}

export function startLocalProfileSession(
  name: string,
  email?: string
): { session: AuthSession; state: NiloAppState } {
  const cleanName = name.trim() || 'Investidor Local';
  const cleanEmail = email?.trim() || 'local@nilo.app';
  const session: AuthSession = {
    uid: GUEST_UID,
    name: cleanName,
    email: cleanEmail,
    provider: 'demo',
    createdAt: new Date().toISOString(),
  };
  const existing = loadUserState(GUEST_UID, true);
  const nextState: NiloAppState = {
    ...existing,
    profile: {
      ...existing.profile,
      name: cleanName,
      email: cleanEmail,
      lgpdConsentAccepted: hasCurrentPrivacyConsent(existing.profile),
      lgpdConsentDate: existing.profile.lgpdConsentDate,
    },
  };
  saveAuthSession(session);
  saveUserState(GUEST_UID, nextState);
  return { session, state: nextState };
}

export function mergeWidgets(saved?: DashboardWidgetConfig[]): DashboardWidgetConfig[] {
  if (!Array.isArray(saved) || saved.length === 0) return DEFAULT_WIDGETS;
  const normalizedSaved = saved.map((w) => ({
    ...w,
    size: w.size ?? 'M',
  }));
  const savedIds = new Set(normalizedSaved.map((w) => w.id));
  const missing = DEFAULT_WIDGETS.filter((dw) => !savedIds.has(dw.id)).map((dw) => ({
    ...dw,
    size: dw.size ?? ('M' as const),
  }));
  if (missing.length === 0) return normalizedSaved;
  const result = [...normalizedSaved];
  const idxAfterMetrics = result.findIndex((w) => w.id === 'indicadores_mes');
  if (idxAfterMetrics >= 0) {
    result.splice(idxAfterMetrics + 1, 0, ...missing);
  } else {
    result.unshift(...missing);
  }
  return result;
}

export const PRIVACY_VERSION = 'nilo-privacy-v1';
export function hasCurrentPrivacyConsent(profile: NiloAppState['profile']): boolean {
  return profile.lgpdConsentAccepted === true &&
    profile.lgpdConsentVersion === PRIVACY_VERSION &&
    typeof profile.lgpdConsentDate === 'string' &&
    Number.isFinite(Date.parse(profile.lgpdConsentDate));
}
export function updatePrivacyConsent(profile: NiloAppState['profile'], accepted: boolean, now = new Date()): NiloAppState['profile'] {
  return { ...profile, lgpdConsentAccepted: accepted,
    lgpdConsentDate: accepted ? now.toISOString() : undefined,
    lgpdConsentVersion: accepted ? PRIVACY_VERSION : undefined };
}

export function hydrateNiloState(parsed: Partial<NiloAppState>): NiloAppState {
  return {
    ...INITIAL_STATE,
    ...parsed,
    widgets: mergeWidgets(parsed.widgets),
    profile: { ...INITIAL_STATE.profile, ...parsed.profile, lgpdConsentAccepted: hasCurrentPrivacyConsent({ ...INITIAL_STATE.profile, ...parsed.profile }) },
    payslip: { ...INITIAL_STATE.payslip, ...parsed.payslip },
    budget: { ...INITIAL_STATE.budget, ...parsed.budget },
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : INITIAL_STATE.transactions,
    goals: Array.isArray(parsed.goals) ? parsed.goals : INITIAL_STATE.goals,
    otherAssets: Array.isArray(parsed.otherAssets) ? parsed.otherAssets : INITIAL_STATE.otherAssets,
    assets: Array.isArray(parsed.assets) ? parsed.assets : INITIAL_STATE.assets,
    portfolioTransactions: Array.isArray(parsed.portfolioTransactions)
      ? parsed.portfolioTransactions
      : INITIAL_STATE.portfolioTransactions,
    dividends: Array.isArray(parsed.dividends) ? parsed.dividends : INITIAL_STATE.dividends,
    favorites: Array.isArray(parsed.favorites) ? parsed.favorites : INITIAL_STATE.favorites,
    radar: Array.isArray(parsed.radar) ? parsed.radar : INITIAL_STATE.radar,
    pausedTickers: Array.isArray(parsed.pausedTickers)
      ? parsed.pausedTickers
      : INITIAL_STATE.pausedTickers,
    portfolioSnapshots: Array.isArray(parsed.portfolioSnapshots)
      ? parsed.portfolioSnapshots
      : INITIAL_STATE.portfolioSnapshots,
    posts: Array.isArray(parsed.posts) ? parsed.posts : INITIAL_STATE.posts,
    blockedAuthors: Array.isArray(parsed.blockedAuthors)
      ? parsed.blockedAuthors
      : INITIAL_STATE.blockedAuthors,
    notifications: Array.isArray(parsed.notifications)
      ? parsed.notifications
      : INITIAL_STATE.notifications,
    valuationSettings: {
      ...INITIAL_STATE.valuationSettings,
      ...parsed.valuationSettings,
    },
    prioritizationWeights: {
      ...INITIAL_STATE.prioritizationWeights,
      ...parsed.prioritizationWeights,
    },
    gamification: {
      ...INITIAL_STATE.gamification,
      ...parsed.gamification,
      favoriteLessons: Array.isArray(parsed.gamification?.favoriteLessons)
        ? parsed.gamification.favoriteLessons
        : [],
    },
    avatar: {
      ...INITIAL_STATE.avatar,
      ...parsed.avatar,
      animationsEnabled: parsed.avatar?.animationsEnabled ?? true,
      showOnHome: parsed.avatar?.showOnHome ?? true,
    },
    notificationPrefs: {
      ...INITIAL_STATE.notificationPrefs,
      ...parsed.notificationPrefs,
    },
  };
}

export function createFreshAccountState(name: string, email: string): NiloAppState {
  return {
    ...INITIAL_STATE,
    widgets: DEFAULT_WIDGETS,
    profile: {
      ...INITIAL_STATE.profile,
      name: name.trim() || INITIAL_STATE.profile.name,
      email: email.trim(),
      lgpdConsentAccepted: false,
      lgpdConsentDate: undefined,
    },
  };
}

export function hasStoredUserState(uid: string): boolean {
  try {
    const uidKey = `${USER_STATE_PREFIX}${uid}`;
    return Boolean(localStorage.getItem(uidKey));
  } catch {
    return false;
  }
}

export function loadUserState(uid: string, fallbackDemo = false): NiloAppState {
  try {
    const uidKey = `${USER_STATE_PREFIX}${uid}`;
    const raw =
      localStorage.getItem(uidKey) ??
      (uid === GUEST_UID ? localStorage.getItem(LEGACY_STATE_KEY) : null);
    if (!raw) {
      return fallbackDemo ? createDemoState() : { ...INITIAL_STATE, widgets: DEFAULT_WIDGETS };
    }
    const parsed = JSON.parse(raw) as Partial<NiloAppState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
      return fallbackDemo ? createDemoState() : { ...INITIAL_STATE, widgets: DEFAULT_WIDGETS };
    }
    return hydrateNiloState(parsed);
  } catch {
    return fallbackDemo ? createDemoState() : { ...INITIAL_STATE, widgets: DEFAULT_WIDGETS };
  }
}

export async function readUserStateFromIndexedDB(uid: string): Promise<NiloAppState | null> {
  const stored = await idbGet<Partial<NiloAppState>>(STORE_STATES, uid);
  if (!stored || typeof stored !== 'object' || !stored.profile) return null;
  return hydrateNiloState(stored);
}

export function saveUserState(uid: string, state: NiloAppState): void {
  try {
    const payload = JSON.stringify(state);
    localStorage.setItem(`${USER_STATE_PREFIX}${uid}`, payload);
    if (uid === GUEST_UID) {
      localStorage.setItem(LEGACY_STATE_KEY, payload);
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
  void idbPut(STORE_STATES, uid, state);
}

export function clearUserState(uid: string): void {
  try {
    localStorage.removeItem(`${USER_STATE_PREFIX}${uid}`);
    localStorage.removeItem(`${SYNC_META_PREFIX}${uid}`);
    if (uid === GUEST_UID) {
      localStorage.removeItem(LEGACY_STATE_KEY);
    }
  } catch {
    // Ignore errors
  }
  void idbDelete(STORE_STATES, uid);
  void idbDelete(STORE_SYNC, uid);
}

export function loadSyncMeta(uid: string): SyncMeta {
  try {
    const raw = localStorage.getItem(`${SYNC_META_PREFIX}${uid}`);
    if (!raw) return { version: null, pending: false, conflict: false, lastSyncedAt: null };
    const parsed = JSON.parse(raw) as Partial<SyncMeta>;
    return {
      version: typeof parsed.version === 'number' ? parsed.version : null,
      pending: Boolean(parsed.pending),
      conflict: Boolean(parsed.conflict),
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
    };
  } catch {
    return { version: null, pending: false, conflict: false, lastSyncedAt: null };
  }
}

export function saveSyncMeta(uid: string, meta: SyncMeta): void {
  try {
    localStorage.setItem(`${SYNC_META_PREFIX}${uid}`, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors gracefully
  }
  void idbPut(STORE_SYNC, uid, meta);
}

export function loadQuotesCache(): QuotesCachePayload {
  try {
    const raw = localStorage.getItem(QUOTES_CACHE_KEY);
    if (!raw) return { quotes: {}, fetchedAt: null };
    const parsed = JSON.parse(raw) as Partial<QuotesCachePayload>;
    if (!parsed || typeof parsed.quotes !== 'object' || !parsed.quotes) {
      return { quotes: {}, fetchedAt: null };
    }
    return {
      quotes: parsed.quotes,
      fetchedAt: typeof parsed.fetchedAt === 'string' ? parsed.fetchedAt : null,
    };
  } catch {
    return { quotes: {}, fetchedAt: null };
  }
}

export async function readQuotesCacheFromIndexedDB(): Promise<QuotesCachePayload | null> {
  return idbGet<QuotesCachePayload>(STORE_QUOTES, 'latest');
}

export function saveQuotesCache(
  quotes: Record<string, CachedQuoteEntry>,
  fetchedAt: string | null
): void {
  try {
    const existing = loadQuotesCache();
    const merged: QuotesCachePayload = {
      quotes: { ...existing.quotes, ...quotes },
      fetchedAt: fetchedAt ?? existing.fetchedAt,
    };
    localStorage.setItem(QUOTES_CACHE_KEY, JSON.stringify(merged));
    void idbPut(STORE_QUOTES, 'latest', merged);
  } catch {
    // Ignore storage quota errors gracefully
  }
}
