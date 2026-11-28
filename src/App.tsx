import React, { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { DEFAULT_WIDGETS, INITIAL_STATE } from './data/initialState';
import { auth, googleAuthProvider } from './lib/firebase';
import {
  AcademyLesson,
  Asset,
  BudgetConfig,
  CommunityPost,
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
import { computePortfolioSummary, getLevelInfo } from './utils/finance';
import { BolsoSubTab, BolsoView } from './components/BolsoView';
import { ConectaSubTab, ConectaView } from './components/ConectaView';
import { BottomTabBar, DesktopTickerTape, TopHeader } from './components/HeaderAndNav';
import { HomeDashboard } from './components/HomeDashboard';
import { InvestirSubTab, InvestirView } from './components/InvestirView';
import { MenuSubView, MenuView } from './components/MenuView';
import { AssistantModal, NotificationsDrawer } from './components/NotificationsAndAssistant';
import { AuthScreen } from './components/AuthScreen';
import { OfflineBanner } from './components/PWAInstallButton';

const STORAGE_KEY = 'nilo_app_state_v1';

function mergeWidgets(saved?: DashboardWidgetConfig[]): DashboardWidgetConfig[] {
  if (!Array.isArray(saved) || saved.length === 0) return DEFAULT_WIDGETS;
  const savedIds = new Set(saved.map((w) => w.id));
  const missing = DEFAULT_WIDGETS.filter((dw) => !savedIds.has(dw.id));
  if (missing.length === 0) return saved;
  const result = [...saved];
  const idxAfterMetrics = result.findIndex((w) => w.id === 'indicadores_mes');
  if (idxAfterMetrics >= 0) {
    result.splice(idxAfterMetrics + 1, 0, ...missing);
  } else {
    result.unshift(...missing);
  }
  return result;
}

function hydrateState(parsed: Partial<NiloAppState>): NiloAppState {
  return {
    ...INITIAL_STATE,
    ...parsed,
    widgets: mergeWidgets(parsed.widgets),
    profile: { ...INITIAL_STATE.profile, ...parsed.profile },
    payslip: { ...INITIAL_STATE.payslip, ...parsed.payslip },
    budget: { ...INITIAL_STATE.budget, ...parsed.budget },
    valuationSettings: {
      ...INITIAL_STATE.valuationSettings,
      ...parsed.valuationSettings,
    },
    prioritizationWeights: {
      ...INITIAL_STATE.prioritizationWeights,
      ...parsed.prioritizationWeights,
    },
    gamification: { ...INITIAL_STATE.gamification, ...parsed.gamification },
    avatar: { ...INITIAL_STATE.avatar, ...parsed.avatar },
    notificationPrefs: {
      ...INITIAL_STATE.notificationPrefs,
      ...parsed.notificationPrefs,
    },
  };
}

function loadInitialState(): NiloAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<NiloAppState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
      return INITIAL_STATE;
    }
    return hydrateState(parsed);
  } catch {
    return INITIAL_STATE;
  }
}

export default function App() {
  const [state, setState] = useState<NiloAppState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<MainTab>('inicio');
  const [bolsoSubTab, setBolsoSubTab] = useState<BolsoSubTab>('visao');
  const [investirSubTab, setInvestirSubTab] = useState<InvestirSubTab>('hub');
  const [selectedTicker, setSelectedTicker] = useState<string>('ITSA4');
  const [conectaSubTab, setConectaSubTab] = useState<ConectaSubTab>('feed');
  const [menuSubView, setMenuSubView] = useState<MenuSubView>('hub');

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState('');
  const [cloudReady, setCloudReady] = useState(false);
  const [quotesSyncing, setQuotesSyncing] = useState(false);
  const [lastQuotesSyncAt, setLastQuotesSyncAt] = useState<string | null>(null);
  const pendingCloudSyncRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  // Listen to Firebase Auth & hydrate Cloud SQL state + shared community posts
  useEffect(() => {
    fetch('/api/community/posts')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { posts?: CommunityPost[] } | null) => {
        if (data && Array.isArray(data.posts) && data.posts.length > 0) {
          setState((prev) => {
            const existingIds = new Set(prev.posts.map((p) => p.id));
            const remotePosts = data.posts!.filter((p) => !existingIds.has(p.id));
            return remotePosts.length > 0
              ? { ...prev, posts: [...remotePosts, ...prev.posts] }
              : prev;
          });
        }
      })
      .catch(() => {});

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setCloudReady(false);
      if (!user) return;

      try {
        const token = await user.getIdToken();
        const res = await fetch('/api/me/state', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { state?: Partial<NiloAppState> | null };
          if (data.state && typeof data.state === 'object') {
            setState(hydrateState(data.state));
          } else {
            await fetch('/api/me/state', {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ state: stateRef.current }),
            });
          }
          setCloudReady(true);
        }
      } catch {
        // Keep local-first state if network is offline
      }
    });

    return () => unsub();
  }, []);

  // Debounced sync to Cloud SQL while authenticated (queues cleanly when offline)
  useEffect(() => {
    if (!firebaseUser || !cloudReady) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      pendingCloudSyncRef.current = true;
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const token = await firebaseUser.getIdToken();
        const res = await fetch('/api/me/state', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ state }),
        });
        if (res.ok) {
          pendingCloudSyncRef.current = false;
        }
      } catch {
        pendingCloudSyncRef.current = true;
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [state, firebaseUser, cloudReady]);

  // Real-time B3 stock/FII quotes sync (with offline fallback to persisted localStorage)
  const refreshMarketQuotes = async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const b3Tickers = stateRef.current.assets
      .filter((a) => a.assetClass !== 'Renda Fixa' && /^[A-Z]{4}\d{1,2}[A-Z]?$/.test(a.ticker))
      .map((a) => a.ticker)
      .slice(0, 25);
    if (b3Tickers.length === 0) return;

    setQuotesSyncing(true);
    try {
      const res = await fetch(
        `/api/market/quotes?tickers=${encodeURIComponent(b3Tickers.join(','))}`
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        quotes?: Record<
          string,
          {
            price: number;
            dayChangePct: number;
            updatedAt: string;
            source: string;
            historyPoints?: { label: string; value: number }[];
          }
        >;
        fetchedAt?: string;
      };
      const quotesMap = data.quotes;
      if (!quotesMap || Object.keys(quotesMap).length === 0) return;

      setState((prev) => ({
        ...prev,
        assets: prev.assets.map((asset) => {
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
      }));
      setLastQuotesSyncAt(data.fetchedAt ?? new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    } catch {
      // Offline or transient network error — keep persisted quotes gracefully
    } finally {
      setQuotesSyncing(false);
    }
  };

  const importLiveTicker = async (rawTicker: string): Promise<boolean> => {
    const clean = rawTicker.trim().toUpperCase();
    if (!/^[A-Z]{4}\d{1,2}[A-Z]?$/.test(clean)) return false;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;

    setQuotesSyncing(true);
    try {
      const res = await fetch(`/api/market/quotes?tickers=${encodeURIComponent(clean)}`);
      if (!res.ok) return false;
      const data = (await res.json()) as {
        quotes?: Record<
          string,
          {
            ticker: string;
            name: string;
            price: number;
            dayChangePct: number;
            updatedAt: string;
            source: string;
            historyPoints?: { label: string; value: number }[];
          }
        >;
      };
      const live = data.quotes?.[clean];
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
        sectorNote: 'Cotação integrada em tempo real pela B3. Complete indicadores fundamentalistas na aba Editar se desejar.',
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
    void refreshMarketQuotes();
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshMarketQuotes();
      }
    }, 60_000);

    const handleBackOnline = () => {
      void refreshMarketQuotes();
      if (pendingCloudSyncRef.current && firebaseUser && cloudReady) {
        firebaseUser
          .getIdToken()
          .then((token) =>
            fetch('/api/me/state', {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ state: stateRef.current }),
            })
          )
          .then((res) => {
            if (res.ok) pendingCloudSyncRef.current = false;
          })
          .catch(() => {});
      }
    };

    window.addEventListener('online', handleBackOnline);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', handleBackOnline);
    };
  }, [firebaseUser, cloudReady]);

  // Sync Tailwind dark class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
  }, [state.theme]);

  const unreadNotifications = state.notifications.filter((n) => !n.read).length;
  const levelInfo = getLevelInfo(state.gamification.xp);

  const navigateToTab = (tab: MainTab, sub?: string) => {
    setActiveTab(tab);
    if (tab === 'bolso' && sub) {
      setBolsoSubTab(sub as BolsoSubTab);
    } else if (tab === 'investir' && sub) {
      setInvestirSubTab(sub as InvestirSubTab);
    } else if (tab === 'conecta' && sub) {
      setConectaSubTab(sub as ConectaSubTab);
    } else if (tab === 'menu') {
      setMenuSubView((sub as MenuSubView) || 'hub');
    }
    window.scrollTo(0, 0);
  };

  // Determine back button availability and title
  const subviewContext = (() => {
    if (activeTab === 'investir' && investirSubTab === 'ficha') {
      return { canBack: true, title: selectedTicker, goBack: () => setInvestirSubTab('buscar') };
    }
    if (activeTab === 'investir' && investirSubTab !== 'hub') {
      const labels: Record<InvestirSubTab, string> = {
        hub: '',
        buscar: 'Buscar ativos',
        ficha: selectedTicker,
        carteira: 'Minha Carteira',
        motor: 'Motor de Aportes',
        rankings: 'Rankings',
        estrategias: 'Estratégias',
        calculadoras: 'Calculadoras',
      };
      return { canBack: true, title: labels[investirSubTab], goBack: () => setInvestirSubTab('hub') };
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
      return { canBack: true, title: labels[menuSubView], goBack: () => setMenuSubView('hub') };
    }
    return { canBack: false, title: undefined, goBack: () => {} };
  })();

  // Handlers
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

    if (firebaseUser) {
      firebaseUser
        .getIdToken()
        .then((token) =>
          fetch('/api/community/posts', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              content,
              group,
              authorName: state.profile.name,
              sharedAllocation,
            }),
          })
        )
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { post?: CommunityPost } | null) => {
          if (data?.post) {
            setState((prev) => ({
              ...prev,
              posts: [data.post!, ...prev.posts],
            }));
          }
        })
        .catch(() => {});
      return;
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

  const handleSignInGoogle = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch {
      setAuthError('Não foi possível concluir o login com Google neste momento.');
    }
  };

  const handleSignOutGoogle = async () => {
    setAuthError('');
    await signOut(auth);
  };

  const handleDeleteAllAccountData = async () => {
    setAuthError('');
    if (firebaseUser) {
      try {
        const token = await firebaseUser.getIdToken();
        await fetch('/api/me/state', {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Proceed with local cleanup even if cloud endpoint fails offline
      }
      await signOut(auth);
    }
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
    setCloudReady(false);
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
            message: `Você recebeu +${lesson.xpReward} XP e +${lesson.coinReward} moedas em "${lesson.title}".`,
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
      setState(hydrateState(parsed));
      return { ok: true, message: 'Backup restaurado com sucesso!' };
    } catch {
      return { ok: false, message: 'Erro ao ler o arquivo JSON selecionado.' };
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-[#102F38] dark:text-[#E4F5F6] flex flex-col">
      <OfflineBanner />
      <TopHeader
        activeTab={activeTab}
        onSelectTab={(t, sub) => navigateToTab(t, sub)}
        canGoBack={subviewContext.canBack}
        onGoBack={subviewContext.goBack}
        subviewTitle={subviewContext.title}
        unreadNotifications={unreadNotifications}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onOpenProfile={() => navigateToTab('menu', 'configuracoes')}
        onOpenAssistant={() => setAssistantOpen(true)}
        hideValues={state.hideValues}
        onToggleHideValues={() =>
          setState((prev) => ({ ...prev, hideValues: !prev.hideValues }))
        }
        theme={state.theme}
        onToggleTheme={() =>
          setState((prev) => ({
            ...prev,
            theme: prev.theme === 'light' ? 'dark' : 'light',
          }))
        }
        isAuthenticated={Boolean(firebaseUser)}
        onOpenAuth={() => setAuthModalOpen(true)}
        userName={state.profile.name}
        level={levelInfo.level}
        coins={state.gamification.coins}
        assets={state.assets}
        onSelectAsset={(ticker) => {
          setSelectedTicker(ticker);
          navigateToTab('investir', 'ficha');
        }}
      />

      <DesktopTickerTape
        assets={state.assets}
        hideValues={state.hideValues}
        onSelectAsset={(ticker) => {
          setSelectedTicker(ticker);
          navigateToTab('investir', 'ficha');
        }}
      />

      <div className="flex-1 flex max-w-[1360px] w-full mx-auto">
        <main
          className={`flex-1 min-w-0 pb-24 lg:py-6 lg:pb-12 lg:px-8 ${
            activeTab === 'inicio' ? 'px-0 pt-0' : 'px-4 py-4'
          }`}
        >
          {activeTab === 'inicio' && (
            <HomeDashboard
              state={state}
              unreadNotifications={unreadNotifications}
              isAuthenticated={Boolean(firebaseUser)}
              onOpenNotifications={() => setNotificationsOpen(true)}
              onOpenAuth={() => setAuthModalOpen(true)}
              onToggleHideValues={() =>
                setState((prev) => ({ ...prev, hideValues: !prev.hideValues }))
              }
              onUpdateWidgets={(widgets) => setState((prev) => ({ ...prev, widgets }))}
              onResetWidgets={() =>
                setState((prev) => ({ ...prev, widgets: DEFAULT_WIDGETS }))
              }
              onToggleAvatarOnHome={() =>
                setState((prev) => ({
                  ...prev,
                  avatar: { ...prev.avatar, showOnHome: !prev.avatar.showOnHome },
                }))
              }
              onNavigateTab={navigateToTab}
              onSelectAsset={(ticker) => {
                setSelectedTicker(ticker);
                navigateToTab('investir', 'ficha');
              }}
              onOpenAssistant={() => setAssistantOpen(true)}
            />
          )}

          {activeTab === 'bolso' && (
            <BolsoView
              state={state}
              subTab={bolsoSubTab}
              onChangeSubTab={setBolsoSubTab}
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

          {activeTab === 'conecta' && (
            <ConectaView
              state={state}
              subTab={conectaSubTab}
              onChangeSubTab={setConectaSubTab}
              onAddPost={handleAddPost}
              isAuthenticated={Boolean(firebaseUser)}
              onToggleLikePost={(postId) => {
                if (firebaseUser && postId.startsWith('db_')) {
                  firebaseUser
                    .getIdToken()
                    .then((token) =>
                      fetch(`/api/community/posts/${encodeURIComponent(postId)}/like`, {
                        method: 'POST',
                        headers: { Authorization: `Bearer ${token}` },
                      })
                    )
                    .catch(() => {});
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
              onOpenAssistant={() => setAssistantOpen(true)}
            />
          )}

          {activeTab === 'menu' && (
            <MenuView
              state={state}
              subView={menuSubView}
              onChangeSubView={setMenuSubView}
              onNavigateTab={navigateToTab}
              onOpenNotifications={() => setNotificationsOpen(true)}
              onOpenAssistant={() => setAssistantOpen(true)}
              onBuyStoreItem={handleBuyStoreItem}
              onEquipItem={handleEquipItem}
              onUpdateAvatarSettings={(patch) =>
                setState((prev) => ({
                  ...prev,
                  avatar: { ...prev.avatar, ...patch },
                }))
              }
              onUpdateProfile={(profile) => setState((prev) => ({ ...prev, profile }))}
              onSetTheme={(theme) => setState((prev) => ({ ...prev, theme }))}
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
                localStorage.removeItem(STORAGE_KEY);
                setState(INITIAL_STATE);
              }}
              authUser={
                firebaseUser
                  ? {
                      uid: firebaseUser.uid,
                      email: firebaseUser.email ?? '',
                      displayName: firebaseUser.displayName ?? state.profile.name,
                    }
                  : null
              }
              authError={authError}
              onOpenAuth={() => setAuthModalOpen(true)}
              onSignInGoogle={handleSignInGoogle}
              onSignOutGoogle={handleSignOutGoogle}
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

      <AssistantModal
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        state={state}
      />

      <AuthScreen
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        authUser={
          firebaseUser
            ? {
                uid: firebaseUser.uid,
                email: firebaseUser.email ?? '',
                displayName: firebaseUser.displayName ?? state.profile.name,
              }
            : null
        }
        authError={authError}
        lgpdAccepted={state.profile.lgpdConsentAccepted}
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
        onSignInGoogle={handleSignInGoogle}
        onSignOutGoogle={handleSignOutGoogle}
        onExportBackup={handleExportBackup}
        onDeleteAllAccountData={handleDeleteAllAccountData}
      />
    </div>
  );
}
