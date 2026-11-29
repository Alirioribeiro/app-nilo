import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Briefcase,
  Calculator,
  ChevronRight,
  Compass,
  Edit3,
  Heart,
  PauseCircle,
  PlayCircle,
  Plus,
  Radar,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Asset,
  AssetClass,
  DividendRecord,
  NiloAppState,
  PortfolioTransaction,
  PrioritizationWeights,
  SectorCategory,
  ValuationSettings,
} from '../types/nilo';
import {
  computeMonthlyCashflow,
  computePortfolioSummary,
  evaluateAssetValuation,
  formatBRL,
  formatNumber,
  formatPercent,
  scoreAssetsForAporte,
} from '../utils/finance';
import { CalculatorsPanel, CalculatorId } from './CalculatorsPanel';
import { AllocationDonut, TrendAreaChart } from './Charts';
import { useOnlineStatus } from './PWAInstallButton';
import { StrategiesPanel } from './StrategiesPanel';

export type InvestirSubTab =
  | 'hub'
  | 'buscar'
  | 'ficha'
  | 'carteira'
  | 'motor'
  | 'rankings'
  | 'estrategias'
  | 'calculadoras';

interface InvestirViewProps {
  state: NiloAppState;
  subTab: InvestirSubTab;
  selectedTicker: string;
  onChangeSubTab: (t: InvestirSubTab) => void;
  onSelectTicker: (ticker: string) => void;
  onToggleFavorite: (ticker: string) => void;
  onToggleRadar: (ticker: string) => void;
  onTogglePaused: (ticker: string) => void;
  onUpdateAsset: (asset: Asset) => void;
  onAddAsset: (asset: Asset) => void;
  onAddPortfolioTx: (tx: Omit<PortfolioTransaction, 'id'>) => boolean;
  onAddDividend: (d: Omit<DividendRecord, 'id'>) => void;
  onAddSnapshot: (month: string, marketValue: number, invested: number) => void;
  onUpdateValuationSettings: (s: ValuationSettings) => void;
  onUpdateWeights: (w: PrioritizationWeights) => void;
  quotesSyncing?: boolean;
  lastQuotesSyncAt?: string | null;
  onRefreshQuotes?: () => void;
  onImportLiveTicker?: (ticker: string) => Promise<boolean>;
}

export const InvestirView: React.FC<InvestirViewProps> = ({
  state,
  subTab,
  selectedTicker,
  onChangeSubTab,
  onSelectTicker,
  onToggleFavorite,
  onToggleRadar,
  onTogglePaused,
  onUpdateAsset,
  onAddAsset,
  onAddPortfolioTx,
  onAddDividend,
  onAddSnapshot,
  onUpdateValuationSettings,
  onUpdateWeights,
  quotesSyncing = false,
  lastQuotesSyncAt = null,
  onRefreshQuotes,
  onImportLiveTicker,
}) => {
  const online = useOnlineStatus();
  const [importingTicker, setImportingTicker] = useState(false);
  const [importError, setImportError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<AssetClass | 'Todos'>('Todos');
  const [sectorFilter, setSectorFilter] = useState<string>('Todos');

  const [fichaTab, setFichaTab] = useState<'resumo' | 'fundamentos' | 'valuation' | 'editar'>('resumo');
  const [carteiraTab, setCarteiraTab] = useState<'resumo' | 'ativos' | 'proventos'>('resumo');
  const [rankingMetric, setRankingMetric] = useState<
    'desconto' | 'oportunidade' | 'dy' | 'roe' | 'roic' | 'roce' | 'pvp' | 'crescimento'
  >('oportunidade');

  const [availableCash, setAvailableCash] = useState(1200);
  const [calcTarget, setCalcTarget] = useState<CalculatorId>('juros_compostos');

  const [showNewAssetForm, setShowNewAssetForm] = useState(false);
  const [newAssetDraft, setNewAssetDraft] = useState({
    ticker: '',
    name: '',
    assetClass: 'Ações' as AssetClass,
    sector: 'Energia Elétrica' as SectorCategory,
    price: '',
    dy12m: '',
    lpa: '',
    vpa: '',
  });

  const [ptxForm, setPtxForm] = useState({
    ticker: state.assets[0]?.ticker ?? 'ITSA4',
    type: 'compra' as 'compra' | 'venda',
    quantity: '10',
    unitPrice: '',
    costs: '0',
    date: new Date().toISOString().slice(0, 10),
  });

  const [divForm, setDivForm] = useState({
    ticker: state.assets[0]?.ticker ?? 'ITSA4',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    kind: 'Dividendo' as DividendRecord['kind'],
  });

  const [snapMonth, setSnapMonth] = useState(
    new Date().toLocaleDateString('pt-BR', { month: 'short' })
  );

  const currentMonth = new Date().toISOString().slice(0, 7);
  const cashflow = useMemo(
    () => computeMonthlyCashflow(state, currentMonth),
    [state, currentMonth]
  );
  const portfolio = useMemo(
    () =>
      computePortfolioSummary(
        state.assets,
        state.portfolioTransactions,
        state.dividends
      ),
    [state.assets, state.portfolioTransactions, state.dividends]
  );

  const selectedAsset =
    state.assets.find((a) => a.ticker === selectedTicker) ?? state.assets[0];
  const selectedValuation = useMemo(
    () => evaluateAssetValuation(selectedAsset, state.valuationSettings),
    [selectedAsset, state.valuationSettings]
  );

  const [editPrice, setEditPrice] = useState<string>('');
  const [editLpa, setEditLpa] = useState<string>('');
  const [editVpa, setEditVpa] = useState<string>('');
  const [editSustDiv, setEditSustDiv] = useState<string>('');

  const openAssetSheet = (ticker: string) => {
    const found = state.assets.find((a) => a.ticker === ticker);
    if (found) {
      setEditPrice(String(found.price));
      setEditLpa(found.lpa !== undefined ? String(found.lpa) : '');
      setEditVpa(found.vpa !== undefined ? String(found.vpa) : '');
      setEditSustDiv(
        found.sustainableDividendPerShare !== undefined
          ? String(found.sustainableDividendPerShare)
          : ''
      );
    }
    onSelectTicker(ticker);
    setFichaTab('resumo');
    onChangeSubTab('ficha');
  };

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.assets.filter((a) => {
      if (classFilter !== 'Todos' && a.assetClass !== classFilter) return false;
      if (sectorFilter !== 'Todos' && a.sector !== sectorFilter) return false;
      if (!q) return true;
      return (
        a.ticker.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.sector.toLowerCase().includes(q) ||
        a.assetClass.toLowerCase().includes(q)
      );
    });
  }, [state.assets, searchQuery, classFilter, sectorFilter]);

  const aporteResult = useMemo(
    () =>
      scoreAssetsForAporte(
        state.assets,
        portfolio.positions,
        state.pausedTickers,
        state.prioritizationWeights,
        state.valuationSettings,
        availableCash,
        cashflow.emergencyMonths
      ),
    [
      state.assets,
      portfolio.positions,
      state.pausedTickers,
      state.prioritizationWeights,
      state.valuationSettings,
      availableCash,
      cashflow.emergencyMonths,
    ]
  );

  const rankedAssets = useMemo(() => {
    const list = state.assets.filter((a) => {
      if (classFilter !== 'Todos' && a.assetClass !== classFilter) return false;
      if (sectorFilter !== 'Todos' && a.sector !== sectorFilter) return false;
      return true;
    });
    const enriched = list.map((a) => {
      const val = evaluateAssetValuation(a, state.valuationSettings);
      const scoreObj = aporteResult.candidates.find((c) => c.asset.ticker === a.ticker);
      return { asset: a, val, score: scoreObj?.totalScore ?? 0 };
    });

    enriched.sort((a, b) => {
      switch (rankingMetric) {
        case 'desconto':
          return (b.val.upsidePct ?? -999) - (a.val.upsidePct ?? -999);
        case 'oportunidade':
          return b.score - a.score;
        case 'dy':
          return (b.asset.dy12m ?? -1) - (a.asset.dy12m ?? -1);
        case 'roe':
          return (b.asset.roe ?? -1) - (a.asset.roe ?? -1);
        case 'roic':
          return (b.asset.roic ?? -1) - (a.asset.roic ?? -1);
        case 'roce':
          return (b.asset.roce ?? -1) - (a.asset.roce ?? -1);
        case 'pvp':
          return (a.asset.pvp ?? 999) - (b.asset.pvp ?? 999);
        case 'crescimento':
          return (b.asset.earningsGrowth5y ?? -999) - (a.asset.earningsGrowth5y ?? -999);
      }
    });
    return enriched;
  }, [state.assets, state.valuationSettings, aporteResult.candidates, classFilter, sectorFilter, rankingMetric]);

  const sectorsList = useMemo(
    () => Array.from(new Set(state.assets.map((a) => a.sector))),
    [state.assets]
  );

  const radarAssets = state.assets.filter((a) => state.radar.includes(a.ticker));
  const favoriteAssets = state.assets.filter((a) => state.favorites.includes(a.ticker));

  const navButtons: { id: InvestirSubTab; label: string }[] = [
    { id: 'hub', label: 'Central' },
    { id: 'carteira', label: 'Carteira' },
    { id: 'motor', label: 'Aportes' },
    { id: 'buscar', label: 'Buscar' },
    { id: 'rankings', label: 'Rankings' },
    { id: 'estrategias', label: 'Estratégias' },
    { id: 'calculadoras', label: 'Calculadoras' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#03454F] dark:text-white leading-tight">
            Investir
          </h1>
          <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
            Analise, compare e acompanhe ativos da B3.
          </p>
        </div>

        {onRefreshQuotes && (
          <button
            type="button"
            disabled={!online || quotesSyncing}
            onClick={onRefreshQuotes}
            className="min-h-[48px] sm:min-h-[38px] px-4 py-1.5 rounded-full bg-[#EEF6F7] dark:bg-[#083842] border border-[#E2EFF0] dark:border-[#0E4A54] text-[11px] font-bold text-[#03454F] dark:text-[#E4F5F6] flex items-center gap-1.5 hover:bg-[#D2F5F7] dark:hover:bg-[#0B4A56] disabled:opacity-65 transition-colors"
            title={online ? 'Atualizar cotações B3 via Yahoo Finance' : 'Modo offline — últimas cotações salvas'}
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#007E89] dark:text-[#00D2D6] ${quotesSyncing ? 'animate-spin' : ''}`} />
            <span>
              {!online
                ? 'Offline · Cache local'
                : quotesSyncing
                ? 'Atualizando B3...'
                : lastQuotesSyncAt
                ? `B3 · ${lastQuotesSyncAt}`
                : 'Atualizar B3'}
            </span>
          </button>
        )}
      </div>

      {/* Barra de sub-abas */}
      <div className="p-1 rounded-2xl bg-[#EEF6F7] dark:bg-[#032930] border border-[#E2EFF0] dark:border-[#0E4A54] flex flex-wrap sm:grid sm:grid-cols-7 lg:flex lg:flex-wrap lg:bg-transparent lg:dark:bg-transparent lg:border-0 lg:p-0 items-center gap-1 lg:gap-2">
        {navButtons.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => onChangeSubTab(b.id)}
            className={`min-h-[48px] sm:min-h-[38px] flex-1 min-w-[23%] sm:min-w-0 lg:flex-initial px-1.5 lg:px-4 py-1.5 lg:py-2 rounded-xl lg:rounded-full text-[11px] sm:text-xs font-bold text-center whitespace-nowrap truncate transition-all ${
              subTab === b.id || (subTab === 'ficha' && b.id === 'buscar')
                ? 'bg-[#007E89] text-white dark:bg-[#00B8BD] dark:text-[#022A31] shadow-xs'
                : 'text-[#4E6F75] dark:text-[#9AC9CE] hover:bg-white/70 dark:hover:bg-[#05363F] lg:bg-white lg:dark:bg-[#052E36] lg:border lg:border-[#E2EFF0] lg:dark:border-[#0E4A54]'
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>

      {subTab === 'hub' && (
        <div className="space-y-4">
          {/* Ações circulares estilo Nubank + Barra Carteira */}
          <div className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] py-4 space-y-4 shadow-[0_2px_10px_rgba(3,69,79,0.03)]">
            <div className="flex items-start gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar px-4">
              {[
                { id: 'buscar' as const, label: 'Buscar', Icon: Search },
                { id: 'carteira' as const, label: 'Carteira', Icon: Briefcase },
                { id: 'motor' as const, label: 'Aportes', Icon: Sparkles },
                { id: 'rankings' as const, label: 'Rankings', Icon: BarChart3 },
                { id: 'estrategias' as const, label: 'Estratégias', Icon: Compass },
                { id: 'calculadoras' as const, label: 'Calculadoras', Icon: Calculator },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeSubTab(id)}
                  className="flex flex-col items-center gap-2 shrink-0 min-w-[68px] min-h-[48px] group"
                >
                  <span className="w-[62px] h-[62px] rounded-full bg-[#EEF6F7] dark:bg-[#083842] border border-[#E2EFF0] dark:border-[#0E4A54] group-hover:bg-[#D2F5F7] dark:group-hover:bg-[#0B4A56] text-[#03454F] dark:text-[#00D2D6] flex items-center justify-center transition-all group-active:scale-95">
                    <Icon className="w-6 h-6" />
                  </span>
                  <span className="text-xs font-bold text-[#03454F] dark:text-white text-center whitespace-nowrap">
                    {label}
                  </span>
                </button>
              ))}
            </div>

            <div className="px-4">
              <button
                type="button"
                onClick={() => onChangeSubTab('carteira')}
                className="w-full min-h-[54px] rounded-2xl bg-[#EEF6F7] dark:bg-[#083842] hover:bg-[#E1F0F2] dark:hover:bg-[#0B4A56] border border-[#E2EFF0] dark:border-[#0E4A54] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Briefcase className="w-5 h-5 text-[#007E89] dark:text-[#00D2D6] shrink-0" />
                  <span className="text-sm font-extrabold text-[#03454F] dark:text-white truncate">
                    Minha Carteira & Proventos
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                  <span className="text-xs font-bold text-[#4E6F75] dark:text-[#9AC9CE]">
                    {formatBRL(portfolio.totalMarketValue, state.hideValues)}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#4E6F75] dark:text-[#9AC9CE]" />
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Oportunidades do Radar (lista hairline limpa com círculos sólidos) */}
            <div className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-2 shadow-[0_2px_10px_rgba(3,69,79,0.03)]">
              <button
                type="button"
                onClick={() => onChangeSubTab('buscar')}
                className="w-full flex items-center justify-between min-h-[44px] sm:min-h-[32px]"
              >
                <div className="flex items-center gap-2.5">
                  <Radar className="w-5 h-5 text-[#007E89] dark:text-[#00D2D6]" />
                  <h2 className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
                    Oportunidades do Radar
                  </h2>
                </div>
                <ChevronRight className="w-5 h-5 text-[#4E6F75] dark:text-[#9AC9CE]" />
              </button>

              <ul className="divide-y divide-[#E2EFF0] dark:divide-[#0E4A54]">
                {radarAssets.map((a) => {
                  const val = evaluateAssetValuation(a, state.valuationSettings);
                  return (
                    <li key={a.ticker}>
                      <button
                        type="button"
                        onClick={() => openAssetSheet(a.ticker)}
                        className="w-full min-h-[60px] py-3 flex items-center justify-between gap-3 text-left hover:opacity-85 transition-opacity"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-11 h-11 rounded-full bg-[#007E89] dark:bg-[#00B8BD] text-white dark:text-[#022A31] font-display text-[11px] font-extrabold flex items-center justify-center shrink-0">
                            {a.ticker}
                          </span>
                          <div className="min-w-0">
                            <p className="font-display text-sm font-extrabold text-[#03454F] dark:text-white truncate">
                              {a.name}
                            </p>
                            <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] truncate">
                              {val.verdict} · {a.assetClass}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 tabular-nums">
                          <div className="text-right">
                            <p className="text-sm font-extrabold text-[#03454F] dark:text-white">
                              {formatBRL(a.price)}
                            </p>
                            <p
                              className={`text-xs font-bold ${
                                a.dayChangePct >= 0
                                  ? 'text-emerald-600 dark:text-emerald-300'
                                  : 'text-rose-600 dark:text-rose-300'
                              }`}
                            >
                              {formatPercent(a.dayChangePct, true)}
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-[#4E6F75] dark:text-[#9AC9CE]" />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Banner Estratégias + Favoritos */}
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => onChangeSubTab('estrategias')}
                className="w-full rounded-[24px] bg-white dark:bg-[#052E36] hover:bg-[#F7FBFB] dark:hover:bg-[#073A44] p-5 text-left border border-[#E2EFF0] dark:border-[#0E4A54] shadow-[0_2px_10px_rgba(3,69,79,0.03)] transition-all active:scale-[0.99]"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-full bg-[#EEF6F7] dark:bg-[#083842] text-[#007E89] dark:text-[#00D2D6] flex items-center justify-center shrink-0">
                      <TrendingUp className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs text-[#007E89] dark:text-[#00D2D6] font-bold">
                        Central Educacional
                      </p>
                      <h2 className="font-display text-lg font-extrabold text-[#03454F] dark:text-white mt-0.5">
                        Estratégias de Investimento
                      </h2>
                      <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] mt-0.5">
                        Monte, simule e otimize seus aportes por objetivo.
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#4E6F75] dark:text-[#9AC9CE] shrink-0" />
                </div>
              </button>

              <div className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 shadow-[0_2px_10px_rgba(3,69,79,0.03)]">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6]" />
                    <h3 className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
                      Favoritos ({favoriteAssets.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeSubTab('motor')}
                    className="min-h-[48px] sm:min-h-[32px] px-2 text-xs font-bold text-[#007E89] dark:text-[#00D2D6] hover:underline flex items-center"
                  >
                    Simular aporte
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {favoriteAssets.map((a) => (
                    <button
                      key={a.ticker}
                      type="button"
                      onClick={() => openAssetSheet(a.ticker)}
                      className="min-h-[48px] sm:min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#EEF6F7] dark:bg-[#083842] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-extrabold text-[#03454F] dark:text-white hover:bg-[#D2F5F7] dark:hover:bg-[#0B4A56] transition-colors tabular-nums"
                    >
                      {a.ticker} · {formatBRL(a.price)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'buscar' && (
        <div className="space-y-4">
          <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 space-y-3 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
            <div className="flex flex-wrap gap-2.5">
              <div className="relative flex-1 min-w-0 w-full sm:w-auto sm:min-w-[220px]">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4E6F75]" />
                <input
                  type="text"
                  placeholder="Buscar por ticker, empresa ou setor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-[48px] sm:min-h-[42px] pl-10 pr-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-sm"
                />
              </div>
              <select
                value={sectorFilter}
                onChange={(e) => setSectorFilter(e.target.value)}
                aria-label="Filtrar por setor"
                className="min-h-[48px] sm:min-h-[42px] flex-1 sm:flex-initial px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-semibold"
              >
                <option value="Todos">Todos os setores</option>
                {sectorsList.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowNewAssetForm((v) => !v)}
                className="min-h-[48px] sm:min-h-[42px] flex-1 sm:flex-initial justify-center px-3.5 rounded-xl bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Cadastrar ativo manual
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['Todos', 'Ações', 'FIIs', 'ETFs', 'Renda Fixa', 'Internacional'] as const).map(
                (cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setClassFilter(cls)}
                    className={`min-h-[48px] sm:min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold ${
                      classFilter === cls
                        ? 'bg-[#033D46] text-white dark:bg-[#00B8BD] dark:text-[#022A31]'
                        : 'bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-[#4E6F75] dark:text-[#9AC9CE]'
                    }`}
                  >
                    {cls}
                  </button>
                )
              )}
            </div>

            <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE]">
              Transparência de dados: Ações, FIIs, ETFs e Tesouro exibem dados de referência editáveis manualmente. Investimentos internacionais diretos ainda não possuem integração automática.
            </p>
          </div>

          {showNewAssetForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const ticker = newAssetDraft.ticker.trim().toUpperCase();
                const price = Number(newAssetDraft.price);
                if (!ticker || !newAssetDraft.name.trim() || !price || price <= 0) return;
                const todayStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
                onAddAsset({
                  ticker,
                  name: newAssetDraft.name.trim(),
                  assetClass: newAssetDraft.assetClass,
                  sector: newAssetDraft.sector,
                  price,
                  dayChangePct: 0,
                  source: 'Cadastro manual do usuário',
                  updatedAt: todayStr,
                  isIntegrated: newAssetDraft.assetClass !== 'Internacional',
                  dy12m: newAssetDraft.dy12m ? Number(newAssetDraft.dy12m) : undefined,
                  lpa: newAssetDraft.lpa ? Number(newAssetDraft.lpa) : undefined,
                  vpa: newAssetDraft.vpa ? Number(newAssetDraft.vpa) : undefined,
                  historyPoints: [{ label: 'Cadastro', value: price }],
                  dividendHistory: [],
                  risks: ['Ativo cadastrado manualmente pelo usuário.'],
                  sectorNote: 'Verifique e atualize os dados periódicos conforme balanços oficiais da CVM/RI.',
                });
                setShowNewAssetForm(false);
                setNewAssetDraft({
                  ticker: '',
                  name: '',
                  assetClass: 'Ações',
                  sector: 'Energia Elétrica',
                  price: '',
                  dy12m: '',
                  lpa: '',
                  vpa: '',
                });
                openAssetSheet(ticker);
              }}
              className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 shadow-[0_2px_10px_rgba(3,61,70,0.04)]"
            >
              <input
                type="text"
                required
                placeholder="Ticker (ex.: PETR4)"
                value={newAssetDraft.ticker}
                onChange={(e) => setNewAssetDraft({ ...newAssetDraft, ticker: e.target.value })}
                className="min-h-[48px] sm:min-h-[40px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs"
              />
              <input
                type="text"
                required
                placeholder="Nome da empresa/ativo"
                value={newAssetDraft.name}
                onChange={(e) => setNewAssetDraft({ ...newAssetDraft, name: e.target.value })}
                className="min-h-[48px] sm:min-h-[40px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs"
              />
              <select
                value={newAssetDraft.assetClass}
                onChange={(e) =>
                  setNewAssetDraft({ ...newAssetDraft, assetClass: e.target.value as AssetClass })
                }
                className="min-h-[48px] sm:min-h-[40px] px-2.5 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs"
              >
                <option value="Ações">Ações</option>
                <option value="FIIs">FIIs</option>
                <option value="ETFs">ETFs</option>
                <option value="Renda Fixa">Renda Fixa</option>
                <option value="Internacional">Internacional</option>
              </select>
              <input
                type="number"
                required
                step="0.01"
                placeholder="Cotação (R$)"
                value={newAssetDraft.price}
                onChange={(e) => setNewAssetDraft({ ...newAssetDraft, price: e.target.value })}
                className="min-h-[48px] sm:min-h-[40px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs tabular-nums"
              />
              <input
                type="number"
                step="0.01"
                placeholder="DY 12m % (opcional)"
                value={newAssetDraft.dy12m}
                onChange={(e) => setNewAssetDraft({ ...newAssetDraft, dy12m: e.target.value })}
                className="min-h-[48px] sm:min-h-[40px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs tabular-nums"
              />
              <input
                type="number"
                step="0.01"
                placeholder="LPA (opcional)"
                value={newAssetDraft.lpa}
                onChange={(e) => setNewAssetDraft({ ...newAssetDraft, lpa: e.target.value })}
                className="min-h-[48px] sm:min-h-[40px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs tabular-nums"
              />
              <input
                type="number"
                step="0.01"
                placeholder="VPA (opcional)"
                value={newAssetDraft.vpa}
                onChange={(e) => setNewAssetDraft({ ...newAssetDraft, vpa: e.target.value })}
                className="min-h-[48px] sm:min-h-[40px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs tabular-nums"
              />
              <button
                type="submit"
                className="min-h-[48px] sm:min-h-[40px] px-4 rounded-xl bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-bold"
              >
                Salvar ativo
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredAssets.map((a) => {
              const val = evaluateAssetValuation(a, state.valuationSettings);
              return (
                <button
                  key={a.ticker}
                  type="button"
                  onClick={() => openAssetSheet(a.ticker)}
                  className="min-h-[68px] rounded-[20px] bg-white dark:bg-[#052E36] hover:bg-[#EEF6F7] dark:hover:bg-[#074752] border border-[#E2EFF0] dark:border-[#0E4A54] p-3.5 text-left transition-colors flex items-center justify-between gap-3 shadow-[0_2px_10px_rgba(3,61,70,0.04)]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-12 h-11 rounded-xl bg-[#D2F5F7] dark:bg-[#084A56] text-[#043840] dark:text-[#00D2D6] font-display text-[11px] font-extrabold flex items-center justify-center shrink-0">
                      {a.ticker}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-extrabold text-[#043840] dark:text-white truncate">
                        {a.name}
                      </p>
                      <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE] truncate">
                        {a.assetClass} · {a.sector}
                      </p>
                      <p className="text-[11px] font-bold text-[#007E89] dark:text-[#00D2D6] mt-0.5 truncate">
                        {val.verdict}
                        {a.dy12m ? ` · DY ${formatNumber(a.dy12m)}%` : ''}
                        {a.pvp ? ` · P/VP ${formatNumber(a.pvp)}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="font-display text-sm font-extrabold text-[#043840] dark:text-white">
                      {formatBRL(a.price)}
                    </p>
                    <p
                      className={`text-xs font-bold ${
                        a.dayChangePct >= 0
                          ? 'text-emerald-600 dark:text-emerald-300'
                          : 'text-rose-600 dark:text-rose-300'
                      }`}
                    >
                      {formatPercent(a.dayChangePct, true)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {onImportLiveTicker &&
            /^[A-Z]{4}\d{1,2}[A-Z]?$/.test(searchQuery.trim().toUpperCase()) &&
            !state.assets.some((a) => a.ticker === searchQuery.trim().toUpperCase()) && (
              <div className="rounded-[20px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 flex flex-wrap items-center justify-between gap-3 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
                <div>
                  <p className="text-xs font-extrabold text-[#043840] dark:text-white">
                    Ativo {searchQuery.trim().toUpperCase()} não está na lista local
                  </p>
                  <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE]">
                    {online
                      ? 'Toque ao lado para importar cotação e variação da B3 via Yahoo Finance (pode haver atraso).'
                      : 'Conecte-se à internet para importar novos tickers da B3.'}
                  </p>
                  {importError && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-300 mt-1 font-semibold">{importError}</p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!online || importingTicker}
                  onClick={async () => {
                    const tk = searchQuery.trim().toUpperCase();
                    setImportError('');
                    setImportingTicker(true);
                    const ok = await onImportLiveTicker(tk);
                    setImportingTicker(false);
                    if (ok) {
                      setSearchQuery('');
                      setFichaTab('resumo');
                      onChangeSubTab('ficha');
                    } else {
                      setImportError(`Não encontramos cotação ativa na B3 para ${tk}.`);
                    }
                  }}
                  className="min-h-[48px] sm:min-h-[40px] px-4 py-2 rounded-xl bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-extrabold flex items-center gap-1.5 hover:opacity-95 disabled:opacity-60 transition-opacity shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${importingTicker ? 'animate-spin' : ''}`} />
                  {importingTicker
                    ? 'Buscando...'
                    : `Buscar ${searchQuery.trim().toUpperCase()} na B3`}
                </button>
              </div>
            )}
        </div>
      )}

      {subTab === 'ficha' && selectedAsset && (
        <div className="space-y-4">
          <div className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-4 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#007E89] dark:text-[#00D2D6] font-bold">
                  {selectedAsset.assetClass} · {selectedAsset.sector}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#043840] dark:text-white mt-0.5">
                  {selectedAsset.ticker}{' '}
                  <span className="font-semibold text-base sm:text-lg text-[#4E6F75] dark:text-[#9AC9CE]">
                    · {selectedAsset.name}
                  </span>
                </h2>
                <div className="mt-2 flex items-baseline gap-3 tabular-nums">
                  <span className="font-display text-3xl font-extrabold text-[#043840] dark:text-white">
                    {formatBRL(selectedAsset.price)}
                  </span>
                  <span
                    className={`text-sm font-bold ${
                      selectedAsset.dayChangePct >= 0
                        ? 'text-emerald-600 dark:text-emerald-300'
                        : 'text-rose-600 dark:text-rose-300'
                    }`}
                  >
                    {formatPercent(selectedAsset.dayChangePct, true)}
                  </span>
                </div>
                <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE] mt-1">
                  Fonte: {selectedAsset.source} · Atualizado em {selectedAsset.updatedAt}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(selectedAsset.ticker)}
                  className={`min-h-[48px] sm:min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    state.favorites.includes(selectedAsset.ticker)
                      ? 'bg-[#033D46] text-white dark:bg-[#00B8BD] dark:text-[#022A31]'
                      : 'bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-[#043840] dark:text-[#E4F5F6] hover:bg-[#E5F3F4]'
                  }`}
                >
                  <Heart className="w-4 h-4" />
                  {state.favorites.includes(selectedAsset.ticker) ? 'Favorito' : 'Favoritar'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleRadar(selectedAsset.ticker)}
                  className={`min-h-[48px] sm:min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    state.radar.includes(selectedAsset.ticker)
                      ? 'bg-[#033D46] text-white dark:bg-[#00B8BD] dark:text-[#022A31]'
                      : 'bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-[#043840] dark:text-[#E4F5F6] hover:bg-[#E5F3F4]'
                  }`}
                >
                  <Radar className="w-4 h-4" />
                  {state.radar.includes(selectedAsset.ticker) ? 'No Radar' : 'Por no Radar'}
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePaused(selectedAsset.ticker)}
                  className={`min-h-[48px] sm:min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    state.pausedTickers.includes(selectedAsset.ticker)
                      ? 'bg-amber-400 text-[#023842]'
                      : 'bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-[#043840] dark:text-[#E4F5F6] hover:bg-[#E5F3F4]'
                  }`}
                >
                  {state.pausedTickers.includes(selectedAsset.ticker) ? (
                    <PlayCircle className="w-4 h-4" />
                  ) : (
                    <PauseCircle className="w-4 h-4" />
                  )}
                  {state.pausedTickers.includes(selectedAsset.ticker)
                    ? 'Aportes pausados'
                    : 'Pausar'}
                </button>
              </div>
            </div>

            <div className="p-1 rounded-2xl bg-[#E5F3F4] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] grid grid-cols-4 items-center gap-1">
              {(['resumo', 'fundamentos', 'valuation', 'editar'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    if (t === 'editar') {
                      setEditPrice(String(selectedAsset.price));
                      setEditLpa(selectedAsset.lpa !== undefined ? String(selectedAsset.lpa) : '');
                      setEditVpa(selectedAsset.vpa !== undefined ? String(selectedAsset.vpa) : '');
                      setEditSustDiv(
                        selectedAsset.sustainableDividendPerShare !== undefined
                          ? String(selectedAsset.sustainableDividendPerShare)
                          : ''
                      );
                    }
                    setFichaTab(t);
                  }}
                  className={`min-h-[48px] sm:min-h-[36px] px-1 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold capitalize whitespace-nowrap truncate transition-colors ${
                    fichaTab === t
                      ? 'bg-[#033D46] text-white dark:bg-[#00B8BD] dark:text-[#022A31] shadow-sm'
                      : 'text-[#4E6F75] dark:text-[#9AC9CE] hover:bg-white/60 dark:hover:bg-[#052E36]'
                  }`}
                >
                  {t === 'editar' ? 'Atualizar' : t}
                </button>
              ))}
            </div>
          </div>

          {fichaTab === 'resumo' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-4 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
                <h3 className="font-display text-sm font-extrabold text-[#043840] dark:text-white">
                  Histórico de cotações de referência
                </h3>
                <TrendAreaChart points={selectedAsset.historyPoints} height={140} />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#E2EFF0] dark:border-[#0E4A54] text-center tabular-nums">
                  <div className="rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] p-2.5">
                    <p className="text-[10px] text-[#4E6F75] dark:text-[#9AC9CE]">DY (12M)</p>
                    <p className="font-display text-sm font-extrabold text-[#043840] dark:text-white mt-0.5">
                      {selectedAsset.dy12m ? `${formatNumber(selectedAsset.dy12m)}%` : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] p-2.5">
                    <p className="text-[10px] text-[#4E6F75] dark:text-[#9AC9CE]">P/VP</p>
                    <p className="font-display text-sm font-extrabold text-[#043840] dark:text-white mt-0.5">
                      {selectedAsset.pvp ? formatNumber(selectedAsset.pvp) : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] p-2.5">
                    <p className="text-[10px] text-[#4E6F75] dark:text-[#9AC9CE]">ROE</p>
                    <p className="font-display text-sm font-extrabold text-[#043840] dark:text-white mt-0.5">
                      {selectedAsset.roe ? `${formatNumber(selectedAsset.roe)}%` : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] p-2.5">
                    <p className="text-[10px] text-[#4E6F75] dark:text-[#9AC9CE]">
                      {selectedAsset.isBankOrInsurer ? 'Basileia' : 'ROIC'}
                    </p>
                    <p className="font-display text-sm font-extrabold text-[#043840] dark:text-white mt-0.5">
                      {selectedAsset.isBankOrInsurer
                        ? selectedAsset.basileiaIndex
                          ? `${formatNumber(selectedAsset.basileiaIndex)}%`
                          : '—'
                        : selectedAsset.roic
                        ? `${formatNumber(selectedAsset.roic)}%`
                        : '—'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-3 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
                <h3 className="font-display text-base font-extrabold text-[#043840] dark:text-white">
                  Leitura setorial e riscos relevantes
                </h3>
                <p className="text-xs text-[#102F38] dark:text-[#E4F5F6] leading-relaxed">
                  {selectedAsset.sectorNote}
                </p>
                <div className="space-y-1.5 pt-2">
                  <p className="text-xs font-bold text-[#043840] dark:text-[#00D2D6]">
                    Pontos de atenção e riscos:
                  </p>
                  {selectedAsset.risks.map((r, i) => (
                    <p key={i} className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                      • {r}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}

          {fichaTab === 'fundamentos' && (
            <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-4 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
              <h3 className="font-display text-base font-extrabold text-[#043840] dark:text-white">
                Indicadores adaptados à classe ({selectedAsset.assetClass})
              </h3>
              {selectedAsset.assetClass === 'Ações' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <MiniStat label="Valor de mercado" value={selectedAsset.marketCapBi ? `R$ ${formatNumber(selectedAsset.marketCapBi, 1)} bi` : '—'} />
                  <MiniStat label="P/L" value={selectedAsset.pl ? formatNumber(selectedAsset.pl) : '—'} />
                  <MiniStat label="P/VP" value={selectedAsset.pvp ? formatNumber(selectedAsset.pvp) : '—'} />
                  <MiniStat label="LPA / VPA" value={`${selectedAsset.lpa ? formatBRL(selectedAsset.lpa) : '—'} / ${selectedAsset.vpa ? formatBRL(selectedAsset.vpa) : '—'}`} />
                  <MiniStat label="ROE" value={selectedAsset.roe ? `${formatNumber(selectedAsset.roe)}%` : '—'} />
                  {!selectedAsset.isBankOrInsurer && (
                    <>
                      <MiniStat label="ROIC / ROCE" value={`${selectedAsset.roic ?? '—'}% / ${selectedAsset.roce ?? '—'}%`} />
                      <MiniStat label="Margem EBIT / Líq." value={`${selectedAsset.ebitMargin ?? '—'}% / ${selectedAsset.netMargin ?? '—'}%`} />
                      <MiniStat label="Dív. Líq. / EBITDA" value={selectedAsset.netDebtToEbitda !== undefined ? `${formatNumber(selectedAsset.netDebtToEbitda)}x` : '—'} />
                    </>
                  )}
                  {selectedAsset.isBankOrInsurer && (
                    <MiniStat label="Índice de Basileia" value={selectedAsset.basileiaIndex ? `${formatNumber(selectedAsset.basileiaIndex)}%` : '—'} />
                  )}
                  <MiniStat label="Cresc. Receita 5a" value={selectedAsset.revenueGrowth5y ? `${formatNumber(selectedAsset.revenueGrowth5y)}%` : '—'} />
                  <MiniStat label="Cresc. Lucros 5a" value={selectedAsset.earningsGrowth5y ? `${formatNumber(selectedAsset.earningsGrowth5y)}%` : '—'} />
                  <MiniStat label="Payout" value={selectedAsset.payout ? `${formatNumber(selectedAsset.payout)}%` : '—'} />
                  <MiniStat label="Margem FCL" value={selectedAsset.freeCashFlowMargin ? `${formatNumber(selectedAsset.freeCashFlowMargin)}%` : '—'} />
                </div>
              )}

              {selectedAsset.assetClass === 'FIIs' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <MiniStat label="Tipo de fundo" value={selectedAsset.fiiSubtype ?? 'FII'} />
                  <MiniStat label="Valor patrimonial/cota" value={selectedAsset.patrimonialValuePerShare ? formatBRL(selectedAsset.patrimonialValuePerShare) : '—'} />
                  <MiniStat label="P/VP" value={selectedAsset.pvp ? formatNumber(selectedAsset.pvp) : '—'} />
                  <MiniStat label="Rendimento mensal ref." value={selectedAsset.monthlyDividend ? formatBRL(selectedAsset.monthlyDividend) : '—'} />
                  <MiniStat label="Patrimônio líquido" value={selectedAsset.netEquityMi ? `R$ ${formatNumber(selectedAsset.netEquityMi, 0)} mi` : '—'} />
                  <MiniStat label="Liquidez diária" value={selectedAsset.dailyLiquidityMi ? `R$ ${formatNumber(selectedAsset.dailyLiquidityMi, 1)} mi` : '—'} />
                  <MiniStat label="Taxa adm./gestão" value={selectedAsset.adminFeePct ? `${formatNumber(selectedAsset.adminFeePct)}% a.a.` : '—'} />
                  <MiniStat label="Estados / Ativos" value={`${selectedAsset.statesCount ?? 0} estados · ${selectedAsset.propertiesCount ?? 0} imóveis`} />
                  {selectedAsset.fiiSubtype === 'Tijolo' && (
                    <>
                      <MiniStat label="Vacância física" value={`${formatNumber(selectedAsset.vacancyPhysicalPct ?? 0)}%`} />
                      <MiniStat label="Vacância financeira" value={`${formatNumber(selectedAsset.vacancyFinancialPct ?? 0)}%`} />
                    </>
                  )}
                  {selectedAsset.fiiSubtype === 'Papel' && (
                    <>
                      <MiniStat label="Indexadores/Garantias" value={selectedAsset.creditIndexers ?? '—'} />
                      <MiniStat label="Inadimplência" value={`${formatNumber(selectedAsset.defaultRatePct ?? 0)}%`} />
                    </>
                  )}
                  <MiniStat label="Maior inquilino/devedor" value={`${selectedAsset.topTenantSharePct ?? 0}%`} />
                </div>
              )}

              {(selectedAsset.assetClass === 'Renda Fixa' ||
                selectedAsset.assetClass === 'ETFs' ||
                selectedAsset.assetClass === 'Internacional') && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <MiniStat label="Indexador" value={selectedAsset.indexer ?? 'Índice de mercado'} />
                  <MiniStat label="Taxa ref. / Adm." value={selectedAsset.annualRatePct ? `${formatNumber(selectedAsset.annualRatePct)}% a.a.` : `${formatNumber(selectedAsset.adminFeePct ?? 0)}% a.a.`} />
                  <MiniStat label="Vencimento / Status" value={selectedAsset.maturityDate ?? (selectedAsset.isIntegrated ? 'Fundo aberto' : 'Integração futura')} />
                </div>
              )}

              {selectedAsset.dividendHistory.length > 0 && (
                <div className="pt-3 border-t border-[#E2EFF0] dark:border-[#0E4A54]">
                  <p className="text-xs font-bold text-[#043840] dark:text-[#00D2D6] mb-2">
                    Histórico anual de proventos por ação/cota
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedAsset.dividendHistory.map((d) => (
                      <div key={d.year} className="rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] px-3 py-2 text-xs tabular-nums">
                        <span className="text-[#4E6F75] dark:text-[#9AC9CE]">{d.year}: </span>
                        <strong className="text-[#043840] dark:text-white">{formatBRL(d.amount)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {fichaTab === 'valuation' && (
            <div className="space-y-4">
              <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
                <label className="text-xs font-semibold space-y-1">
                  <span>Retorno mínimo Bazin (% a.a.): {formatNumber(state.valuationSettings.bazinMinYieldPct, 1)}%</span>
                  <input
                    type="range"
                    min={4}
                    max={12}
                    step={0.5}
                    value={state.valuationSettings.bazinMinYieldPct}
                    onChange={(e) =>
                      onUpdateValuationSettings({
                        ...state.valuationSettings,
                        bazinMinYieldPct: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#007E89]"
                  />
                </label>
                <label className="text-xs font-semibold space-y-1">
                  <span>Margem de segurança (%): {formatNumber(state.valuationSettings.safetyMarginPct, 0)}%</span>
                  <input
                    type="range"
                    min={0}
                    max={45}
                    step={5}
                    value={state.valuationSettings.safetyMarginPct}
                    onChange={(e) =>
                      onUpdateValuationSettings({
                        ...state.valuationSettings,
                        safetyMarginPct: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#007E89]"
                  />
                </label>
                <label className="text-xs font-semibold space-y-1">
                  <span>Taxa desconto FCD (%): {formatNumber(state.valuationSettings.dcfDiscountRatePct, 1)}%</span>
                  <input
                    type="range"
                    min={8}
                    max={16}
                    step={0.5}
                    value={state.valuationSettings.dcfDiscountRatePct}
                    onChange={(e) =>
                      onUpdateValuationSettings({
                        ...state.valuationSettings,
                        dcfDiscountRatePct: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#007E89]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <MiniStat label="Preço atual" value={formatBRL(selectedAsset.price)} />
                <MiniStat label="Preço justo estimado" value={selectedValuation.fairPrice ? formatBRL(selectedValuation.fairPrice) : '—'} />
                <MiniStat label="Preço de oportunidade" value={selectedValuation.opportunityPrice ? formatBRL(selectedValuation.opportunityPrice) : '—'} />
                <MiniStat label="Preço máximo aceitável" value={selectedValuation.maxAcceptablePrice ? formatBRL(selectedValuation.maxAcceptablePrice) : '—'} />
                <MiniStat
                  label="Classificação"
                  value={selectedValuation.verdict}
                  sub={
                    selectedValuation.upsidePct !== null
                      ? `Potencial: ${formatPercent(selectedValuation.upsidePct, true)}`
                      : undefined
                  }
                />
              </div>

              <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-3 text-xs shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
                <p><strong>Graham:</strong> {selectedValuation.grahamPrice ? formatBRL(selectedValuation.grahamPrice) : 'N/A'} — {selectedValuation.grahamNote}</p>
                <p><strong>Bazin:</strong> {selectedValuation.bazinCeilingPrice ? formatBRL(selectedValuation.bazinCeilingPrice) : 'N/A'} — {selectedValuation.bazinNote}</p>
                <p><strong>FCD Conservador:</strong> {selectedValuation.dcfPrice ? formatBRL(selectedValuation.dcfPrice) : 'N/A'} — {selectedValuation.dcfNote}</p>
                {selectedValuation.fiiPatrimonialPrice && (
                  <p><strong>Valor Patrimonial FII:</strong> {formatBRL(selectedValuation.fiiPatrimonialPrice)}</p>
                )}
                <div className="pt-2 border-t border-[#E2EFF0] dark:border-[#0E4A54] text-[#4E6F75] dark:text-[#9AC9CE] space-y-1">
                  {selectedValuation.assumptions.map((a, idx) => (
                    <p key={idx}>• {a}</p>
                  ))}
                  {selectedValuation.limitations.map((l, idx) => (
                    <p key={idx}>• {l}</p>
                  ))}
                </div>
              </div>
            </div>
          )}

          {fichaTab === 'editar' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const updated: Asset = {
                  ...selectedAsset,
                  price: Math.max(0.01, Number(editPrice) || selectedAsset.price),
                  lpa: editLpa !== '' ? Number(editLpa) : selectedAsset.lpa,
                  vpa: editVpa !== '' ? Number(editVpa) : selectedAsset.vpa,
                  sustainableDividendPerShare:
                    editSustDiv !== ''
                      ? Number(editSustDiv)
                      : selectedAsset.sustainableDividendPerShare,
                  source: 'Atualizado manualmente pelo usuário',
                  updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
                };
                onUpdateAsset(updated);
                setFichaTab('valuation');
              }}
              className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-4 shadow-[0_2px_10px_rgba(3,61,70,0.04)]"
            >
              <div className="flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6]" />
                <h3 className="font-display text-base font-extrabold text-[#043840] dark:text-white">
                  Atualização manual de cotação e dados
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="text-xs font-semibold space-y-1">
                  <span>Cotação atual (R$)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
                  />
                </label>
                <label className="text-xs font-semibold space-y-1">
                  <span>LPA (R$)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={editLpa}
                    onChange={(e) => setEditLpa(e.target.value)}
                    className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
                  />
                </label>
                <label className="text-xs font-semibold space-y-1">
                  <span>VPA (R$)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={editVpa}
                    onChange={(e) => setEditVpa(e.target.value)}
                    className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
                  />
                </label>
                <label className="text-xs font-semibold space-y-1">
                  <span>Dividendo sustentável (R$/ano)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={editSustDiv}
                    onChange={(e) => setEditSustDiv(e.target.value)}
                    className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="min-h-[48px] sm:min-h-[44px] px-5 py-2 rounded-xl bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-bold"
              >
                Salvar atualização manual
              </button>
            </form>
          )}
        </div>
      )}

      {subTab === 'motor' && (
        <div className="space-y-4">
          <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-4 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#043840] dark:text-white">
                  Motor Inteligente de Priorização de Aportes
                </h2>
                <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                  Pontuação transparente normalizada por setor. Não executa ordens nem obriga compras mensais.
                </p>
              </div>
              <label className="text-xs font-semibold flex items-center gap-2">
                <span>Disponível para aporte (R$):</span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={availableCash}
                  onChange={(e) => setAvailableCash(Math.max(0, Number(e.target.value) || 0))}
                  className="w-28 min-h-[48px] sm:min-h-[40px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums font-bold"
                />
              </label>
            </div>

            {aporteResult.reserveAlert && (
              <div className="rounded-2xl bg-amber-500/15 border border-amber-500/30 p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Prioridade de Organização Financeira</p>
                  <p className="mt-0.5">{aporteResult.reserveAlert}</p>
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#043840] dark:text-white">
                <span>Pesos configuráveis do algoritmo</span>
                <span className="tabular-nums">Soma: {aporteResult.weightSum}%</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {(
                  [
                    ['quality', 'Qualidade'],
                    ['valuation', 'Valuation'],
                    ['portfolioFit', 'Carteira'],
                    ['incomeGrowth', 'Renda/Cresc.'],
                    ['risk', 'Risco'],
                  ] as [keyof PrioritizationWeights, string][]
                ).map(([key, label]) => (
                  <label key={key} className="text-[11px] font-semibold space-y-1">
                    <span>
                      {label}: {state.prioritizationWeights[key]}%
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      step={5}
                      value={state.prioritizationWeights[key]}
                      onChange={(e) =>
                        onUpdateWeights({
                          ...state.prioritizationWeights,
                          [key]: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#007E89]"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {aporteResult.candidates.map((c, idx) => (
              <div
                key={c.asset.ticker}
                className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 space-y-2.5 shadow-[0_2px_10px_rgba(3,61,70,0.04)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-[#D2F5F7] dark:bg-[#084A56] text-[#043840] dark:text-[#00D2D6] font-display font-extrabold text-xs flex items-center justify-center tabular-nums">
                      #{idx + 1}
                    </span>
                    <div>
                      <button
                        type="button"
                        onClick={() => openAssetSheet(c.asset.ticker)}
                        className="min-h-[48px] sm:min-h-[32px] text-left font-display text-base font-extrabold text-[#043840] dark:text-white hover:underline flex items-center"
                      >
                        {c.asset.ticker} — {c.asset.name}
                      </button>
                      <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                        {c.asset.sector} · {c.valuation.verdict} · Peso atual: {formatNumber(c.currentAllocationPct, 1)}%
                      </p>
                    </div>
                  </div>

                  <div className="text-right tabular-nums">
                    <p className="font-display text-xl font-extrabold text-[#007E89] dark:text-[#00D2D6]">
                      {c.totalScore} / 100
                    </p>
                    <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                      Simulação: {c.suggestedShares} un. ({formatBRL(c.suggestedAmount, state.hideValues)})
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 sm:gap-2 text-[11px] text-center tabular-nums">
                  <div className="rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] px-1.5 py-1.5 truncate">
                    Qualid. <strong>{c.breakdown.quality}</strong>
                  </div>
                  <div className="rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] px-1.5 py-1.5 truncate">
                    Valuat. <strong>{c.breakdown.valuation}</strong>
                  </div>
                  <div className="rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] px-1.5 py-1.5 truncate">
                    Carteira <strong>{c.breakdown.portfolioFit}</strong>
                  </div>
                  <div className="rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] px-1.5 py-1.5 truncate">
                    Renda <strong>{c.breakdown.incomeGrowth}</strong>
                  </div>
                  <div className="rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] px-1.5 py-1.5 truncate col-span-2 sm:col-span-1">
                    Risco <strong>{c.breakdown.risk}</strong>
                  </div>
                </div>

                <div className="text-xs text-[#102F38] dark:text-[#E4F5F6] space-y-1">
                  {c.reasons.map((r, i) => (
                    <p key={i}>• {r}</p>
                  ))}
                  {c.warnings.map((w, i) => (
                    <p key={i} className="text-amber-700 dark:text-amber-300 font-semibold">
                      • Alerta: {w}
                    </p>
                  ))}
                </div>
              </div>
            ))}

            <div className="rounded-[20px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 text-xs text-[#102F38] dark:text-[#E4F5F6] shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
              <strong>Alternativa estratégica de caixa:</strong> Caso nenhum ativo esteja abaixo do seu preço de oportunidade ou sua reserva ainda esteja em construção, manter {formatBRL(availableCash, state.hideValues)} em liquidez diária (Tesouro Selic / CDB 100% CDI) preserva poder de compra para momentos melhores.
            </div>
          </div>
        </div>
      )}

      {subTab === 'carteira' && (
        <div className="space-y-4">
          <div className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-4 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#D2F5F7] dark:bg-[#084A56] text-[#007E89] dark:text-[#00D2D6] flex items-center justify-center shrink-0">
                  <Briefcase className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#4E6F75] dark:text-[#9AC9CE]">
                    Patrimônio da carteira
                  </p>
                  <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#043840] dark:text-white tabular-nums mt-0.5">
                    {formatBRL(portfolio.totalMarketValue, state.hideValues)}
                  </p>
                  <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] mt-0.5 tabular-nums">
                    Custo: {formatBRL(portfolio.totalInvested, state.hideValues)} ·{' '}
                    <strong className={portfolio.totalProfitLoss >= 0 ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}>
                      {formatPercent(portfolio.totalReturnPct, true, state.hideValues)}
                    </strong>
                  </p>
                </div>
              </div>
            </div>

            <div className="p-1 rounded-2xl bg-[#E5F3F4] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] flex items-center gap-1">
              {(['resumo', 'ativos', 'proventos'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setCarteiraTab(t)}
                  className={`min-h-[48px] sm:min-h-[36px] flex-1 px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-colors ${
                    carteiraTab === t
                      ? 'bg-[#033D46] text-white dark:bg-[#00B8BD] dark:text-[#022A31] shadow-sm'
                      : 'text-[#4E6F75] dark:text-[#9AC9CE] hover:bg-white/60 dark:hover:bg-[#052E36]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {carteiraTab === 'resumo' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-3.5">
                <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-4 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
                  <h3 className="font-display text-base font-extrabold text-[#043840] dark:text-white">
                    Composição por classe
                  </h3>
                  <AllocationDonut
                    items={portfolio.allocationByClass}
                    centerLabel="B3"
                    hideValues={state.hideValues}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-[20px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
                    <p className="text-[11px] font-bold text-[#4E6F75] dark:text-[#9AC9CE]">
                      Proventos (mês)
                    </p>
                    <p className="font-display text-lg sm:text-xl font-extrabold text-[#043840] dark:text-white tabular-nums mt-1">
                      {formatBRL(portfolio.dividendsCurrentMonth, state.hideValues)}
                    </p>
                  </div>
                  <div className="rounded-[20px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
                    <p className="text-[11px] font-bold text-[#4E6F75] dark:text-[#9AC9CE]">
                      Rentabilidade
                    </p>
                    <p
                      className={`font-display text-lg sm:text-xl font-extrabold tabular-nums mt-1 ${
                        portfolio.totalReturnPct >= 0
                          ? 'text-emerald-600 dark:text-emerald-300'
                          : 'text-rose-600 dark:text-rose-300'
                      }`}
                    >
                      {formatPercent(portfolio.totalReturnPct, true, state.hideValues)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-4 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
                <div>
                  <h3 className="font-display text-base font-extrabold text-[#043840] dark:text-white">
                    Patrimônio vs Aportes Acumulados
                  </h3>
                  <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                    Linha sólida: valor de mercado · Tracejada: capital aportado
                  </p>
                </div>
                <TrendAreaChart
                  points={state.portfolioSnapshots.map((s) => ({
                    label: s.month,
                    value: s.marketValue,
                  }))}
                  secondaryPoints={state.portfolioSnapshots.map((s) => ({
                    label: s.month,
                    value: s.invested,
                  }))}
                  height={130}
                  hideValues={state.hideValues}
                />
                <div className="flex items-center gap-2 pt-2 border-t border-[#E2EFF0] dark:border-[#0E4A54]">
                  <input
                    type="text"
                    value={snapMonth}
                    onChange={(e) => setSnapMonth(e.target.value)}
                    placeholder="Mês (ex: Nov)"
                    className="w-28 min-h-[48px] sm:min-h-[38px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!snapMonth.trim()) return;
                      onAddSnapshot(
                        snapMonth.trim(),
                        Math.round(portfolio.totalMarketValue * 100) / 100,
                        Math.round(portfolio.totalInvested * 100) / 100
                      );
                    }}
                    className="min-h-[48px] sm:min-h-[38px] px-3.5 rounded-xl bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-bold"
                  >
                    Registrar fechamento atual
                  </button>
                </div>
              </div>
            </div>
          )}

          {carteiraTab === 'ativos' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const qty = Number(ptxForm.quantity);
                  const unitPrice = Number(
                    ptxForm.unitPrice ||
                      state.assets.find((a) => a.ticker === ptxForm.ticker)?.price ||
                      0
                  );
                  const costs = Math.max(0, Number(ptxForm.costs) || 0);
                  if (qty <= 0 || unitPrice <= 0) return;
                  const saved = onAddPortfolioTx({
                    ticker: ptxForm.ticker,
                    type: ptxForm.type,
                    quantity: qty,
                    unitPrice,
                    costs,
                    date: ptxForm.date,
                  });
                  if(saved) setPtxForm({ ...ptxForm, quantity: '10', unitPrice: '' });
                }}
                className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-3 h-fit shadow-[0_2px_10px_rgba(3,61,70,0.04)]"
              >
                <h3 className="font-display text-base font-extrabold text-[#043840] dark:text-white">
                  Registrar compra ou venda
                </h3>
                <select
                  value={ptxForm.ticker}
                  onChange={(e) => setPtxForm({ ...ptxForm, ticker: e.target.value })}
                  className="w-full min-h-[48px] sm:min-h-[40px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-semibold"
                >
                  {state.assets.map((a) => (
                    <option key={a.ticker} value={a.ticker}>
                      {a.ticker} — {a.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={ptxForm.type}
                    onChange={(e) =>
                      setPtxForm({ ...ptxForm, type: e.target.value as 'compra' | 'venda' })
                    }
                    className="min-h-[48px] sm:min-h-[40px] px-2.5 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-semibold"
                  >
                    <option value="compra">Compra</option>
                    <option value="venda">Venda</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    placeholder="Quantidade"
                    value={ptxForm.quantity}
                    onChange={(e) => setPtxForm({ ...ptxForm, quantity: e.target.value })}
                    className="min-h-[48px] sm:min-h-[40px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs tabular-nums"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="Preço unit. (R$)"
                    value={ptxForm.unitPrice}
                    onChange={(e) => setPtxForm({ ...ptxForm, unitPrice: e.target.value })}
                    className="min-h-[48px] sm:min-h-[40px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Custos/taxas"
                    value={ptxForm.costs}
                    onChange={(e) => setPtxForm({ ...ptxForm, costs: e.target.value })}
                    className="min-h-[48px] sm:min-h-[40px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs tabular-nums"
                  />
                </div>
                <input
                  type="date"
                  value={ptxForm.date}
                  onChange={(e) => setPtxForm({ ...ptxForm, date: e.target.value })}
                  className="w-full min-h-[48px] sm:min-h-[40px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs"
                />
                <button
                  type="submit"
                  className="w-full min-h-[48px] sm:min-h-[44px] rounded-xl bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-bold"
                >
                  Lançar operação
                </button>
              </form>

              <div className="lg:col-span-2 space-y-2.5">
                {portfolio.positions.map((pos) => (
                  <div
                    key={pos.ticker}
                    className="rounded-[20px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 flex flex-wrap items-center justify-between gap-3 shadow-[0_2px_10px_rgba(3,61,70,0.04)]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-12 h-10 rounded-xl bg-[#D2F5F7] dark:bg-[#084A56] text-[#043840] dark:text-[#00D2D6] font-display text-[11px] font-extrabold flex items-center justify-center shrink-0">
                        {pos.ticker}
                      </span>
                      <div>
                        <button
                          type="button"
                          onClick={() => openAssetSheet(pos.ticker)}
                          className="min-h-[48px] sm:min-h-[28px] flex items-center font-display text-sm font-extrabold text-[#043840] dark:text-white hover:underline"
                        >
                          {pos.ticker}
                        </button>
                        <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] tabular-nums">
                          {pos.quantity} un. · PM {formatBRL(pos.avgPrice, state.hideValues)} · Peso {formatNumber(pos.allocationPct, 1)}%
                          {state.pausedTickers.includes(pos.ticker) ? ' · Pausado' : ''}
                        </p>
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-display text-base font-extrabold text-[#043840] dark:text-white">
                        {formatBRL(pos.currentValue, state.hideValues)}
                      </p>
                      <p
                        className={`text-xs font-bold ${
                          pos.profitLoss >= 0
                            ? 'text-emerald-600 dark:text-emerald-300'
                            : 'text-rose-600 dark:text-rose-300'
                        }`}
                      >
                        {formatBRL(pos.profitLoss, state.hideValues)} ({formatPercent(pos.profitLossPct, true, state.hideValues)})
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {carteiraTab === 'proventos' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = Number(divForm.amount);
                  if (amt <= 0) return;
                  onAddDividend({
                    ticker: divForm.ticker,
                    amount: amt,
                    date: divForm.date,
                    kind: divForm.kind,
                  });
                  setDivForm({ ...divForm, amount: '' });
                }}
                className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-3 h-fit shadow-[0_2px_10px_rgba(3,61,70,0.04)]"
              >
                <h3 className="font-display text-base font-extrabold text-[#043840] dark:text-white">
                  Registrar dividendo / rendimento
                </h3>
                <select
                  value={divForm.ticker}
                  onChange={(e) => setDivForm({ ...divForm, ticker: e.target.value })}
                  className="w-full min-h-[48px] sm:min-h-[40px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-semibold"
                >
                  {state.assets.map((a) => (
                    <option key={a.ticker} value={a.ticker}>
                      {a.ticker}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  required
                  step="0.01"
                  min="0.01"
                  placeholder="Valor líquido recebido (R$)"
                  value={divForm.amount}
                  onChange={(e) => setDivForm({ ...divForm, amount: e.target.value })}
                  className="w-full min-h-[48px] sm:min-h-[40px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs tabular-nums"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={divForm.kind}
                    onChange={(e) =>
                      setDivForm({ ...divForm, kind: e.target.value as DividendRecord['kind'] })
                    }
                    className="min-h-[48px] sm:min-h-[40px] px-2.5 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs"
                  >
                    <option value="Dividendo">Dividendo</option>
                    <option value="JCP">JCP</option>
                    <option value="Rendimento FII">Rendimento FII</option>
                  </select>
                  <input
                    type="date"
                    value={divForm.date}
                    onChange={(e) => setDivForm({ ...divForm, date: e.target.value })}
                    className="min-h-[48px] sm:min-h-[40px] px-2.5 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[48px] sm:min-h-[44px] rounded-xl bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-bold"
                >
                  Adicionar provento
                </button>
              </form>

              <div className="lg:col-span-2 rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
                <h3 className="font-display text-base font-extrabold text-[#043840] dark:text-white mb-3">
                  Proventos recebidos ({formatBRL(portfolio.totalDividends, state.hideValues)})
                </h3>
                <ul className="divide-y divide-[#E2EFF0] dark:divide-[#0E4A54]">
                  {[...state.dividends]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((d) => (
                      <li key={d.id} className="py-2.5 flex items-center justify-between text-xs tabular-nums">
                        <div>
                          <strong className="text-sm text-[#043840] dark:text-white">{d.ticker}</strong>
                          <span className="text-[#4E6F75] dark:text-[#9AC9CE] ml-2">
                            {d.kind} · {d.date}
                          </span>
                        </div>
                        <span className="font-bold text-emerald-700 dark:text-emerald-300 text-sm">
                          {formatBRL(d.amount, state.hideValues)}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'rankings' && (
        <div className="space-y-4">
          <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 space-y-3 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#043840] dark:text-white">
                  Rankings e Preço-Teto
                </h2>
                <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE]">
                  Universo analisado: {state.assets.length} ativos cadastrados neste ambiente (não representa toda a B3).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value as AssetClass | 'Todos')}
                  className="min-h-[48px] sm:min-h-[38px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-semibold"
                >
                  <option value="Todos">Todas as classes</option>
                  <option value="Ações">Ações</option>
                  <option value="FIIs">FIIs</option>
                  <option value="ETFs">ETFs</option>
                  <option value="Renda Fixa">Renda Fixa</option>
                </select>
                <select
                  value={sectorFilter}
                  onChange={(e) => setSectorFilter(e.target.value)}
                  className="min-h-[48px] sm:min-h-[38px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-semibold"
                >
                  <option value="Todos">Todos os setores</option>
                  {sectorsList.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['oportunidade', 'Oportunidades de aporte'],
                  ['desconto', 'Maior desconto estimado'],
                  ['dy', 'Dividendos (DY)'],
                  ['roe', 'ROE'],
                  ['roic', 'ROIC'],
                  ['roce', 'ROCE'],
                  ['pvp', 'Menor P/VP'],
                  ['crescimento', 'Crescimento'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setRankingMetric(id)}
                  className={`min-h-[48px] sm:min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold ${
                    rankingMetric === id
                      ? 'bg-[#033D46] text-white dark:bg-[#00B8BD] dark:text-[#022A31]'
                      : 'bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-[#4E6F75] dark:text-[#9AC9CE]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="md:hidden space-y-2.5">
            {rankedAssets.map(({ asset, val }) => (
              <button
                key={asset.ticker}
                type="button"
                onClick={() => openAssetSheet(asset.ticker)}
                className="w-full rounded-[20px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-3.5 text-left space-y-2 shadow-[0_2px_10px_rgba(3,61,70,0.04)] active:scale-[0.99] transition-transform"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-extrabold text-[#043840] dark:text-white truncate">
                      {asset.ticker} · {asset.name}
                    </p>
                    <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE] truncate">
                      {asset.sector}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-[#007E89] dark:text-[#00D2D6] shrink-0">
                    {val.verdict}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-[11px] tabular-nums pt-1 border-t border-[#E2EFF0] dark:border-[#0E4A54]">
                  <div>
                    <span className="block text-[10px] text-[#4E6F75] dark:text-[#9AC9CE]">Cotação</span>
                    <strong className="text-[#043840] dark:text-white">{formatBRL(asset.price)}</strong>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#4E6F75] dark:text-[#9AC9CE]">Justo</span>
                    <strong className="text-[#043840] dark:text-white">
                      {val.fairPrice ? formatBRL(val.fairPrice) : '—'}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#4E6F75] dark:text-[#9AC9CE]">Margem</span>
                    <strong className="text-[#007E89] dark:text-[#00D2D6]">
                      {val.upsidePct !== null ? formatPercent(val.upsidePct, true) : '—'}
                    </strong>
                  </div>
                  <div className="text-right">
                    <span className="block text-[10px] text-[#4E6F75] dark:text-[#9AC9CE]">DY / ROE</span>
                    <strong className="text-[#043840] dark:text-white">
                      {asset.dy12m ? `${formatNumber(asset.dy12m, 1)}%` : '—'}
                    </strong>
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="hidden md:block rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] overflow-x-auto shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2EFF0] dark:border-[#0E4A54] text-[#4E6F75] dark:text-[#9AC9CE]">
                  <th className="py-3 px-4">Ativo</th>
                  <th className="py-3 px-3 text-right">Cotação</th>
                  <th className="py-3 px-3 text-right">Preço Justo</th>
                  <th className="py-3 px-3 text-right">Desconto</th>
                  <th className="py-3 px-3 text-right">DY</th>
                  <th className="py-3 px-3 text-right">P/VP</th>
                  <th className="py-3 px-3 text-right">ROE</th>
                  <th className="py-3 px-4">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2EFF0] dark:divide-[#0E4A54] tabular-nums">
                {rankedAssets.map(({ asset, val }) => (
                  <tr
                    key={asset.ticker}
                    onClick={() => openAssetSheet(asset.ticker)}
                    className="hover:bg-[#EEF6F7] dark:hover:bg-[#074752] cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <strong className="text-[#043840] dark:text-white">{asset.ticker}</strong>
                      <span className="block text-[11px] text-[#4E6F75] dark:text-[#9AC9CE]">
                        {asset.sector}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-semibold">{formatBRL(asset.price)}</td>
                    <td className="py-3 px-3 text-right">{val.fairPrice ? formatBRL(val.fairPrice) : '—'}</td>
                    <td className="py-3 px-3 text-right font-semibold">
                      {val.upsidePct !== null ? formatPercent(val.upsidePct, true) : '—'}
                    </td>
                    <td className="py-3 px-3 text-right">{asset.dy12m ? `${formatNumber(asset.dy12m)}%` : '—'}</td>
                    <td className="py-3 px-3 text-right">{asset.pvp ? formatNumber(asset.pvp) : '—'}</td>
                    <td className="py-3 px-3 text-right">{asset.roe ? `${formatNumber(asset.roe)}%` : '—'}</td>
                    <td className="py-3 px-4 font-bold text-[#007E89] dark:text-[#00D2D6]">
                      {val.verdict}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'estrategias' && (
        <StrategiesPanel
          hideValues={state.hideValues}
          onOpenCalculator={(c) => {
            setCalcTarget(c);
            onChangeSubTab('calculadoras');
          }}
        />
      )}

      {subTab === 'calculadoras' && (
        <CalculatorsPanel initialCalc={calcTarget} hideValues={state.hideValues} />
      )}
    </div>
  );
};

const MiniStat: React.FC<{ label: string; value: string; sub?: string }> = ({
  label,
  value,
  sub,
}) => (
  <div className="rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] p-3">
    <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE] truncate">{label}</p>
    <p className="font-display text-sm font-extrabold text-[#043840] dark:text-white mt-0.5 tabular-nums truncate">
      {value}
    </p>
    {sub && (
      <p className="text-[11px] text-[#007E89] dark:text-[#00D2D6] mt-0.5 tabular-nums">{sub}</p>
    )}
  </div>
);
