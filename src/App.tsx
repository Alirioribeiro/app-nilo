import React, { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './lib/firebase';
import { readIndexedState, writeIndexedState, deleteIndexedState } from './services/indexedState';
import { ChevronLeft } from 'lucide-react';
import { FEATURES } from './config/features';
import { INITIAL_STATE } from './data/initialState';
import {
  AcademyLesson,
  Asset,
  BudgetConfig,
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
import { computePortfolioSummary, getLevelInfo } from './utils/finance';
import {
  AuthSession,
  CachedQuoteEntry,
  GUEST_UID,
  clearAuthSession,
  clearUserState,
  hydrateNiloState,
  loadQuotesCache,
  loadUserState,
  saveUserState,
} from './services/storage';
import {
  CLOUD_ENABLED,
  deleteCloudState,
  fetchCloudState,
  fetchQuotesWithCache,
  fetchSingleQuoteWithCache,
  publishCommunityPost,
  syncCloudState,
  toggleCommunityLike,
} from './services/cloud';
import { FinancasSubTab, FinancasView } from './components/FinancasView';
import { AcademiaSubTab, AcademiaView } from './components/AcademiaView';
import { BottomTabBar, DesktopTickerTape, TopHeader } from './components/HeaderAndNav';
import { HomeDashboard } from './components/HomeDashboard';
import { InvestirSubTab, InvestirView } from './components/InvestirView';
import { MenuSubView, MenuView } from './components/MenuView';
import { NotificationsDrawer } from './components/NotificationsAndAssistant';
import { AuthScreen } from './components/AuthScreen';
import { OfflineBanner } from './components/PWAInstallButton';
import { PublicPages } from './components/PublicPages';
import { initGlobalErrorLogging } from './services/logger';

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

export default function App() {
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const activeUid = authSession?.uid ?? GUEST_UID;
  const [authReady, setAuthReady] = useState(false);
  const [storageError, setStorageError] = useState('');
  const [syncStatus, setSyncStatus] = useState('');
  const [remoteVersion, setRemoteVersion] = useState<number | null>(null);
  const [remoteConflict, setRemoteConflict] = useState(false);
  const syncing = useRef(false);
  const baseline = useRef('');
  const [retry, setRetry] = useState(0);

  const [state, setState] = useState<NiloAppState>(() => {
    const initialUid = GUEST_UID;
    const loaded = loadUserState(initialUid);
    const cachedQuotes = loadQuotesCache();
    return applyQuotesMapToState({ ...loaded, theme: 'light' }, cachedQuotes.quotes);
  });

  useEffect(() => {
    clearAuthSession();
    let generation = 0;
    let disposed = false;
    const load = async (user: import('firebase/auth').User | null) => {
      const ticket = ++generation;
      setAuthReady(false);
      const uid = user?.uid ?? GUEST_UID;
      let next = loadUserState(uid);
      try {
        const saved = await readIndexedState(uid);
        // Keep legacy copy authoritative during transition: it may contain
        // newer edits from an older installed application.
        const legacy = localStorage.getItem('nilo_user_state_v1_' + uid) ??
          (uid === GUEST_UID ? localStorage.getItem('nilo_app_state_v1') : null);
        if (saved && !legacy) next = hydrateNiloState(saved);
        if (!disposed && ticket === generation) setStorageError('');
      } catch {
        if (!disposed && ticket === generation) setStorageError('IndexedDB indisponível. Backup local preservado.');
      }
      if (disposed || ticket !== generation) return;
      setRemoteVersion(null); setRemoteConflict(false); setSyncStatus(''); baseline.current = '';
      setState({ ...next, theme: 'light' });
      setAuthSession(user ? {
        uid: user.uid, name: user.displayName || 'Investidor',
        email: user.email || '', provider: user.providerData.some(p => p.providerId === 'google.com') ? 'google' : 'email',
        createdAt: new Date().toISOString(),
      } : null);
      setAuthReady(true);
    };
    const unsubscribe = auth ? onAuthStateChanged(auth, user => { void load(user); }) : undefined;
    if (!auth) void load(null);
    return () => { disposed = true; unsubscribe?.(); };
  }, []);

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

  useEffect(() => {
    initGlobalErrorLogging();
  }, []);

  useEffect(() => {
    if (authReady && (auth?.currentUser?.uid ?? GUEST_UID) === activeUid) {
      saveUserState(activeUid, state);
      void writeIndexedState(activeUid, state).catch(() => setStorageError('Não foi possível gravar no IndexedDB. Exporte um backup.'));
    }
  }, [activeUid, state, authReady]);

  useEffect(() => {
    if (!CLOUD_ENABLED || !authSession || !authReady || remoteVersion !== null || remoteConflict) return;
    const uid = authSession.uid;
    let cancelled = false;
    void fetchCloudState(uid).then(res => {
      if (cancelled || auth?.currentUser?.uid !== uid) return;
      if (!res.ok || !res.data) { setSyncStatus(res.message); return; }
      const remote = res.data.state;
      if (remote && JSON.stringify({ ...hydrateNiloState(remote), theme: 'light' }) !== JSON.stringify(stateRef.current)) {
        setRemoteConflict(true);
        setSyncStatus('Dados locais e remotos diferentes. Exporte o backup antes de restaurar a nuvem.');
        return;
      }
      baseline.current = remote ? JSON.stringify(stateRef.current) : '';
      setRemoteVersion(res.data.version);
      setSyncStatus(remote ? 'Sincronizado.' : 'Sincronização inicial pendente.');
    });
    return () => { cancelled = true; };
  }, [authSession, authReady, remoteVersion, remoteConflict, retry]);

  useEffect(() => {
    const timer = window.setInterval(() => setRetry(v => v + 1), 15000);
    const online = () => setRetry(v => v + 1);
    window.addEventListener('online', online);
    return () => { clearInterval(timer); window.removeEventListener('online', online); };
  }, []);

  useEffect(() => {
    if (!CLOUD_ENABLED || !authReady || !authSession || remoteVersion === null || remoteConflict || syncing.current) return;
    const uid = authSession.uid;
    const snapshot = JSON.stringify(state);
    if (snapshot === baseline.current) return;
    const timer = setTimeout(async () => {
      if (syncing.current || auth?.currentUser?.uid !== uid) return;
      syncing.current = true;
      try {
        const res = await syncCloudState(state, uid, remoteVersion);
        if (auth?.currentUser?.uid !== uid) return;
        if (res.ok && res.data) {
          baseline.current = snapshot;
          setRemoteVersion(res.data.version);
          setSyncStatus('Sincronizado.');
        } else {
          if (res.message.startsWith('Conflito')) {
            setRemoteConflict(true);
            setSyncStatus(res.message);
          } else {
            setSyncStatus('Sincronização pendente. Nova tentativa automática.');
          }
        }
      } finally { syncing.current = false; }
    }, 1200);
    return () => clearTimeout(timer);
  }, [state, authSession, authReady, remoteVersion, remoteConflict, retry]);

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

      const isFii = clean.endsWith('11') && !['BOVA11', 'IVVB11', 'SMAL11', 'HASH11'].includes(clean);
      const inferredSector: Asset['sector'] = isFii
        ? 'FII Híbrido / Renda Urbana'
        : /^(ITUB|BBDC|SANB|BBAS|BPAC|BBSE|CXSE)/.test(clean)
        ? 'Bancos e Financeiro'
        : /^(VALE|GGBR|CSNA|USIM|CMIN)/.test(clean)
        ? 'Mineração e Siderurgia'
        : /^(ELET|CMIG|CPLE|CPFE|EGIE|TAEE|TRPL|EQTL|ENEV|NEOE)/.test(clean)
        ? 'Energia Elétrica'
        : 'Indústria e Bens de Capital';
      const newAsset: Asset = {
        ticker: live.ticker,
        name: live.name,
        assetClass: isFii ? 'FIIs' : 'Ações',
        sector: inferredSector,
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
        sectorNote: 'Cotação atualizada com cache local. Complete indicadores fundamentalistas na aba Atualizar se desejar.',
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
    if (!CLOUD_ENABLED) return;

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
    setState((prev) => ({
      ...prev,
      portfolioTransactions: [
        ...prev.portfolioTransactions,
        { ...tx, id: `ptx_${Date.now()}` },
      ],
    }));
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
      state.dividends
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

  const handleSaveLocalProfile = async (_name: string, _email?: string) => {
    setAuthModalOpen(false);
  };

  const handleSignOutLocal = async () => {
    setAuthError('');
    if (auth) await signOut(auth);
    clearAuthSession();
    setAuthSession(null);
    setState({ ...loadUserState(GUEST_UID), theme: 'light' });
  };

  const handleDeleteAllAccountData = async () => {
    setAuthError('');
    if (authSession) {
      const result = await deleteCloudState(activeUid);
      if (authSession && !result.ok) { setAuthError('Não foi possível excluir a conta remota.'); return; }
    }
    try { await deleteIndexedState(activeUid); } catch { setAuthError('Não foi possível excluir o armazenamento local.'); return; }
    clearUserState(activeUid);
    if (auth) await signOut(auth);
    clearAuthSession();
    setAuthSession(null);
    setState({ ...loadUserState(GUEST_UID), theme: 'light' });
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
  };

  const handleImportBackup = (jsonStr: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonStr) as Partial<NiloAppState>;
      if (!parsed || typeof parsed !== 'object' || !parsed.profile || !Array.isArray(parsed.assets)) {
        return { ok: false, message: 'Arquivo JSON inválido ou incompatível com o formato do Nilo.' };
      }
      setState({ ...hydrateNiloState(parsed), theme: 'light' });
      return { ok: true, message: 'Backup restaurado com sucesso!' };
    } catch {
      return { ok: false, message: 'Erro ao ler o arquivo JSON selecionado.' };
    }
  };

  const [currentPath, setCurrentPath] = useState(() => window.location.pathname);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  if (['/privacidade', '/termos', '/excluir-conta'].includes(currentPath)) {
    return (
      <PublicPages
        path={currentPath}
        onBack={() => {
          window.history.pushState({}, '', '/');
          setCurrentPath('/');
        }}
      />
    );
  }

  if (!authReady) return <div role="status" className="p-6">Carregando seus dados…</div>;
  return (
    <div className="min-h-screen bg-fundo text-texto flex flex-col">
      <OfflineBanner />
      {storageError && <div role="alert" className="px-4 py-2 text-xs">{storageError}</div>}
      {syncStatus && <div role="status" className="px-4 py-2 text-xs text-petroleo">{syncStatus}</div>}
      {remoteConflict && <div className="px-4 py-2 flex gap-3"><button onClick={handleExportBackup}>Exportar backup local</button><button onClick={async () => { if (!authSession || !window.confirm('Restaurar a versão remota? Exporte o backup local antes.')) return; const uid=authSession.uid; const res=await fetchCloudState(uid); if (auth?.currentUser?.uid !== uid || !res.ok || !res.data?.state) return; const next={...hydrateNiloState(res.data.state), theme:'light' as const}; baseline.current=JSON.stringify(next); setState(next); setRemoteVersion(res.data.version); setRemoteConflict(false); setSyncStatus('Sincronizado.'); }}>Restaurar versão da nuvem</button></div>}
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
      />

      <DesktopTickerTape
        assets={state.assets}
        hideValues={state.hideValues}
        onSelectAsset={(ticker) => {
          setSelectedTicker(ticker);
          navigateToTab('investir', 'ficha');
        }}
      />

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
            />
          )}

          {activeTab === 'financas' && (
            <FinancasView
              state={state}
              subTab={financasSubTab}
              onChangeSubTab={setFinancasSubTab}
              onSavePayslip={handleSavePayslip}
              onAddTransaction={handleAddTransaction}
              onUpdateTransaction={handleUpdateTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onUpdateBudget={handleUpdateBudget}
              onAddGoal={handleAddGoal}
              onUpdateGoal={handleUpdateGoal}
              onDeleteGoal={handleDeleteGoal}
            />
          )}

          {activeTab === 'investir' && (
            <InvestirView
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
              onAddDividend={handleAddDividend}
              onAddSnapshot={handleAddSnapshot}
              onUpdateValuationSettings={(s: ValuationSettings) =>
                setState((prev) => ({ ...prev, valuationSettings: s }))
              }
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
                setState(INITIAL_STATE);
              }}
              authUser={
                authSession
                  ? {
                      uid: authSession.uid,
                      email: authSession.email,
                      displayName: authSession.name || state.profile.name,
                    }
                  : null
              }
              authError={authError}
              onOpenAuth={() => setAuthModalOpen(true)}
              onSignOutLocal={handleSignOutLocal}
            />
          )}
        </main>
      </div>

      <BottomTabBar activeTab={activeTab} onSelectTab={(t) => navigateToTab(t)} />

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

      <AuthScreen
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        authUser={
          authSession
            ? {
                uid: authSession.uid,
                email: authSession.email,
                displayName: authSession.name || state.profile.name,
              }
            : null
        }
        authError={authError}
        lgpdAccepted={state.profile.lgpdConsentAccepted}
        defaultName={state.profile.name}
        defaultEmail={state.profile.email}
        onAcceptLgpd={(accepted) =>
          setState((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              lgpdConsentAccepted: accepted,
              lgpdConsentDate: accepted
                ? new Date().toISOString().slice(0, 10)
                : prev.profile.lgpdConsentDate,
            },
          }))
        }
        onSaveLocalProfile={handleSaveLocalProfile}
        onSignOutLocal={handleSignOutLocal}
        onExportBackup={handleExportBackup}
        onDeleteAllAccountData={handleDeleteAllAccountData}
      />
    </div>
  );
}
