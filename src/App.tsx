import type { TickerCorporateAction } from './utils/portfolioLedger';
import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, RefreshCw } from 'lucide-react';
import { FEATURES } from './config/features';
import { inferAssetMetadataFromTicker } from './data/b3Catalog';
import { DEFAULT_WIDGETS } from './data/initialState';
import {
  getFirebaseAuthErrorMessage,
  isFirebaseConfigured,
  resendVerificationEmail,
  refreshEmailVerification,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutFirebase,
  signUpWithEmail,
  subscribeAuthChanges,
} from './lib/firebase';
import {
  AcademyLesson,
  Asset,
  BudgetConfig,
  DashboardWidgetConfig,
  DividendRecord,
  EquippedAvatar,
  FinancialGoal,
  MainTab,
  NiloAppState,
  OtherAssetItem,
  PayslipData,
  PortfolioTransaction,
  PrioritizationWeights,
  StoreItem,
  Transaction,
  ValuationSettings,
} from './types/nilo';
import { computePortfolioSummary, getLevelInfo, validateBackupState } from './utils/finance';
import { validateState } from './utils/stateValidation';
import {
  AuthSession,
  CachedQuoteEntry,
  GUEST_UID,
  SyncMeta,
  clearAuthSession,
  clearUserState,
  createFreshAccountState,
  hasStoredUserState,
  hydrateNiloState,
  loadAuthSession,
  loadQuotesCache,
  loadSyncMeta,
  loadUserState,
  readQuotesCacheFromIndexedDB,
  readUserStateFromIndexedDB,
  sameStateCanonical,
  saveAuthSession,
  saveQuotesCache,
  saveSyncMeta,
  saveUserState,
  startLocalProfileSession,
  hasCurrentPrivacyConsent,
  updatePrivacyConsent,
} from './services/storage';
import {
  CLOUD_ENABLED,
  MARKET_QUOTES_ENABLED,
  deleteCloudState,
  fetchCloudState,
  fetchQuotesWithCache,
  fetchSingleQuoteWithCache,
  publishCommunityPost,
  syncCloudState,
  toggleCommunityLike,
} from './services/cloud';
import type { FinancasSubTab } from './components/FinancasView';
import type { AcademiaSubTab } from './components/AcademiaView';
import { BottomTabBar, DesktopTickerTape, TopHeader } from './components/HeaderAndNav';
import { HomeDashboard } from './components/HomeDashboard';
import type { InvestirSubTab } from './components/InvestirView';
import type { MenuSubView } from './components/MenuView';
import { OfflineBanner } from './components/PWAInstallButton';
import { ToastProvider, useToast } from './components/ui/Toast';
import { initGlobalErrorLogging } from './services/logger';
import { filterNewImportRows, type ImportRow } from './services/statementImport';

const FinancasView = React.lazy(() =>
  import('./components/FinancasView').then((m) => ({ default: m.FinancasView }))
);
const InvestirView = React.lazy(() =>
  import('./components/InvestirView').then((m) => ({ default: m.InvestirView }))
);
const AcademiaView = React.lazy(() =>
  import('./components/AcademiaView').then((m) => ({ default: m.AcademiaView }))
);
const MenuView = React.lazy(() =>
  import('./components/MenuView').then((m) => ({ default: m.MenuView }))
);
const NotificationsDrawer = React.lazy(() =>
  import('./components/NotificationsAndAssistant').then((m) => ({
    default: m.NotificationsDrawer,
  }))
);
const AuthScreen = React.lazy(() =>
  import('./components/AuthScreen').then((m) => ({ default: m.AuthScreen }))
);
const PublicPages = React.lazy(() =>
  import('./components/PublicPages').then((m) => ({ default: m.PublicPages }))
);

function applyQuotesMapToState(
  base: NiloAppState,
  quotesMap: Record<string, CachedQuoteEntry>
): NiloAppState {
  if (!quotesMap || Object.keys(quotesMap).length === 0) return base;
  return {
    ...base,
    assets: base.assets.map((asset) => {
      const live = quotesMap[asset.ticker];
      if (!live) return asset;
      return {
        ...asset,
        price: live.price,
        dayChangePct: live.dayChangePct,
        updatedAt: live.updatedAt,
        source: live.source,
        isIntegrated: true,
        historyPoints:
          Array.isArray(live.historyPoints) && live.historyPoints.length >= 2
            ? live.historyPoints
            : asset.historyPoints,
      };
    }),
  };
}

function NiloAppShell() {
  const toast = useToast();
  const [authSession, setAuthSession] = useState<AuthSession | null>(() => loadAuthSession());
  const activeUid = authSession?.uid ?? GUEST_UID;
  const isRealFirebaseUser = Boolean(
    isFirebaseConfigured && authSession && authSession.provider !== 'demo'
  );

  const [state, setState] = useState<NiloAppState>(() => {
    const initialUid = loadAuthSession()?.uid ?? GUEST_UID;
    const loaded = loadUserState(initialUid);
    const cachedQuotes = loadQuotesCache();
    return applyQuotesMapToState({ ...loaded, theme: 'light' }, cachedQuotes.quotes);
  });

  const [syncMeta, setSyncMeta] = useState<SyncMeta>(() =>
    loadSyncMeta(loadAuthSession()?.uid ?? GUEST_UID)
  );
  const [syncStatusMessage, setSyncStatusMessage] = useState('');
  const [swUpdateAction, setSwUpdateAction] = useState<(() => void) | null>(null);

  const [activeTab, setActiveTab] = useState<MainTab>('inicio');
  const [financasSubTab, setFinancasSubTab] = useState<FinancasSubTab>('visao');
  const [investirSubTab, setInvestirSubTab] = useState<InvestirSubTab>('hub');
  const [selectedTicker, setSelectedTicker] = useState<string>('ITSA4');
  const [academiaSubTab, setAcademiaSubTab] = useState<AcademiaSubTab>('academia');
  const [menuSubView, setMenuSubView] = useState<MenuSubView>('hub');

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authError, setAuthError] = useState('');
  const [quotesSyncing, setQuotesSyncing] = useState(false);
  const [lastQuotesSyncAt, setLastQuotesSyncAt] = useState<string | null>(
    () => loadQuotesCache().fetchedAt
  );

  const stateRef = useRef(state);
  stateRef.current = state;
  const activeUidRef = useRef(activeUid);
  activeUidRef.current = activeUid;
  const authSessionRef = useRef(authSession);
  authSessionRef.current = authSession;
  const syncMetaRef = useRef(syncMeta);
  syncMetaRef.current = syncMeta;
  const syncInflightRef = useRef(false);
  const stateOwnerRef = useRef(activeUid);
  const loadingUidRef = useRef<string | null>(hasStoredUserState(activeUid) ? null : activeUid);
  const accountGenerationRef = useRef(0);
  const observedAuthUidRef = useRef<string | null>(null);
  const discardUidRef = useRef<string | null>(null);
  const skipDirtyRef = useRef(true);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    initGlobalErrorLogging();
  }, []);

  // Hidrata IndexedDB na inicialização (útil quando localStorage foi limpo em PWA/Android)
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const storedUid = activeUidRef.current;
      const generation = accountGenerationRef.current;
      if (loadingUidRef.current === storedUid && !hasStoredUserState(storedUid)) {
        const idbState = await readUserStateFromIndexedDB(storedUid);
        if (!cancelled && activeUidRef.current === storedUid &&
            stateOwnerRef.current === storedUid && accountGenerationRef.current === generation &&
            loadingUidRef.current === storedUid && discardUidRef.current !== storedUid) {
          const recovered = { ...(idbState ?? stateRef.current), theme: 'light' as const };
          stateRef.current = recovered;
          skipDirtyRef.current = true;
          loadingUidRef.current = null;
          setState(recovered);
        }
      }

      const idbQuotes = await readQuotesCacheFromIndexedDB();
      if (!cancelled && idbQuotes && Object.keys(idbQuotes.quotes).length > 0) {
        saveQuotesCache(idbQuotes.quotes, idbQuotes.fetchedAt);
        if (loadingUidRef.current !== activeUidRef.current) {
          skipDirtyRef.current = true;
          setState((prev) => applyQuotesMapToState(prev, idbQuotes.quotes));
        }
        if (idbQuotes.fetchedAt) {
          setLastQuotesSyncAt((prev) => prev ?? idbQuotes.fetchedAt);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Escuta atualização do Service Worker sem forçar recarregamento durante edição
  useEffect(() => {
    const onSwUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ applyUpdate?: () => void }>).detail;
      if (detail?.applyUpdate) {
        setSwUpdateAction(() => detail.applyUpdate!);
      }
    };
    window.addEventListener('nilo:sw-update-available', onSwUpdate);
    return () => window.removeEventListener('nilo:sw-update-available', onSwUpdate);
  }, []);

  // Executa sincronização otimista versionada com PostgreSQL/Neon
  const runCloudSync = useCallback(async (uidOverride?: string, forceFetch = false) => {
    const uid = uidOverride ?? activeUidRef.current;
    const session = authSessionRef.current;
    if (
      !CLOUD_ENABLED ||
      !isFirebaseConfigured ||
      !session ||
      session.uid !== uid ||
      activeUidRef.current !== uid ||
      stateOwnerRef.current !== uid ||
      loadingUidRef.current === uid ||
      session.provider === 'demo' ||
      uid === GUEST_UID
    ) {
      return;
    }
    if (session.emailVerified === false) {
      setSyncStatusMessage('Verifique seu e-mail antes de acessar a nuvem.');
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatusMessage('Sem conexão');
      return;
    }
    if (syncInflightRef.current) return;

    let meta = loadSyncMeta(uid);
    if (meta.conflict) {
      setSyncStatusMessage('Conflito: alterações locais preservadas.');
      return;
    }

    syncInflightRef.current = true;
    try {
      if (forceFetch || meta.version === null || !meta.pending) {
        const beforeFetch = stateRef.current;
        const fetchGeneration = accountGenerationRef.current;
        const fetchRes = await fetchCloudState(uid);
        if (activeUidRef.current !== uid || stateOwnerRef.current !== uid ||
            accountGenerationRef.current !== fetchGeneration) return;
        // Re-read local metadata and detect edits made while the network request was pending.
        const latestMeta = loadSyncMeta(uid);
        if (latestMeta.conflict) {
          setSyncStatusMessage('Conflito: alterações locais preservadas.');
          return;
        }
        meta = { ...latestMeta, pending: latestMeta.pending ||
          !sameStateCanonical(beforeFetch, stateRef.current) };
        if (meta.pending) saveSyncMeta(uid, meta);
        if (!fetchRes.ok || !fetchRes.data) {
          setSyncStatusMessage(
            fetchRes.reason === 'offline'
              ? 'Sem conexão'
              : 'Sincronização pendente. Nova tentativa automática.'
          );
          return;
        }

        const payload = fetchRes.data;
        const remoteValid = payload.state ? validateState(payload.state) : null;
        if (payload.state && !remoteValid) {
          setSyncStatusMessage('Dados da nuvem inválidos; versão local preservada.');
          return;
        }

        if (
          (meta.pending &&
            remoteValid &&
            meta.version !== payload.version &&
            !sameStateCanonical(remoteValid, stateRef.current)) ||
          (!remoteValid && (meta.version ?? 0) > 0)
        ) {
          meta = { ...meta, conflict: true };
          saveSyncMeta(uid, meta);
          setSyncMeta(meta);
          setSyncStatusMessage('Conflito: alterações locais preservadas.');
          return;
        }

        if (remoteValid) {
          if (!meta.pending || sameStateCanonical(remoteValid, stateRef.current)) {
            const hydrated = { ...hydrateNiloState(remoteValid), theme: 'light' as const };
            skipDirtyRef.current = true;
            setState(hydrated);
            saveUserState(uid, hydrated);
            meta = {
              version: payload.version,
              pending: false,
              conflict: false,
              lastSyncedAt: payload.updatedAt ?? new Date().toISOString(),
            };
            saveSyncMeta(uid, meta);
            setSyncMeta(meta);
            setSyncStatusMessage('Sincronizado.');
            return;
          }
          meta = { ...meta, version: payload.version };
          saveSyncMeta(uid, meta);
          setSyncMeta(meta);
        } else {
          meta = { ...meta, version: 0, pending: true };
          saveSyncMeta(uid, meta);
          setSyncMeta(meta);
        }
      }

      if (!meta.pending) {
        setSyncStatusMessage('Sincronizado.');
        return;
      }

      setSyncStatusMessage('Sincronizando...');
      const snapshot = stateRef.current;
      const putRes = await syncCloudState(snapshot, meta.version ?? 0, uid);
      if (activeUidRef.current !== uid) return;

      if (putRes.ok && putRes.data) {
        const stillDirty = !sameStateCanonical(stateRef.current, snapshot);
        const nextMeta: SyncMeta = {
          version: putRes.data.version,
          pending: stillDirty,
          conflict: false,
          lastSyncedAt: putRes.data.updatedAt ?? new Date().toISOString(),
        };
        saveSyncMeta(uid, nextMeta);
        setSyncMeta(nextMeta);
        setSyncStatusMessage(stillDirty ? 'Alterações pendentes.' : 'Sincronizado.');
        return;
      }

      if (putRes.reason === 'conflict') {
        const serverValid = putRes.data?.serverState
          ? validateState(putRes.data.serverState)
          : null;
        if (serverValid && sameStateCanonical(serverValid, snapshot)) {
          const stillDirty = !sameStateCanonical(stateRef.current, snapshot);
          const nextMeta: SyncMeta = {
            version: putRes.data?.serverVersion ?? (meta.version ?? 0),
            pending: stillDirty,
            conflict: false,
            lastSyncedAt: new Date().toISOString(),
          };
          saveSyncMeta(uid, nextMeta);
          setSyncMeta(nextMeta);
          setSyncStatusMessage(stillDirty ? 'Alterações pendentes.' : 'Sincronizado.');
          return;
        }
        const conflictMeta: SyncMeta = { ...meta, conflict: true };
        saveSyncMeta(uid, conflictMeta);
        setSyncMeta(conflictMeta);
        setSyncStatusMessage('Conflito: alterações locais preservadas.');
        return;
      }

      const pendingMeta: SyncMeta = { ...meta, pending: true };
      saveSyncMeta(uid, pendingMeta);
      setSyncMeta(pendingMeta);
      setSyncStatusMessage('Sincronização pendente. Nova tentativa automática.');
    } finally {
      syncInflightRef.current = false;
    }
  }, []);

  // Observa mudanças reais de autenticação no Firebase
  useEffect(() => {
    if (!isFirebaseConfigured) return;

    const unsubscribe = subscribeAuthChanges((fbUser) => {
      // Token refresh for the same account must not reload or overwrite its current state.
      if (fbUser && observedAuthUidRef.current === fbUser.uid && authSessionRef.current?.uid === fbUser.uid) {
        const previous = authSessionRef.current;
        const updated = { ...previous, emailVerified: fbUser.emailVerified };
        authSessionRef.current = updated;
        saveAuthSession(updated);
        setAuthSession(updated);
        if (previous.emailVerified !== true && fbUser.emailVerified) {
          void runCloudSync(fbUser.uid, true);
        }
        return;
      }
      // An initial signed-out Firebase callback must not cancel local offline recovery.
      if (!fbUser && (!authSessionRef.current || authSessionRef.current.provider === 'demo')) {
        observedAuthUidRef.current = null;
        return;
      }
      observedAuthUidRef.current = fbUser?.uid ?? null;
      const previousUid = stateOwnerRef.current;
      const nextUid = fbUser?.uid ?? GUEST_UID;
      if (previousUid !== nextUid && loadingUidRef.current !== previousUid && discardUidRef.current !== previousUid) {
        // Preserve the last rendered edits before the debounced save is cancelled by navigation.
        saveUserState(previousUid, stateRef.current);
      }
      const generation = ++accountGenerationRef.current;
      if (!fbUser) {
        loadingUidRef.current = null;
        const prevSession = authSessionRef.current;
        if (prevSession && prevSession.provider !== 'demo') {
          clearAuthSession();
          const guestState = { ...loadUserState(GUEST_UID), theme: 'light' as const };
          activeUidRef.current = GUEST_UID;
          authSessionRef.current = null;
          stateOwnerRef.current = GUEST_UID;
          stateRef.current = guestState;
          skipDirtyRef.current = true;
          setState(guestState);
          setAuthSession(null);
          setSyncMeta({ version: null, pending: false, conflict: false, lastSyncedAt: null });
          setSyncStatusMessage('');
        }
        return;
      }

      const provider: AuthSession['provider'] = fbUser.providerData.some(
        (p) => p.providerId === 'google.com'
      )
        ? 'google'
        : 'email';
      const nextSession: AuthSession = {
        uid: fbUser.uid,
        name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Investidor',
        email: fbUser.email || '',
        provider,
        emailVerified: fbUser.emailVerified,
        createdAt: fbUser.metadata.creationTime || new Date().toISOString(),
      };
      const hasLocal = hasStoredUserState(fbUser.uid);
      const provisional = { ...(hasLocal ? loadUserState(fbUser.uid) : createFreshAccountState(nextSession.name, nextSession.email)), theme: 'light' as const };
      // Switch ownership and state together, never show or persist another account's snapshot.
      loadingUidRef.current = fbUser.uid;
      authSessionRef.current = nextSession;
      activeUidRef.current = fbUser.uid;
      stateOwnerRef.current = fbUser.uid;
      stateRef.current = provisional;
      skipDirtyRef.current = true;
      setState(provisional);
      saveAuthSession(nextSession);
      setAuthSession(nextSession);

      const storedMeta = loadSyncMeta(fbUser.uid);
      setSyncMeta(storedMeta);
      syncMetaRef.current = storedMeta;

      void (async () => {
        const candidate = hasLocal ? provisional : (await readUserStateFromIndexedDB(fbUser.uid)) ?? provisional;

        if (accountGenerationRef.current !== generation || activeUidRef.current !== fbUser.uid) return;
        loadingUidRef.current = null;
        skipDirtyRef.current = true;
        const accountState = { ...candidate, theme: 'light' as const };
        stateRef.current = accountState;
        setState(accountState);
        saveUserState(fbUser.uid, accountState);
        setSyncStatusMessage(
          storedMeta.conflict ? 'Conflito: alterações locais preservadas.' : ''
        );
        await runCloudSync(fbUser.uid, true);
      })();
    });

    return unsubscribe;
  }, [runCloudSync]);

  // Persistência local (localStorage + IndexedDB) e agendamento de sync em nuvem
  useEffect(() => {
    const uid = activeUid;
    if (stateOwnerRef.current !== uid || activeUidRef.current !== uid || loadingUidRef.current === uid) return;
    const isInitialMount = !hasMountedRef.current;
    hasMountedRef.current = true;

    const timer = window.setTimeout(() => {
      if (activeUidRef.current === uid && stateOwnerRef.current === uid && loadingUidRef.current !== uid && discardUidRef.current !== uid) saveUserState(uid, state);
    }, 300);

    if (skipDirtyRef.current) {
      skipDirtyRef.current = false;
      return () => window.clearTimeout(timer);
    }

    if (!isInitialMount && isRealFirebaseUser && CLOUD_ENABLED) {
      const currentMeta = loadSyncMeta(uid);
      const nextMeta: SyncMeta = { ...currentMeta, pending: true };
      saveSyncMeta(uid, nextMeta);
      setSyncMeta(nextMeta);
      if (!nextMeta.conflict) {
        setSyncStatusMessage('Alterações pendentes.');
      }

      const syncTimer = window.setTimeout(() => {
        void runCloudSync(uid);
      }, 900);

      return () => {
        window.clearTimeout(timer);
        window.clearTimeout(syncTimer);
      };
    }

    return () => window.clearTimeout(timer);
  }, [activeUid, state, isRealFirebaseUser, runCloudSync]);

  // Flush imediato ao ocultar/fechar página + retry automático ao voltar online
  useEffect(() => {
    const flushNow = () => {
      const uid = activeUidRef.current;
      if (stateOwnerRef.current === uid && loadingUidRef.current !== uid && discardUidRef.current !== uid) saveUserState(uid, stateRef.current);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushNow();
      } else {
        void refreshEmailVerification().catch(() => {});
      }
    };
    const handleFocus = () => { void refreshEmailVerification().catch(() => {}); };
    const handleOnlineSync = () => {
      const meta = loadSyncMeta(activeUidRef.current);
      void refreshEmailVerification().catch(() => {});
      if (!meta.conflict && (meta.pending || meta.version === null)) {
        void runCloudSync(activeUidRef.current);
      }
    };
    const retryInterval = window.setInterval(() => {
      const meta = loadSyncMeta(activeUidRef.current);
      if ((meta.pending || meta.version === null) && !meta.conflict && navigator.onLine && authSessionRef.current?.emailVerified !== false) {
        void runCloudSync(activeUidRef.current);
      }
    }, 5000);

    window.addEventListener('pagehide', flushNow);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnlineSync);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.clearInterval(retryInterval);
      window.removeEventListener('pagehide', flushNow);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnlineSync);
      window.removeEventListener('focus', handleFocus);
    };
  }, [runCloudSync]);

  const refreshMarketQuotes = async () => {
    const b3Tickers = stateRef.current.assets
      .filter((a) => a.assetClass !== 'Renda Fixa' && /^[A-Z]{4}\d{1,2}[A-Z]?$/.test(a.ticker))
      .map((a) => a.ticker)
      .slice(0, 25);
    if (b3Tickers.length === 0) return;

    setQuotesSyncing(true);
    try {
      const result = await fetchQuotesWithCache(b3Tickers);
      if (result.quotes && Object.keys(result.quotes).length > 0) {
        skipDirtyRef.current = true;
        setState((prev) => applyQuotesMapToState(prev, result.quotes));
      }
      if (result.fetchedAt) {
        setLastQuotesSyncAt(result.fetchedAt);
      }
    } catch {
      // Fallback para cache local
    } finally {
      setQuotesSyncing(false);
    }
  };

  const importLiveTicker = async (rawTicker: string): Promise<boolean> => {
    const clean = rawTicker.trim().toUpperCase();
    if (!/^[A-Z]{4}\d{1,2}[A-Z]?$/.test(clean)) return false;

    setQuotesSyncing(true);
    try {
      const res = await fetchSingleQuoteWithCache(clean);
      const live = res.quote;
      if (!live) return false;

      const meta = inferAssetMetadataFromTicker(clean, live.name);
      const newAsset: Asset = {
        ticker: live.ticker,
        name: live.name || meta.name,
        assetClass: meta.assetClass,
        sector: meta.sector,
        price: live.price,
        dayChangePct: live.dayChangePct,
        source: live.source,
        updatedAt: live.updatedAt,
        isIntegrated: true,
        historyPoints:
          Array.isArray(live.historyPoints) && live.historyPoints.length > 0
            ? live.historyPoints
            : [{ label: 'Atual', value: live.price }],
        dividendHistory: [],
        risks: ['Verifique balanços trimestrais e comunicados oficiais no RI da companhia.'],
        sectorNote:
          'Cotação atualizada com atraso (~15 min) e cache local. Complete indicadores fundamentalistas na aba Atualizar se desejar.',
      };

      handleAddAsset(newAsset);
      setSelectedTicker(live.ticker);
      return true;
    } catch {
      return false;
    } finally {
      setQuotesSyncing(false);
    }
  };

  useEffect(() => {
    if (!MARKET_QUOTES_ENABLED) return;

    void refreshMarketQuotes();
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshMarketQuotes();
      }
    }, 60_000);

    const handleBackOnline = () => {
      void refreshMarketQuotes();
    };

    window.addEventListener('online', handleBackOnline);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', handleBackOnline);
    };
  }, []);

  // Tema CLARO único
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.style.colorScheme = 'light';
    if (state.theme !== 'light') {
      setState((prev) => (prev.theme === 'light' ? prev : { ...prev, theme: 'light' }));
    }
  }, [state.theme]);

  const unreadNotifications = state.notifications.filter((n) => !n.read).length;
  const levelInfo = getLevelInfo(state.gamification.xp);

  const navigateToTab = (tab: MainTab, sub?: string) => {
    setActiveTab(tab);
    if (tab === 'financas' && sub) {
      setFinancasSubTab(sub as FinancasSubTab);
    } else if (tab === 'investir' && sub) {
      setInvestirSubTab(sub as InvestirSubTab);
    } else if (tab === 'academia') {
      const requested = (sub as AcademiaSubTab) || 'academia';
      if (
        (requested === 'feed' || requested === 'carteiras') &&
        !FEATURES.community
      ) {
        setAcademiaSubTab('academia');
      } else if (requested === 'jornada' && !FEATURES.xpGamification) {
        setAcademiaSubTab('academia');
      } else {
        setAcademiaSubTab(requested);
      }
    } else if (tab === 'menu') {
      const requested = (sub as MenuSubView) || 'hub';
      if (requested === 'avatar' && !FEATURES.extraAvatars) {
        setMenuSubView('hub');
      } else if (requested === 'loja' && !FEATURES.store) {
        setMenuSubView('hub');
      } else if (requested === 'conquistas' && !FEATURES.xpGamification) {
        setMenuSubView('hub');
      } else {
        setMenuSubView(requested);
      }
    }
    window.scrollTo(0, 0);
  };

  // Cabeçalho padrão de telas internas: botão voltar circular 44px + título + CTA
  const subviewContext: {
    canBack: boolean;
    title?: string;
    goBack: () => void;
    ctaLabel?: string;
    onCta?: () => void;
  } = (() => {
    if (activeTab === 'financas' && financasSubTab !== 'visao') {
      const labels: Record<FinancasSubTab, string> = {
        visao: '',
        lancamentos: 'Movimentações',
        holerite: 'Minha Renda',
        orcamento: 'Orçamento',
        metas: 'Cofres e Metas',
      };
      return {
        canBack: true,
        title: labels[financasSubTab],
        goBack: () => setFinancasSubTab('visao'),
        ctaLabel: financasSubTab === 'lancamentos' ? 'Ver resumo' : 'Movimentações',
        onCta: () =>
          setFinancasSubTab(financasSubTab === 'lancamentos' ? 'visao' : 'lancamentos'),
      };
    }
    if (activeTab === 'investir' && investirSubTab === 'ficha') {
      return {
        canBack: true,
        title: selectedTicker,
        goBack: () => setInvestirSubTab('buscar'),
        ctaLabel: 'Simular aporte',
        onCta: () => setInvestirSubTab('motor'),
      };
    }
    if (activeTab === 'investir' && investirSubTab !== 'hub') {
      const labels: Record<InvestirSubTab, string> = {
        hub: '',
        buscar: 'Mercado e Ativos',
        ficha: selectedTicker,
        carteira: 'Minha Carteira',
        motor: 'Nilo Fusion · Aportes',
        rankings: 'Análise Nilo',
        estrategias: 'Estratégias',
        calculadoras: 'Calculadoras',
        ferramentas: 'Ferramentas',
        renda_variavel: 'Aportes e Opções',
      };
      return {
        canBack: true,
        title: labels[investirSubTab],
        goBack: () => setInvestirSubTab('hub'),
        ctaLabel: investirSubTab === 'carteira' ? 'Nilo Fusion' : 'Minha Carteira',
        onCta: () =>
          setInvestirSubTab(investirSubTab === 'carteira' ? 'motor' : 'carteira'),
      };
    }
    if (activeTab === 'menu' && menuSubView !== 'hub') {
      const labels: Record<MenuSubView, string> = {
        hub: '',
        avatar: 'Meu Avatar',
        loja: 'Loja Nilo',
        conquistas: 'Minhas Conquistas',
        outros_bens: 'Outros Bens',
        configuracoes: 'Configurações',
        ajuda: 'Ajuda e Suporte',
        legal: 'Privacidade e Termos',
      };
      return {
        canBack: true,
        title: labels[menuSubView],
        goBack: () => setMenuSubView('hub'),
        ctaLabel: menuSubView === 'configuracoes' ? 'Exportar JSON' : 'Configurações',
        onCta: () =>
          menuSubView === 'configuracoes'
            ? handleExportBackup()
            : setMenuSubView('configuracoes'),
      };
    }
    return { canBack: false, title: undefined, goBack: () => {} };
  })();

  const handleSavePayslip = (payslip: PayslipData) => {
    setState((prev) => ({ ...prev, payslip }));
  };

  const handleAddTransaction = (tx: Omit<Transaction, 'id'>) => {
    setState((prev) => ({
      ...prev,
      transactions: [{ ...tx, id: `tx_${Date.now()}` }, ...prev.transactions],
    }));
  };

  const handleImportTransactions = (rows: ImportRow[]) => {
    const uid = activeUid;
    const generation = accountGenerationRef.current;
    if (activeUidRef.current !== uid || stateOwnerRef.current !== uid || loadingUidRef.current === uid) return;
    // Allocate stable, unique IDs before React invokes the pure updater.
    const candidates = rows.map(row => ({...row, id: 'tx_import_' + globalThis.crypto.randomUUID()}));
    setState(prev => {
      if (activeUidRef.current !== uid || stateOwnerRef.current !== uid || accountGenerationRef.current !== generation || loadingUidRef.current === uid) return prev;
      const accepted = filterNewImportRows(candidates, prev.transactions).accepted;
      const keys = new Set(accepted);
      return {...prev, transactions: [...candidates.filter(row => keys.has(row)), ...prev.transactions]};
    });
  };

  const handleUpdateTransaction = (tx: Transaction) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((item) => (item.id === tx.id ? tx : item)),
    }));
  };

  const handleDeleteTransaction = (id: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((item) => item.id !== id),
    }));
  };

  const handleRestoreTransaction = (tx: Transaction) => {
    setState((prev) =>
      prev.transactions.some((item) => item.id === tx.id)
        ? prev
        : {
            ...prev,
            transactions: [tx, ...prev.transactions],
          }
    );
  };

  const handleUpdateWidgets = (widgets: DashboardWidgetConfig[]) => {
    setState((prev) => ({ ...prev, widgets }));
  };

  const handleResetWidgets = () => {
    setState((prev) => ({ ...prev, widgets: DEFAULT_WIDGETS }));
  };

  const handleToggleFavoriteLesson = (lessonId: string) => {
    setState((prev) => {
      const current = prev.gamification.favoriteLessons ?? [];
      const exists = current.includes(lessonId);
      return {
        ...prev,
        gamification: {
          ...prev.gamification,
          favoriteLessons: exists
            ? current.filter((id) => id !== lessonId)
            : [...current, lessonId],
        },
      };
    });
  };

  const handleUpdateBudget = (budget: BudgetConfig) => {
    setState((prev) => ({ ...prev, budget }));
  };

  const handleAddGoal = (goal: Omit<FinancialGoal, 'id'>) => {
    setState((prev) => ({
      ...prev,
      goals: [...prev.goals, { ...goal, id: `goal_${Date.now()}` }],
    }));
  };

  const handleUpdateGoal = (goal: FinancialGoal) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === goal.id ? goal : g)),
    }));
  };

  const handleDeleteGoal = (id: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
  };

  const toggleTickerInList = (
    key: 'favorites' | 'radar' | 'pausedTickers',
    ticker: string
  ) => {
    setState((prev) => {
      const exists = prev[key].includes(ticker);
      return {
        ...prev,
        [key]: exists
          ? prev[key].filter((t) => t !== ticker)
          : [...prev[key], ticker],
      };
    });
  };

  const handleUpdateAsset = (updated: Asset) => {
    setState((prev) => ({
      ...prev,
      assets: prev.assets.map((a) => (a.ticker === updated.ticker ? updated : a)),
    }));
  };

  const handleAddAsset = (asset: Asset) => {
    setState((prev) => {
      if (prev.assets.some((a) => a.ticker === asset.ticker)) {
        return {
          ...prev,
          assets: prev.assets.map((a) => (a.ticker === asset.ticker ? asset : a)),
        };
      }
      return { ...prev, assets: [asset, ...prev.assets] };
    });
  };

  const handleAddPortfolioTx = (tx: Omit<PortfolioTransaction, 'id'>) => {
    const record={...tx,id:crypto.randomUUID()};
    setState(prev=>{
      const next={...prev,portfolioTransactions:[...prev.portfolioTransactions,record]};
      return validateState(next)?next:prev;
    });
  };

  const handleAddCorporateAction = (event: TickerCorporateAction) => {
    setState(prev=>{
      const next={...prev,corporateActions:[...(prev.corporateActions??[]),event]};
      return validateState(next)?next:prev;
    });
  };

  const handleAddDividend = (d: Omit<DividendRecord, 'id'>) => {
    setState((prev) => ({
      ...prev,
      dividends: [...prev.dividends, { ...d, id: `div_${Date.now()}` }],
    }));
  };

  const handleAddSnapshot = (month: string, marketValue: number, invested: number) => {
    setState((prev) => ({
      ...prev,
      portfolioSnapshots: [...prev.portfolioSnapshots, { month, marketValue, invested }],
    }));
  };

  const handleAddPost = (content: string, group: string, includeAllocation: boolean) => {
    const portfolio = computePortfolioSummary(
      state.assets,
      state.portfolioTransactions,
      state.dividends, undefined, state.corporateActions
    );
    const sharedAllocation = includeAllocation
      ? portfolio.allocationByClass.map((a) => ({ label: a.label, pct: a.pct }))
      : undefined;

    if (FEATURES.community && CLOUD_ENABLED && authSession) {
      publishCommunityPost()
        .then((res) => {
          if (res.ok && res.data) {
            setState((prev) => ({
              ...prev,
              posts: [res.data!, ...prev.posts],
            }));
          }
        })
        .catch(() => {});
    }

    setState((prev) => ({
      ...prev,
      posts: [
        {
          id: `post_${Date.now()}`,
          authorName: prev.profile.name,
          authorHandle: 'Anotação local do usuário',
          isOfficial: false,
          isLocalDraft: true,
          group,
          createdAt: 'Agora',
          content,
          likes: 0,
          sharedAllocation,
          comments: [],
        },
        ...prev.posts,
      ],
    }));
  };

  const handleSaveLocalProfile = async (name: string, email?: string) => {
    setAuthError('');
    const { session, state: nextState } = startLocalProfileSession(name, email);
    setAuthSession(session);
    skipDirtyRef.current = true;
    setState({ ...nextState, theme: 'light' });
  };

  const handleGoogleLogin = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = getFirebaseAuthErrorMessage(err);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const handleEmailLogin = async (email: string, password: string) => {
    setAuthError('');
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      const msg = getFirebaseAuthErrorMessage(err);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const handleEmailSignUp = async (name: string, email: string, password: string) => {
    setAuthError('');
    try {
      await signUpWithEmail(name, email, password);
    } catch (err) {
      const msg = getFirebaseAuthErrorMessage(err);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const handleResetPassword = async (email: string) => {
    setAuthError('');
    try {
      await sendPasswordReset(email);
    } catch (err) {
      const msg = getFirebaseAuthErrorMessage(err);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const handleRestoreCloudVersion = async () => {
    if (!isRealFirebaseUser) return;
    const uid = activeUid;
    const res = await fetchCloudState(uid);
    if (activeUidRef.current !== uid) return;
    if (!res.ok || !res.data) {
      setSyncStatusMessage('Não foi possível restaurar. Dados locais preservados.');
      throw new Error(res.message);
    }
    const remoteValid = res.data.state
      ? validateState(res.data.state)
      : createFreshAccountState(
          authSession?.name ?? state.profile.name,
          authSession?.email ?? state.profile.email
        );
    if (!remoteValid) {
      setSyncStatusMessage('Não foi possível restaurar. Dados locais preservados.');
      throw new Error('Estado da nuvem inválido.');
    }
    const hydrated = { ...hydrateNiloState(remoteValid), theme: 'light' as const };
    skipDirtyRef.current = true;
    setState(hydrated);
    saveUserState(activeUid, hydrated);
    const nextMeta: SyncMeta = {
      version: res.data.version,
      pending: false,
      conflict: false,
      lastSyncedAt: res.data.updatedAt ?? new Date().toISOString(),
    };
    saveSyncMeta(activeUid, nextMeta);
    setSyncMeta(nextMeta);
    setSyncStatusMessage('Sincronizado.');
  };

  const handleKeepLocalOnConflict = async () => {
    if (!isRealFirebaseUser) return;
    const uid = activeUid;
    const fetchRes = await fetchCloudState(uid);
    if (activeUidRef.current !== uid) return;
    if (!fetchRes.ok || !fetchRes.data) {
      toast.error('Falha ao consultar versão atual da nuvem.');
      return;
    }
    const snapshot = stateRef.current;
    const generation = accountGenerationRef.current;
    const putRes = await syncCloudState(snapshot, fetchRes.data.version, uid);
    if (activeUidRef.current !== uid || stateOwnerRef.current !== uid ||
        accountGenerationRef.current !== generation) return;
    if (putRes.ok && putRes.data) {
      const stillDirty = !sameStateCanonical(stateRef.current, snapshot);
      const nextMeta: SyncMeta = {
        version: putRes.data.version,
        pending: stillDirty,
        conflict: false,
        lastSyncedAt: putRes.data.updatedAt ?? new Date().toISOString(),
      };
      saveSyncMeta(activeUid, nextMeta);
      setSyncMeta(nextMeta);
      setSyncStatusMessage('Sincronizado.');
      if (stillDirty) setSyncStatusMessage('Alterações pendentes.');
      toast.success('Versão local enviada para a nuvem.');
    } else {
      toast.error('Não foi possível enviar sua versão local.', putRes.message);
    }
  };

  const handleSignOutLocal = async () => {
    setAuthError('');
    if (isRealFirebaseUser) {
      await signOutFirebase().catch(() => {});
    }
    clearAuthSession();
    setAuthSession(null);
    skipDirtyRef.current = true;
    setState({ ...loadUserState(GUEST_UID), theme: 'light' });
    setSyncMeta({ version: null, pending: false, conflict: false, lastSyncedAt: null });
    setSyncStatusMessage('');
  };

  const handleDeleteAllAccountData = async (): Promise<boolean> => {
    setAuthError('');
    if (isRealFirebaseUser && CLOUD_ENABLED) {
      const uid = activeUid;
      const delRes = await deleteCloudState(uid);
      if (activeUidRef.current !== uid && activeUidRef.current !== GUEST_UID) {
        if (delRes.ok) clearUserState(uid);
        return delRes.ok;
      }
      if (!delRes.ok) {
        setAuthError(delRes.message);
        return false;
      }
      discardUidRef.current = uid;
      clearUserState(uid);
      clearAuthSession();
      await signOutFirebase().catch(() => {});
      clearUserState(uid);
      discardUidRef.current = null;
      activeUidRef.current = GUEST_UID;
      stateOwnerRef.current = GUEST_UID;
      authSessionRef.current = null;
      setAuthSession(null);
      skipDirtyRef.current = true;
      setState({ ...loadUserState(GUEST_UID), theme: 'light' });
      setSyncMeta({ version: null, pending: false, conflict: false, lastSyncedAt: null });
      setSyncStatusMessage('');
      return true;
    }

    clearUserState(activeUid);
    clearAuthSession();
    setAuthSession(null);
    skipDirtyRef.current = true;
    setState(createFreshAccountState('Investidor', ''));
    return true;
  };

  const handleCompleteLessonQuiz = (lesson: AcademyLesson) => {
    setState((prev) => {
      if (prev.gamification.passedQuizzes.includes(lesson.id)) {
        return prev;
      }
      return {
        ...prev,
        gamification: {
          ...prev.gamification,
          xp: prev.gamification.xp + lesson.xpReward,
          coins: prev.gamification.coins + lesson.coinReward,
          completedLessons: [...prev.gamification.completedLessons, lesson.id],
          passedQuizzes: [...prev.gamification.passedQuizzes, lesson.id],
          history: [
            {
              id: `gh_${Date.now()}`,
              label: `Aula concluída: ${lesson.title}`,
              xp: lesson.xpReward,
              coins: lesson.coinReward,
              date: new Date().toISOString().slice(0, 10),
            },
            ...prev.gamification.history,
          ],
        },
        notifications: [
          {
            id: `notif_${Date.now()}`,
            category: 'Academia',
            title: 'Aula concluída na Academia Nilo',
            message: FEATURES.xpGamification
              ? `Você recebeu +${lesson.xpReward} XP e +${lesson.coinReward} moedas em "${lesson.title}".`
              : `Você concluiu a aula "${lesson.title}" na Academia Nilo.`,
            timestamp: 'Agora',
            sourceNote: 'Academia Nilo',
            read: false,
          },
          ...prev.notifications,
        ],
      };
    });
  };

  const handleCompleteChallenge = (
    challengeId: string,
    xp: number,
    coins: number,
    title: string
  ) => {
    setState((prev) => {
      if (prev.gamification.completedChallenges.includes(challengeId)) {
        return prev;
      }
      return {
        ...prev,
        gamification: {
          ...prev.gamification,
          xp: prev.gamification.xp + xp,
          coins: prev.gamification.coins + coins,
          completedChallenges: [...prev.gamification.completedChallenges, challengeId],
          history: [
            {
              id: `gh_${Date.now()}`,
              label: `Missão concluída: ${title}`,
              xp,
              coins,
              date: new Date().toISOString().slice(0, 10),
            },
            ...prev.gamification.history,
          ],
        },
      };
    });
  };

  const handleBuyStoreItem = (item: StoreItem): { ok: boolean; message: string } => {
    if (state.gamification.unlockedItems.includes(item.id) || item.price === 0) {
      return { ok: true, message: `${item.name} já está desbloqueado.` };
    }
    if (state.gamification.coins < item.price) {
      return {
        ok: false,
        message: `Saldo insuficiente: faltam ${item.price - state.gamification.coins} moedas para desbloquear ${item.name}.`,
      };
    }
    setState((prev) => ({
      ...prev,
      gamification: {
        ...prev.gamification,
        coins: prev.gamification.coins - item.price,
        unlockedItems: [...prev.gamification.unlockedItems, item.id],
        history: [
          {
            id: `gh_${Date.now()}`,
            label: `Item desbloqueado na Loja: ${item.name}`,
            xp: 0,
            coins: -item.price,
            date: new Date().toISOString().slice(0, 10),
          },
          ...prev.gamification.history,
        ],
      },
    }));
    return { ok: true, message: `${item.name} desbloqueado com sucesso!` };
  };

  const handleEquipItem = (item: StoreItem) => {
    setState((prev) => {
      const nextAvatar: EquippedAvatar = { ...prev.avatar };
      if (item.category === 'avatar' && item.characterId) {
        nextAvatar.characterId = item.characterId;
      } else if (item.category === 'roupa') {
        nextAvatar.outfitId = item.id;
      } else if (item.category === 'acessorio') {
        nextAvatar.accessoryId = item.id;
      } else if (item.category === 'cenario') {
        nextAvatar.scenarioId = item.id;
      }
      return { ...prev, avatar: nextAvatar };
    });
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nilo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Backup JSON exportado.');
  };

  const handleImportBackup = (jsonStr: string): { ok: boolean; message: string } => {
    try {
      const parsed: unknown = JSON.parse(jsonStr);
      const validation = validateBackupState(parsed);
      if (!validation.valid || !validation.state) {
        return {
          ok: false,
          message:
            validation.error ??
            'Arquivo JSON inválido ou incompatível com o formato do Nilo.',
        };
      }
      setState({ ...hydrateNiloState(validation.state), theme: 'light' });
      return { ok: true, message: 'Backup restaurado com sucesso!' };
    } catch {
      return { ok: false, message: 'Erro ao ler o arquivo JSON selecionado.' };
    }
  };

  const [currentPath, setCurrentPath] = useState(() => window.location.pathname);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
      if (authModalOpen) {
        setAuthModalOpen(false);
        return;
      }
      if (notificationsOpen) {
        setNotificationsOpen(false);
        return;
      }
      if (activeTab === 'financas' && financasSubTab !== 'visao') {
        setFinancasSubTab('visao');
        return;
      }
      if (activeTab === 'investir' && investirSubTab === 'ficha') {
        setInvestirSubTab('buscar');
        return;
      }
      if (activeTab === 'investir' && investirSubTab !== 'hub') {
        setInvestirSubTab('hub');
        return;
      }
      if (activeTab === 'menu' && menuSubView !== 'hub') {
        setMenuSubView('hub');
        return;
      }
      if (activeTab !== 'inicio') {
        setActiveTab('inicio');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeTab, financasSubTab, investirSubTab, menuSubView, notificationsOpen, authModalOpen]);

  // Empilha entrada leve no histórico ao abrir subtelas ou modais no Android/navegador
  const hasOverlayOrSubview =
    authModalOpen ||
    notificationsOpen ||
    (activeTab === 'financas' && financasSubTab !== 'visao') ||
    (activeTab === 'investir' && investirSubTab !== 'hub') ||
    (activeTab === 'menu' && menuSubView !== 'hub');

  useEffect(() => {
    if (
      hasOverlayOrSubview &&
      window.location.pathname === '/' &&
      !window.history.state?.niloSubview
    ) {
      window.history.pushState({ niloSubview: true }, '', '/');
    }
  }, [hasOverlayOrSubview]);

  if (['/privacidade', '/termos', '/excluir-conta'].includes(currentPath)) {
    return (
      <Suspense fallback={<div className="p-6 text-center text-xs text-texto-secundario">Carregando...</div>}>
        <PublicPages
          path={currentPath}
          onBack={() => {
            window.history.pushState({}, '', '/');
            setCurrentPath('/');
          }}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-fundo text-texto flex flex-col">
      <OfflineBanner />
      {swUpdateAction && (
        <div
          role="region"
          aria-label="Atualização disponível"
          className="bg-superficie-suave border-b border-borda-sutil text-petroleo text-xs font-semibold px-4 py-2 flex flex-wrap items-center justify-center gap-3 z-50"
        >
          <span>Uma nova versão do Nilo está disponível.</span>
          <button
            type="button"
            onClick={() => {
              if (syncMetaRef.current.pending || syncInflightRef.current) {
                toast.info(
                  'Sincronização em andamento.',
                  'Aguarde concluir o envio antes de atualizar.'
                );
                return;
              }
              swUpdateAction();
            }}
            className="nilo-botao min-h-[36px] px-3.5 rounded-full bg-petroleo text-superficie text-[11px] font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>Atualizar agora</span>
          </button>
        </div>
      )}
      <TopHeader
        activeTab={activeTab}
        onSelectTab={(t, sub) => navigateToTab(t, sub)}
        canGoBack={subviewContext.canBack}
        onGoBack={subviewContext.goBack}
        subviewTitle={subviewContext.title}
        unreadNotifications={unreadNotifications}
        onOpenNotifications={() => setNotificationsOpen(true)}
        hideValues={state.hideValues}
        onToggleHideValues={() =>
          setState((prev) => ({ ...prev, hideValues: !prev.hideValues }))
        }
        avatar={state.avatar}
        userName={state.profile.name}
        level={levelInfo.level}
        coins={state.gamification.coins}
        assets={state.assets}
        onSelectAsset={(ticker) => {
          setSelectedTicker(ticker);
          navigateToTab('investir', 'ficha');
        }}
        onOpenAuth={() => setAuthModalOpen(true)}
        authUser={
          authSession
            ? {
                uid: authSession.uid,
                email: authSession.email,
                displayName: authSession.name || state.profile.name,
                provider: authSession.provider,
              }
            : null
        }
        syncStatusMessage={syncStatusMessage}
      />

      <div className="hidden md:block">
        <DesktopTickerTape
          assets={state.assets}
          hideValues={state.hideValues}
          onSelectAsset={(ticker) => {
            setSelectedTicker(ticker);
            navigateToTab('investir', 'ficha');
          }}
        />
      </div>

      <div className="flex-1 flex w-full">
        <main className="nilo-container flex-1 min-w-0 py-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:py-6 md:pb-12">
          {subviewContext.canBack && (
            <div className="w-full max-w-[1120px] mx-auto mb-4 flex items-center justify-between gap-2 pb-3 border-b border-divisor">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={subviewContext.goBack}
                  aria-label="Voltar"
                  className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-superficie border border-borda-sutil text-petroleo flex items-center justify-center shrink-0 hover:bg-superficie-suave active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
                >
                  <ChevronLeft size={24} className="-ml-0.5" />
                </button>
                <h2 className="font-display text-[17px] sm:text-[20px] font-bold text-petroleo truncate">
                  {subviewContext.title}
                </h2>
              </div>

              {subviewContext.ctaLabel && subviewContext.onCta && (
                <button
                  type="button"
                  onClick={subviewContext.onCta}
                  className="nilo-botao min-h-[44px] px-4 rounded-full bg-petroleo hover:bg-petroleo-medio text-superficie text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
                >
                  {subviewContext.ctaLabel}
                </button>
              )}
            </div>
          )}

          {activeTab === 'inicio' && (
            <HomeDashboard
              state={state}
              unreadNotifications={unreadNotifications}
              onOpenNotifications={() => setNotificationsOpen(true)}
              onToggleHideValues={() =>
                setState((prev) => ({ ...prev, hideValues: !prev.hideValues }))
              }
              onNavigateTab={navigateToTab}
              onUpdateWidgets={handleUpdateWidgets}
              onResetWidgets={handleResetWidgets}
            />
          )}

          <Suspense
            fallback={
              <div className="p-6 text-center text-xs text-texto-secundario">
                Carregando...
              </div>
            }
          >
            {activeTab === 'financas' && (
              <FinancasView
                key={activeUid}
                state={state}
                subTab={financasSubTab}
                onChangeSubTab={setFinancasSubTab}
                onSavePayslip={handleSavePayslip}
                onAddTransaction={handleAddTransaction}
                onImportTransactions={handleImportTransactions}
                onUpdateTransaction={handleUpdateTransaction}
                onDeleteTransaction={handleDeleteTransaction}
                onRestoreTransaction={handleRestoreTransaction}
                onUpdateBudget={handleUpdateBudget}
                onAddGoal={handleAddGoal}
                onUpdateGoal={handleUpdateGoal}
                onDeleteGoal={handleDeleteGoal}
              />
            )}

            {activeTab === 'investir' && (
              <InvestirView
                key={activeUid}
                state={state}
                subTab={investirSubTab}
                selectedTicker={selectedTicker}
                onChangeSubTab={setInvestirSubTab}
                onSelectTicker={setSelectedTicker}
                onToggleFavorite={(t) => toggleTickerInList('favorites', t)}
                onToggleRadar={(t) => toggleTickerInList('radar', t)}
                onTogglePaused={(t) => toggleTickerInList('pausedTickers', t)}
                onUpdateAsset={handleUpdateAsset}
                onAddAsset={handleAddAsset}
                onAddPortfolioTx={handleAddPortfolioTx}
                onAddCorporateAction={handleAddCorporateAction}
                onAddDividend={handleAddDividend}
                onAddSnapshot={handleAddSnapshot}
                onUpdateValuationSettings={(s: ValuationSettings) =>
                  setState((prev) => ({ ...prev, valuationSettings: s }))
                }
                onSaveAllocationTargets={(targets) => setState(prev => { const next={...prev,allocationTargets:targets}; return validateState(next) ? next : prev; })}
                onUpdateWeights={(w: PrioritizationWeights) =>
                  setState((prev) => ({ ...prev, prioritizationWeights: w }))
                }
                quotesSyncing={quotesSyncing}
                lastQuotesSyncAt={lastQuotesSyncAt}
                onRefreshQuotes={() => void refreshMarketQuotes()}
                onImportLiveTicker={importLiveTicker}
              />
            )}

            {activeTab === 'academia' && (
              <AcademiaView
                state={state}
                subTab={academiaSubTab}
                onChangeSubTab={setAcademiaSubTab}
                onAddPost={handleAddPost}
                isAuthenticated={Boolean(authSession)}
                onToggleLikePost={(postId) => {
                  if (FEATURES.community && CLOUD_ENABLED && authSession && postId.startsWith('db_')) {
                    void toggleCommunityLike();
                  }
                  setState((prev) => ({
                    ...prev,
                    posts: prev.posts.map((p) =>
                      p.id === postId
                        ? {
                            ...p,
                            likedByMe: !p.likedByMe,
                            likes: p.likedByMe ? Math.max(0, p.likes - 1) : p.likes + 1,
                          }
                        : p
                    ),
                  }));
                }}
                onAddComment={(postId, text) =>
                  setState((prev) => ({
                    ...prev,
                    posts: prev.posts.map((p) =>
                      p.id === postId
                        ? {
                            ...p,
                            comments: [
                              ...p.comments,
                              {
                                id: `c_${Date.now()}`,
                                author: prev.profile.name,
                                text,
                                createdAt: 'Agora',
                                isLocal: true,
                              },
                            ],
                          }
                        : p
                    ),
                  }))
                }
                onReportPost={(postId) =>
                  setState((prev) => ({
                    ...prev,
                    posts: prev.posts.map((p) =>
                      p.id === postId ? { ...p, reported: true } : p
                    ),
                  }))
                }
                onBlockAuthor={(authorName) =>
                  setState((prev) => ({
                    ...prev,
                    blockedAuthors: prev.blockedAuthors.includes(authorName)
                      ? prev.blockedAuthors
                      : [...prev.blockedAuthors, authorName],
                  }))
                }
                onCompleteLessonQuiz={handleCompleteLessonQuiz}
                onToggleFavoriteLesson={handleToggleFavoriteLesson}
                onCompleteChallenge={handleCompleteChallenge}
                onNavigateTab={navigateToTab}
              />
            )}

            {activeTab === 'menu' && (
              <MenuView
                state={state}
                subView={menuSubView}
                onChangeSubView={setMenuSubView}
                onNavigateTab={navigateToTab}
                onOpenNotifications={() => setNotificationsOpen(true)}
                onToggleHideValues={() =>
                  setState((prev) => ({ ...prev, hideValues: !prev.hideValues }))
                }
                onBuyStoreItem={handleBuyStoreItem}
                onEquipItem={handleEquipItem}
                onUpdateAvatarSettings={(patch) =>
                  setState((prev) => ({
                    ...prev,
                    avatar: { ...prev.avatar, ...patch },
                  }))
                }
                onUpdateProfile={(profile) => setState((prev) => ({ ...prev, profile }))}
                onAddOtherAsset={(item: Omit<OtherAssetItem, 'id'>) =>
                  setState((prev) => ({
                    ...prev,
                    otherAssets: [
                      ...prev.otherAssets,
                      { ...item, id: `oa_${Date.now()}` },
                    ],
                  }))
                }
                onDeleteOtherAsset={(id) =>
                  setState((prev) => ({
                    ...prev,
                    otherAssets: prev.otherAssets.filter((o) => o.id !== id),
                  }))
                }
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
                onResetAllData={() => {
                  clearUserState(activeUid);
                  setState(createFreshAccountState(state.profile.name, state.profile.email));
                }}
                authUser={
                  authSession
                    ? {
                        uid: authSession.uid,
                        email: authSession.email,
                        displayName: authSession.name || state.profile.name,
                        provider: authSession.provider,
                      }
                    : null
                }
                authError={authError}
                onOpenAuth={() => setAuthModalOpen(true)}
                onSignOutLocal={handleSignOutLocal}
              />
            )}
          </Suspense>
        </main>
      </div>

      <BottomTabBar activeTab={activeTab} onSelectTab={(t) => navigateToTab(t)} />

      <Suspense fallback={null}>
        {notificationsOpen && (
          <NotificationsDrawer
            open={notificationsOpen}
            onClose={() => setNotificationsOpen(false)}
            state={state}
            onMarkRead={(id) =>
              setState((prev) => ({
                ...prev,
                notifications: prev.notifications.map((n) =>
                  n.id === id ? { ...n, read: true } : n
                ),
              }))
            }
            onMarkAllRead={() =>
              setState((prev) => ({
                ...prev,
                notifications: prev.notifications.map((n) => ({ ...n, read: true })),
              }))
            }
            onDelete={(id) =>
              setState((prev) => ({
                ...prev,
                notifications: prev.notifications.filter((n) => n.id !== id),
              }))
            }
            onUpdatePrefs={(notificationPrefs) =>
              setState((prev) => ({ ...prev, notificationPrefs }))
            }
          />
        )}

        {authModalOpen && (
          <AuthScreen
            open={authModalOpen}
            onClose={() => setAuthModalOpen(false)}
            authUser={
              authSession
                ? {
                    uid: authSession.uid,
                    email: authSession.email,
                    displayName: authSession.name || state.profile.name,
                    provider: authSession.provider,
                    emailVerified: authSession.emailVerified,
                  }
                : null
            }
            authError={authError}
            syncStatusMessage={syncStatusMessage}
            hasSyncConflict={syncMeta.conflict}
            lgpdAccepted={hasCurrentPrivacyConsent(state.profile)}
            defaultName={state.profile.name}
            defaultEmail={state.profile.email}
            onAcceptLgpd={(accepted) =>
              setState((prev) => ({
                ...prev,
                profile: updatePrivacyConsent(prev.profile, accepted),
              }))
            }
            onGoogleLogin={handleGoogleLogin}
            onEmailLogin={handleEmailLogin}
            onEmailSignUp={handleEmailSignUp}
            onResetPassword={handleResetPassword}
            onResendVerification={resendVerificationEmail}
            onSyncNow={() => runCloudSync(activeUid, true)}
            onRestoreCloudVersion={handleRestoreCloudVersion}
            onKeepLocalOnConflict={handleKeepLocalOnConflict}
            onSaveLocalProfile={handleSaveLocalProfile}
            onSignOutLocal={handleSignOutLocal}
            onExportBackup={handleExportBackup}
            onDeleteAllAccountData={handleDeleteAllAccountData}
          />
        )}
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <NiloAppShell />
    </ToastProvider>
  );
}
