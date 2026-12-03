import { CorporateActionForm } from './CorporateActionForm';
import { replayPortfolioLedger, type TickerCorporateAction } from '../utils/portfolioLedger';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Banknote,
  BarChart3,
  Briefcase,
  Calculator,
  ChevronRight,
  Compass,
  Crosshair,
  Flag,
  Heart,
  type LucideIcon,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Zap,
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
  calcDiscountedEquityCashFlow,
  computeMonthlyCashflow,
  computePortfolioSummary,
  evaluateAssetValuation,
  formatBRL,
  formatNumber,
  formatPercent,
  scoreAssetsForAporte,
} from '../utils/finance';
import { CalculatorsPanel, CalculatorId } from './CalculatorsPanel';
import { AllocationDonut, NILO_CHART_COLORS, TrendAreaChart } from './Charts';
import { useOnlineStatus } from './PWAInstallButton';
import { StrategiesPanel } from './StrategiesPanel';
import { RendaVariavelView } from './RendaVariavelView';
import type { B3CatalogEntry } from '../data/b3Catalog';
import { MARKET_QUOTES_ENABLED, searchB3Catalog } from '../services/cloud';
import { AvatarPortrait } from './AvatarPortrait';
import { useToast } from './ui/Toast';

function ManualEquityDcf({ hideValues }: { hideValues: boolean }) {
  const [flows, setFlows] = useState(['', '', '', '', '']);
  const [discount, setDiscount] = useState('');
  const [growth, setGrowth] = useState('');
  const values = [...flows, discount, growth];
  const complete = values.every(v => v.trim() !== '' && Number.isFinite(Number(v)));
  const result = complete ? calcDiscountedEquityCashFlow(flows.map(Number), Number(discount), Number(growth)) : null;
  return <section className="rounded-[16px] bg-superficie border border-divisor p-4 space-y-3">
    <h3 className="font-bold text-texto">FCD manual — fluxo de caixa ao acionista</h3>
    <p className="text-sm text-texto-secundario">Informe projeções anuais de caixa livre por ação, após dívida e reinvestimentos. Não utilize lucro contábil como substituto. Simulação educativa, não cotação de mercado.</p>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {flows.map((flow, i) => <label key={i} className="text-sm text-texto">Ano {i+1} — R$ por ação
        <input type="number" step="any" value={flow} onChange={e => setFlows(prev => prev.map((v,j)=>j===i?e.target.value:v))} className="block w-full min-h-[44px] rounded-xl border border-divisor bg-fundo px-3"/>
      </label>)}
      <label className="text-sm text-texto">Custo de capital próprio (% a.a.)
        <input type="number" step="any" value={discount} onChange={e=>setDiscount(e.target.value)} className="block w-full min-h-[44px] rounded-xl border border-divisor bg-fundo px-3"/>
      </label>
      <label className="text-sm text-texto">Crescimento terminal (% a.a.)
        <input type="number" step="any" value={growth} onChange={e=>setGrowth(e.target.value)} className="block w-full min-h-[44px] rounded-xl border border-divisor bg-fundo px-3"/>
      </label>
    </div>
    {result ? <div className="space-y-1 text-sm text-texto" aria-live="polite">
      <p>Fluxos descontados: {formatBRL(result.presentValueFlows,hideValues)}</p>
      <p>Valor terminal descontado: {formatBRL(result.presentValueTerminal,hideValues)}</p>
      <p className="font-bold">Valor estimado por ação: {formatBRL(result.price,hideValues)}</p>
      <p>Resultado independente de Bazin e Graham; não utilizado automaticamente no ranking.</p>
    </div> : <p className="text-sm text-texto-secundario" aria-live="polite">{complete ? 'Premissas inválidas: o último fluxo deve ser positivo, a taxa de desconto positiva e superior ao crescimento terminal, que deve superar −100%.' : 'Preencha todos os campos para calcular.'}</p>}
  </section>;
}

export type InvestirSubTab =
  | 'hub'
  | 'buscar'
  | 'ficha'
  | 'carteira'
  | 'motor'
  | 'rankings'
  | 'estrategias'
  | 'calculadoras'
  | 'ferramentas'
  | 'renda_variavel';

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
  onAddPortfolioTx: (tx: Omit<PortfolioTransaction, 'id'>) => void;
  onAddCorporateAction: (event: TickerCorporateAction) => void;
  onAddDividend: (d: Omit<DividendRecord, 'id'>) => void;
  onAddSnapshot: (month: string, marketValue: number, invested: number) => void;
  onUpdateValuationSettings: (s: ValuationSettings) => void;
  onUpdateWeights: (w: PrioritizationWeights) => void;
  onSaveAllocationTargets: (targets: Record<string, number>) => void;
  quotesSyncing?: boolean;
  lastQuotesSyncAt?: string | null;
  onRefreshQuotes?: () => void;
  onImportLiveTicker?: (ticker: string) => Promise<boolean>;
}

const SignedPercentBadge: React.FC<{
  value: number;
  hideValues?: boolean;
  className?: string;
}> = ({ value, hideValues = false, className = 'text-xs font-bold' }) => {
  const isPositive = value >= 0;
  const formatted = formatPercent(value, true, hideValues).replace(/^-/, '−');
  return (
    <span
      className={`inline-flex items-center gap-0.5 nilo-numero ${
        isPositive ? 'text-positivo' : 'text-negativo'
      } ${className}`}
    >
      {isPositive ? (
        <ArrowUp size={12} aria-hidden="true" className="shrink-0" />
      ) : (
        <ArrowDown size={12} aria-hidden="true" className="shrink-0" />
      )}
      <span>{formatted}</span>
    </span>
  );
};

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
  onAddCorporateAction,
  onAddDividend,
  onAddSnapshot,
  onUpdateValuationSettings,
  onUpdateWeights,
  onSaveAllocationTargets,
  quotesSyncing = false,
  lastQuotesSyncAt = null,
  onRefreshQuotes,
  onImportLiveTicker,
}) => {
  const toast = useToast();
  const online = useOnlineStatus();
  const [importingTicker, setImportingTicker] = useState(false);
  const [importError, setImportError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<AssetClass | 'Todos'>('Todos');
  const [sectorFilter, setSectorFilter] = useState<string>('Todos');
  const [catalogItems, setCatalogItems] = useState<B3CatalogEntry[]>([]);
  const [catalogPage, setCatalogPage] = useState(1);
  const [catalogHasMore, setCatalogHasMore] = useState(false);
  const [catalogTotal, setCatalogTotal] = useState(0);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogSource, setCatalogSource] = useState('');

  const [fichaTab, setFichaTab] = useState<'resumo' | 'fundamentos' | 'valuation' | 'editar'>('resumo');
  const [carteiraTab, setCarteiraTab] = useState<'resumo' | 'ativos' | 'proventos'>('resumo');
  const [rankingMetric, setRankingMetric] = useState<
    'desconto' | 'oportunidade' | 'dy' | 'roe' | 'roic' | 'roce' | 'pvp' | 'crescimento'
  >('oportunidade');

  const [availableCash, setAvailableCash] = useState(0);
  const [useAllocationTargets, setUseAllocationTargets] = useState(Boolean(Object.keys(state.allocationTargets ?? {}).length));
  const [allocationTargets, setAllocationTargets] = useState<Record<string, number>>({...state.allocationTargets});
  const [targetTicker, setTargetTicker] = useState('');
  const [calcTarget, setCalcTarget] = useState<CalculatorId>('juros_compostos');
  
  const [isSubmittingPtx, setIsSubmittingPtx] = useState(false);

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
        state.dividends, undefined, state.corporateActions
      ),
    [state.assets, state.portfolioTransactions, state.dividends, state.corporateActions]
  );

  const selectedAsset =
    state.assets.find((a) => a.ticker === selectedTicker) ?? state.assets[0];
  const selectedValuation = useMemo(
    () => (selectedAsset ? evaluateAssetValuation(selectedAsset, state.valuationSettings) : null),
    [selectedAsset, state.valuationSettings]
  );

  const [editPrice, setEditPrice] = useState<string>('');
  const [editLpa, setEditLpa] = useState<string>('');
  const [editVpa, setEditVpa] = useState<string>('');
  const [editSustDiv, setEditSustDiv] = useState<string>('');

  useEffect(() => {
    if (!selectedAsset) return;
    setEditPrice(String(selectedAsset.price));
    setEditLpa(selectedAsset.lpa !== undefined ? String(selectedAsset.lpa) : '');
    setEditVpa(selectedAsset.vpa !== undefined ? String(selectedAsset.vpa) : '');
    setEditSustDiv(
      selectedAsset.sustainableDividendPerShare !== undefined
        ? String(selectedAsset.sustainableDividendPerShare)
        : ''
    );
  }, [selectedAsset]);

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
        cashflow.emergencyMonths,
        useAllocationTargets ? allocationTargets : undefined
      ),
    [
      state.assets,
      portfolio.positions,
      state.pausedTickers,
      state.prioritizationWeights,
      state.valuationSettings,
      availableCash,
      cashflow.emergencyMonths,
      useAllocationTargets,
      allocationTargets,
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

  const effectiveSubTab: InvestirSubTab =
    subTab === 'ferramentas' ? 'buscar' : subTab;

  useEffect(() => {
    if (effectiveSubTab !== 'buscar') return;
    if (!MARKET_QUOTES_ENABLED || !online) {
      setCatalogItems([]);
      setCatalogHasMore(false);
      setCatalogTotal(0);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setCatalogLoading(true);
      const res = await searchB3Catalog({
        query: searchQuery,
        assetClass: classFilter,
        sector: sectorFilter,
        page: 1,
        limit: 18,
      });
      if (cancelled) return;
      setCatalogLoading(false);
      if (res.ok) {
        setCatalogItems(res.items);
        setCatalogPage(1);
        setCatalogHasMore(res.hasMore);
        setCatalogTotal(res.total);
        setCatalogSource(res.source);
      } else {
        setCatalogItems([]);
        setCatalogHasMore(false);
        setCatalogTotal(0);
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [effectiveSubTab, searchQuery, classFilter, sectorFilter, online]);

  const handleLoadMoreCatalog = async () => {
    if (catalogLoading || !catalogHasMore || !online) return;
    const nextPage = catalogPage + 1;
    setCatalogLoading(true);
    const res = await searchB3Catalog({
      query: searchQuery,
      assetClass: classFilter,
      sector: sectorFilter,
      page: nextPage,
      limit: 18,
    });
    setCatalogLoading(false);
    if (res.ok) {
      setCatalogItems((prev) => {
        const seen = new Set(prev.map((i) => i.ticker));
        return [...prev, ...res.items.filter((i) => !seen.has(i.ticker))];
      });
      setCatalogPage(nextPage);
      setCatalogHasMore(res.hasMore);
      setCatalogTotal(res.total);
    }
  };

  const remoteCatalogSuggestions = useMemo(() => {
    const localTickers = new Set(state.assets.map((a) => a.ticker));
    return catalogItems.filter((item) => !localTickers.has(item.ticker));
  }, [catalogItems, state.assets]);

  const isFerramentasTab =
    effectiveSubTab === 'buscar' ||
    effectiveSubTab === 'ficha' ||
    effectiveSubTab === 'motor' ||
    effectiveSubTab === 'estrategias' ||
    effectiveSubTab === 'calculadoras';

  const navButtons: {
    id: InvestirSubTab;
    label: string;
    Icon: LucideIcon;
    active: boolean;
  }[] = [
    { id: 'hub', label: 'Central', Icon: Compass, active: effectiveSubTab === 'hub' },
    { id: 'carteira', label: 'Carteira', Icon: Briefcase, active: effectiveSubTab === 'carteira' },
    { id: 'renda_variavel', label: 'Renda Variável', Icon: TrendingUp, active: effectiveSubTab === 'renda_variavel' },
    { id: 'buscar', label: 'Ferramentas', Icon: Calculator, active: isFerramentasTab },
    { id: 'rankings', label: 'Rankings', Icon: BarChart3, active: effectiveSubTab === 'rankings' },
  ];

  const toolButtons: {
    id: InvestirSubTab;
    label: string;
    Icon: LucideIcon;
  }[] = [
    { id: 'buscar', label: 'Buscar ativos', Icon: Search },
    { id: 'motor', label: 'Motor de Aportes', Icon: Sparkles },
    { id: 'estrategias', label: 'Estratégias', Icon: TrendingUp },
    { id: 'calculadoras', label: 'Calculadoras', Icon: Calculator },
  ];

  const investirGrid: {
    label: string;
    Icon: LucideIcon;
    accentGold?: boolean;
    onClick: () => void;
  }[] = [
    {
      label: 'Mercado',
      Icon: TrendingUp,
      accentGold: true,
      onClick: () => onChangeSubTab('buscar'),
    },
    {
      label: 'Carteira',
      Icon: Briefcase,
      onClick: () => {
        setCarteiraTab('resumo');
        onChangeSubTab('carteira');
      },
    },
    {
      label: 'Proventos',
      Icon: Banknote,
      accentGold: true,
      onClick: () => {
        setCarteiraTab('proventos');
        onChangeSubTab('carteira');
      },
    },
    {
      label: 'Análise Nilo',
      Icon: Sparkles,
      accentGold: true,
      onClick: () => onChangeSubTab('rankings'),
    },
    {
      label: 'Raio-X',
      Icon: Search,
      onClick: () => openAssetSheet(selectedTicker),
    },
    {
      label: 'Radar',
      Icon: Crosshair,
      onClick: () =>
        document.getElementById('radar-nilo')?.scrollIntoView({ behavior: 'smooth' }),
    },
    {
      label: 'Fusion',
      Icon: Zap,
      accentGold: true,
      onClick: () => onChangeSubTab('motor'),
    },
    {
      label: 'Aportes',
      Icon: BarChart3,
      accentGold: true,
      onClick: () => onChangeSubTab('renda_variavel'),
    },
    {
      label: 'Estratégias',
      Icon: Flag,
      onClick: () => onChangeSubTab('estrategias'),
    },
  ];

  const cardSurface = 'rounded-[16px] bg-superficie border border-divisor p-5';
  const inputSurface =
    'min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-xs text-texto placeholder:text-texto-secundario focus:outline-none focus:ring-2 focus:ring-acao';
  const isReturnPositive = portfolio.totalReturnPct >= 0;
  const isProfitPositive = portfolio.totalProfitLoss >= 0;

  return (
    <div className="w-full max-w-[1120px] mx-auto space-y-4">
      {effectiveSubTab === 'hub' && (
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-texto leading-tight">
              Investir
            </h1>
            <p className="text-[13px] text-texto-secundario">
              Construa seu patrimônio com estratégia, análise e o apoio do Nilo.
            </p>
          </div>

          {onRefreshQuotes && (
            <button
              type="button"
              disabled={!MARKET_QUOTES_ENABLED || !online || quotesSyncing}
              onClick={onRefreshQuotes}
              className="nilo-botao min-h-[44px] px-4 py-1.5 rounded-full bg-superficie border border-divisor text-[12px] font-semibold text-petroleo inline-flex items-center gap-1.5 hover:border-acao/50 disabled:opacity-65 transition-colors"
              title={
                !online
                  ? 'Sem conexão — usando última cotação salva'
                  : !MARKET_QUOTES_ENABLED
                  ? 'Cotações online desativadas no ambiente'
                  : 'Atualizar cotações B3 com cache local'
              }
            >
              <RefreshCw
                size={16}
                className={`text-acao shrink-0 ${quotesSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {!online
                  ? 'Sem conexão'
                  : !MARKET_QUOTES_ENABLED
                  ? 'B3 · Local'
                  : quotesSyncing
                  ? 'Atualizando B3...'
                  : lastQuotesSyncAt
                  ? `B3 · ${lastQuotesSyncAt}`
                  : 'Atualizar B3'}
              </span>
            </button>
          )}
        </header>
      )}

      {/* SegmentedTabs roláveis com altura 44px */}
      <div
        role="tablist"
        aria-label="Seções de Investir"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1"
      >
        {navButtons.map(({ id, label, Icon, active }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChangeSubTab(id)}
            className={`nilo-botao min-h-[44px] h-11 px-4 rounded-xl text-[13px] font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao ${
              active
                ? 'bg-petroleo text-white'
                : 'bg-superficie-suave text-texto hover:bg-divisor'
            }`}
          >
            <Icon size={20} strokeWidth={1.9} className="shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Sub-barra de Ferramentas (quando na aba Ferramentas) */}
      {isFerramentasTab && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {toolButtons.map(({ id, label, Icon }) => {
            const active =
              effectiveSubTab === id || (effectiveSubTab === 'ficha' && id === 'buscar');
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeSubTab(id)}
                className={`nilo-botao min-h-[44px] h-11 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-petroleo text-white'
                    : 'bg-superficie-suave text-texto hover:bg-divisor'
                }`}
              >
                <Icon size={16} strokeWidth={1.9} className="shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      )}

      {effectiveSubTab === 'hub' && (
        <div className="space-y-4">
          {/* Cartão de resumo em petróleo (#03454F) */}
          <button
            type="button"
            onClick={() => onChangeSubTab('carteira')}
            className="nilo-botao w-full rounded-[16px] bg-petroleo text-white p-5 text-left border border-petroleo-medio focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dourado"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[13px] font-medium text-white/85">
                <TrendingUp size={20} strokeWidth={1.9} className="text-dourado" aria-hidden="true" />
                <span>{portfolio.missingQuoteTickers.length > 0 ? 'Patrimônio estimado (sem cotação)' : 'Patrimônio investido'}</span>
              </div>
              <ChevronRight size={20} className="text-white/80" aria-hidden="true" />
            </div>
            <p className="mt-2 text-[30px] sm:text-[34px] font-bold tracking-tight text-white nilo-numero leading-tight">
              {portfolio.missingQuoteTickers.length > 0 ? '≈ ' : ''}{formatBRL(portfolio.totalMarketValue, state.hideValues)}
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-[12px] font-semibold text-white nilo-numero">
              {isReturnPositive ? (
                <TrendingUp size={14} aria-hidden="true" />
              ) : (
                <TrendingDown size={14} aria-hidden="true" />
              )}
              <span>
                {formatPercent(portfolio.totalReturnPct, true, state.hideValues).replace(/^-/, '−')}{' '}
                sobre custo das posições
              </span>
            </div>
          </button>

          {/* Grade 3x3 Investir */}
          <div className="grid grid-cols-3 gap-2.5">
            {investirGrid.map(({ label, Icon, accentGold, onClick }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                className="nilo-cartao nilo-botao p-3 flex flex-col items-center justify-center gap-2 min-h-[88px] hover:border-acao/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
              >
                <Icon
                  size={24}
                  strokeWidth={1.9}
                  aria-hidden="true"
                  className={accentGold ? 'text-dourado-texto' : 'text-petroleo'}
                />
                <span className="text-[11.5px] font-semibold text-texto text-center leading-tight line-clamp-1">
                  {label}
                </span>
              </button>
            ))}
          </div>

          {/* Card Radar Nilo */}
          <button
            type="button"
            onClick={() => onChangeSubTab('buscar')}
            className="nilo-cartao nilo-botao w-full p-4 flex items-center justify-between gap-3 text-left hover:border-acao/40"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-superficie-suave border border-borda-sutil flex items-center justify-center text-acao shrink-0">
                <Crosshair size={22} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-texto">Radar Nilo</p>
                <p className="text-[12px] text-texto-secundario truncate">
                  {radarAssets.length} oportunidades monitoradas no seu perfil.
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-texto-secundario shrink-0" aria-hidden="true" />
          </button>

          <div id="radar-nilo" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Oportunidades do Radar */}
            <div className={`${cardSurface} space-y-2`}>
              <button
                type="button"
                onClick={() => onChangeSubTab('buscar')}
                className="w-full flex items-center justify-between min-h-[44px]"
              >
                <div className="flex items-center gap-2.5">
                  <Crosshair size={22} strokeWidth={1.9} className="text-acao" aria-hidden="true" />
                  <h2 className="font-display text-base font-bold text-texto">
                    Oportunidades do Radar
                  </h2>
                </div>
                <ChevronRight size={18} className="text-texto-secundario" aria-hidden="true" />
              </button>

              <ul className="divide-y divide-borda-sutil">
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
                          <span className="w-11 h-11 rounded-full bg-petroleo text-white font-display text-[11px] font-bold flex items-center justify-center shrink-0">
                            {a.ticker}
                          </span>
                          <div className="min-w-0">
                            <p className="font-display text-sm font-bold text-texto truncate">
                              {a.name}
                            </p>
                            <p className="text-xs text-texto-secundario truncate">
                              {val.verdict} · {a.assetClass}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 nilo-numero">
                          <div className="text-right">
                            <p className="text-sm font-bold text-texto">
                              {formatBRL(a.price)}
                            </p>
                            <SignedPercentBadge value={a.dayChangePct} />
                          </div>
                          <ChevronRight size={16} className="text-texto-secundario" aria-hidden="true" />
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
                className="nilo-cartao nilo-botao w-full p-5 text-left hover:border-acao/50"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-full bg-superficie-suave text-acao flex items-center justify-center shrink-0">
                      <TrendingUp size={24} strokeWidth={1.9} aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs text-acao font-bold">
                        Central Educacional
                      </p>
                      <h2 className="font-display text-lg font-bold text-texto mt-0.5">
                        Estratégias de Investimento
                      </h2>
                      <p className="text-xs text-texto-secundario mt-0.5">
                        Monte, simule e otimize seus aportes por objetivo.
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-texto-secundario shrink-0" aria-hidden="true" />
                </div>
              </button>

              <div className={cardSurface}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Heart size={20} strokeWidth={1.9} className="text-acao" aria-hidden="true" />
                    <h3 className="font-display text-base font-bold text-texto">
                      Favoritos ({favoriteAssets.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeSubTab('motor')}
                    className="min-h-[44px] px-2 text-xs font-bold text-acao hover:underline inline-flex items-center"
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
                      className="nilo-botao min-h-[44px] px-3.5 py-1.5 rounded-full bg-superficie-suave text-xs font-bold text-texto hover:bg-divisor transition-colors nilo-numero"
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

      {effectiveSubTab === 'buscar' && (
        <div className="space-y-4">
          <div className="rounded-[16px] bg-superficie border border-divisor p-4 space-y-3">
            <div className="flex flex-wrap gap-2.5">
              <div className="relative flex-1 min-w-0 w-full sm:w-auto sm:min-w-[220px]">
                <Search
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-texto-secundario"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  placeholder="Buscar por ticker, empresa ou setor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full pl-10 pr-3 text-sm ${inputSurface}`}
                />
              </div>
              <select
                value={sectorFilter}
                onChange={(e) => setSectorFilter(e.target.value)}
                aria-label="Filtrar por setor"
                className={`flex-1 sm:flex-initial font-semibold ${inputSurface}`}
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
                className="nilo-botao min-h-[44px] flex-1 sm:flex-initial justify-center px-4 rounded-xl bg-petroleo text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus size={18} aria-hidden="true" />
                <span>Cadastrar ativo manual</span>
              </button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              {(
                [
                  'Todos',
                  'Ações',
                  'Units',
                  'FIIs',
                  'FIAGROs',
                  'ETFs',
                  'BDRs',
                  'Renda Fixa',
                  'Internacional',
                ] as const
              ).map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setClassFilter(cls)}
                  className={`nilo-botao min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                    classFilter === cls
                      ? 'bg-petroleo text-white'
                      : 'bg-superficie-suave text-texto hover:bg-divisor'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>

            <p className="text-[11px] text-texto-secundario">
              Transparência de dados: cotações B3 têm atraso (~15 min) com cache offline local. Fundamentos e ativos manuais são editáveis na aba Atualizar.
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
                  sectorNote:
                    'Verifique e atualize os dados periódicos conforme balanços oficiais da CVM/RI.',
                });
                toast.success('Ativo adicionado.', `${ticker} salvo na sua base local.`);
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
              className="rounded-[16px] bg-superficie border border-divisor p-4 grid grid-cols-2 sm:grid-cols-4 gap-3"
            >
              <input
                type="text"
                required
                placeholder="Ticker (ex.: PETR4)"
                value={newAssetDraft.ticker}
                onChange={(e) => setNewAssetDraft({ ...newAssetDraft, ticker: e.target.value })}
                className={inputSurface}
              />
              <input
                type="text"
                required
                placeholder="Nome da empresa/ativo"
                value={newAssetDraft.name}
                onChange={(e) => setNewAssetDraft({ ...newAssetDraft, name: e.target.value })}
                className={inputSurface}
              />
              <select
                value={newAssetDraft.assetClass}
                onChange={(e) =>
                  setNewAssetDraft({ ...newAssetDraft, assetClass: e.target.value as AssetClass })
                }
                className={inputSurface}
              >
                <option value="Ações">Ações</option>
                <option value="Units">Units</option>
                <option value="FIIs">FIIs</option>
                <option value="FIAGROs">FIAGROs</option>
                <option value="ETFs">ETFs</option>
                <option value="BDRs">BDRs</option>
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
                className={`${inputSurface} nilo-numero`}
              />
              <input
                type="number"
                step="0.01"
                placeholder="DY 12m % (opcional)"
                value={newAssetDraft.dy12m}
                onChange={(e) => setNewAssetDraft({ ...newAssetDraft, dy12m: e.target.value })}
                className={`${inputSurface} nilo-numero`}
              />
              <input
                type="number"
                step="0.01"
                placeholder="LPA (opcional)"
                value={newAssetDraft.lpa}
                onChange={(e) => setNewAssetDraft({ ...newAssetDraft, lpa: e.target.value })}
                className={`${inputSurface} nilo-numero`}
              />
              <input
                type="number"
                step="0.01"
                placeholder="VPA (opcional)"
                value={newAssetDraft.vpa}
                onChange={(e) => setNewAssetDraft({ ...newAssetDraft, vpa: e.target.value })}
                className={`${inputSurface} nilo-numero`}
              />
              <button
                type="submit"
                className="nilo-botao min-h-[44px] px-4 rounded-xl bg-petroleo text-white text-xs font-bold"
              >
                Salvar ativo
              </button>
            </form>
          )}

          {filteredAssets.length === 0 && remoteCatalogSuggestions.length === 0 && !catalogLoading ? (
            <div className={`${cardSurface} flex flex-col items-center gap-3 text-center py-8`}>
              <AvatarPortrait
                mood="focado"
                size={52}
                alt="Nilo focado na busca"
              />
              <div className="space-y-1">
                <p className="text-sm font-bold text-texto">
                  Nenhum ativo encontrado para os filtros atuais
                </p>
                <p className="text-xs text-texto-secundario">
                  Ajuste o termo buscado, pesquise o ticker B3 ou limpe os filtros de classe e setor.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setClassFilter('Todos');
                  setSectorFilter('Todos');
                }}
                className="nilo-botao min-h-[44px] px-4 rounded-full bg-superficie-suave text-petroleo text-xs font-bold"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <>
              {filteredAssets.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {filteredAssets.map((a) => {
                    const val = evaluateAssetValuation(a, state.valuationSettings);
                    return (
                      <button
                        key={a.ticker}
                        type="button"
                        onClick={() => openAssetSheet(a.ticker)}
                        className="nilo-cartao nilo-botao min-h-[72px] p-3.5 text-left hover:border-acao/50 transition-colors flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-12 h-11 rounded-xl bg-superficie-suave text-petroleo font-display text-[11px] font-bold flex items-center justify-center shrink-0">
                            {a.ticker}
                          </span>
                          <div className="min-w-0">
                            <p className="font-display text-sm font-bold text-texto truncate">
                              {a.name}
                            </p>
                            <p className="text-[11px] text-texto-secundario truncate">
                              {a.assetClass} · {a.sector}
                            </p>
                            <p className="text-[11px] font-bold text-acao mt-0.5 truncate">
                              {val.verdict}
                              {a.dy12m ? ` · DY ${formatNumber(a.dy12m)}%` : ''}
                              {a.pvp ? ` · P/VP ${formatNumber(a.pvp)}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0 nilo-numero">
                          <p className="font-display text-sm font-bold text-texto">
                            {formatBRL(a.price)}
                          </p>
                          <SignedPercentBadge value={a.dayChangePct} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {(remoteCatalogSuggestions.length > 0 || catalogLoading) && (
                <div className="rounded-[16px] bg-superficie border border-divisor p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-petroleo">
                        Catálogo Dinâmico B3 ({catalogTotal > 0 ? `${catalogTotal} ativos` : 'Pesquisa'})
                      </h3>
                      <p className="text-[11px] text-texto-secundario">
                        Toque em um ticker para consultar a cotação com atraso (~15 min) e abrir a ficha do ativo.
                        {catalogSource ? ` · ${catalogSource}` : ''}
                      </p>
                    </div>
                    {catalogLoading && (
                      <span className="text-[11px] font-semibold text-acao inline-flex items-center gap-1">
                        <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                        Consultando B3...
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                    {remoteCatalogSuggestions.map((item) => (
                      <button
                        key={item.ticker}
                        type="button"
                        disabled={importingTicker || !online}
                        onClick={async () => {
                          if (!onImportLiveTicker) return;
                          setImportError('');
                          setImportingTicker(true);
                          const ok = await onImportLiveTicker(item.ticker);
                          setImportingTicker(false);
                          if (ok) {
                            setFichaTab('resumo');
                            onChangeSubTab('ficha');
                          } else {
                            const msg = `Cotação indisponível no momento para ${item.ticker}. Tente novamente ou cadastre manualmente.`;
                            setImportError(msg);
                            toast.error('Cotação indisponível.', msg);
                          }
                        }}
                        className="nilo-botao min-h-[64px] rounded-xl bg-fundo border border-divisor p-3 text-left hover:border-acao/50 transition-colors flex items-center justify-between gap-2.5 disabled:opacity-60"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-12 h-10 rounded-lg bg-superficie-suave text-petroleo font-display text-[11px] font-bold flex items-center justify-center shrink-0">
                            {item.ticker}
                          </span>
                          <div className="min-w-0">
                            <p className="font-display text-xs font-bold text-texto truncate">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-texto-secundario truncate">
                              {item.assetClass} · {item.sector}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-acao shrink-0">
                          Consultar
                        </span>
                      </button>
                    ))}
                  </div>

                  {catalogHasMore && (
                    <div className="flex justify-center pt-1">
                      <button
                        type="button"
                        disabled={catalogLoading}
                        onClick={() => void handleLoadMoreCatalog()}
                        className="nilo-botao min-h-[44px] px-5 rounded-full bg-superficie-suave border border-borda-sutil text-petroleo text-xs font-bold hover:bg-divisor disabled:opacity-60"
                      >
                        {catalogLoading ? 'Carregando...' : 'Carregar mais ativos B3'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {onImportLiveTicker &&
            /^[A-Z]{4}\d{1,2}[A-Z]?$/.test(searchQuery.trim().toUpperCase()) &&
            !state.assets.some((a) => a.ticker === searchQuery.trim().toUpperCase()) && (
              <div className="rounded-[16px] bg-superficie border border-divisor p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-texto">
                    Ativo {searchQuery.trim().toUpperCase()} não está na lista local
                  </p>
                  <p className="text-[11px] text-texto-secundario">
                    {!online
                      ? 'Sem conexão com a internet. Use "Cadastrar ativo manual" acima.'
                      : !MARKET_QUOTES_ENABLED
                      ? 'Consulta automática B3 desativada neste ambiente. Use "Cadastrar ativo manual" acima.'
                      : 'Toque ao lado para buscar cotação com atraso (~15 min) e variação da B3 com cache local.'}
                  </p>
                  {importError && (
                    <div className="flex items-center gap-2 pt-1">
                      <AvatarPortrait mood="surpreso" size={32} alt="Nilo surpreso" />
                      <p className="text-[11px] text-negativo font-semibold inline-flex items-center gap-1">
                        <AlertCircle size={14} aria-hidden="true" />
                        <span>{importError}</span>
                      </p>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!MARKET_QUOTES_ENABLED || !online || importingTicker}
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
                  className="nilo-botao min-h-[44px] px-4 py-2 rounded-xl bg-petroleo text-white text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-60 transition-opacity shrink-0"
                >
                  <RefreshCw
                    size={16}
                    className={importingTicker ? 'animate-spin' : ''}
                    aria-hidden="true"
                  />
                  <span>
                    {!online
                      ? 'Sem conexão'
                      : !MARKET_QUOTES_ENABLED
                      ? 'Modo local'
                      : importingTicker
                      ? 'Buscando...'
                      : `Buscar ${searchQuery.trim().toUpperCase()} na B3`}
                  </span>
                </button>
              </div>
            )}
        </div>
      )}

      {subTab === 'ficha' && selectedAsset && (
        <div className="space-y-4">
          <div className={`${cardSurface} space-y-4`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs text-acao font-bold">
                  {selectedAsset.assetClass} · {selectedAsset.sector}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-texto mt-0.5">
                  {selectedAsset.ticker}{' '}
                  <span className="font-semibold text-base sm:text-lg text-texto-secundario">
                    · {selectedAsset.name}
                  </span>
                </h2>
                <div className="mt-2 flex items-baseline gap-3 nilo-numero">
                  <span className="font-display text-3xl font-bold text-texto">
                    {formatBRL(selectedAsset.price)}
                  </span>
                  <SignedPercentBadge
                    value={selectedAsset.dayChangePct}
                    className="text-sm font-bold"
                  />
                </div>
                <p className="text-[11px] text-texto-secundario mt-1">
                  Fonte: {selectedAsset.source} · Atualizado em {selectedAsset.updatedAt}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const wasFav = state.favorites.includes(selectedAsset.ticker);
                    onToggleFavorite(selectedAsset.ticker);
                    if (wasFav) {
                      toast.info('Removido dos favoritos.', selectedAsset.ticker, {
                        actionLabel: 'Desfazer',
                        onAction: () => {
                          onToggleFavorite(selectedAsset.ticker);
                          toast.success('Adicionado aos favoritos.', selectedAsset.ticker);
                        },
                      });
                    } else {
                      toast.success('Adicionado aos favoritos.', selectedAsset.ticker);
                    }
                  }}
                  className={`nilo-botao min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    state.favorites.includes(selectedAsset.ticker)
                      ? 'bg-petroleo text-white'
                      : 'bg-superficie-suave text-texto hover:bg-divisor'
                  }`}
                >
                  <Heart size={16} aria-hidden="true" />
                  <span>
                    {state.favorites.includes(selectedAsset.ticker) ? 'Favorito' : 'Favoritar'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const wasInRadar = state.radar.includes(selectedAsset.ticker);
                    onToggleRadar(selectedAsset.ticker);
                    if (wasInRadar) {
                      toast.info('Removido do Radar.', selectedAsset.ticker, {
                        actionLabel: 'Desfazer',
                        onAction: () => {
                          onToggleRadar(selectedAsset.ticker);
                          toast.success('Adicionado ao Radar.', selectedAsset.ticker);
                        },
                      });
                    } else {
                      toast.success('Adicionado ao Radar.', selectedAsset.ticker);
                    }
                  }}
                  className={`nilo-botao min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    state.radar.includes(selectedAsset.ticker)
                      ? 'bg-petroleo text-white'
                      : 'bg-superficie-suave text-texto hover:bg-divisor'
                  }`}
                >
                  <Crosshair size={16} aria-hidden="true" />
                  <span>
                    {state.radar.includes(selectedAsset.ticker) ? 'No Radar' : 'Por no Radar'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const wasPaused = state.pausedTickers.includes(selectedAsset.ticker);
                    onTogglePaused(selectedAsset.ticker);
                    toast.info(
                      wasPaused ? 'Aportes reativados.' : 'Aportes pausados.',
                      selectedAsset.ticker
                    );
                  }}
                  className={`nilo-botao min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    state.pausedTickers.includes(selectedAsset.ticker)
                      ? 'bg-dourado text-texto'
                      : 'bg-superficie-suave text-texto hover:bg-divisor'
                  }`}
                >
                  {state.pausedTickers.includes(selectedAsset.ticker) ? (
                    <PlayCircle size={16} aria-hidden="true" />
                  ) : (
                    <PauseCircle size={16} aria-hidden="true" />
                  )}
                  <span>
                    {state.pausedTickers.includes(selectedAsset.ticker)
                      ? 'Aportes pausados'
                      : 'Pausar'}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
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
                  className={`nilo-botao min-h-[44px] h-11 px-4 rounded-xl text-xs font-bold capitalize whitespace-nowrap shrink-0 transition-colors ${
                    fichaTab === t
                      ? 'bg-petroleo text-white'
                      : 'bg-superficie-suave text-texto hover:bg-divisor'
                  }`}
                >
                  {t === 'editar' ? 'Atualizar' : t}
                </button>
              ))}
            </div>
          </div>

          {fichaTab === 'resumo' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className={`${cardSurface} space-y-4`}>
                <h3 className="font-display text-sm font-bold text-texto">
                  Histórico de cotações de referência
                </h3>
                <TrendAreaChart
                  points={selectedAsset.historyPoints}
                  primaryLabel="Cotação de referência"
                  height={140}
                />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-borda-sutil text-center nilo-numero">
                  <div className="rounded-xl bg-superficie-suave p-2.5">
                    <p className="text-[10px] text-texto-secundario font-semibold">DY (12M)</p>
                    <p className="font-display text-sm font-bold text-texto mt-0.5">
                      {selectedAsset.dy12m ? `${formatNumber(selectedAsset.dy12m)}%` : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-superficie-suave p-2.5">
                    <p className="text-[10px] text-texto-secundario font-semibold">P/VP</p>
                    <p className="font-display text-sm font-bold text-texto mt-0.5">
                      {selectedAsset.pvp ? formatNumber(selectedAsset.pvp) : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-superficie-suave p-2.5">
                    <p className="text-[10px] text-texto-secundario font-semibold">ROE</p>
                    <p className="font-display text-sm font-bold text-texto mt-0.5">
                      {selectedAsset.roe ? `${formatNumber(selectedAsset.roe)}%` : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-superficie-suave p-2.5">
                    <p className="text-[10px] text-texto-secundario font-semibold">
                      {selectedAsset.isBankOrInsurer ? 'Basileia' : 'ROIC'}
                    </p>
                    <p className="font-display text-sm font-bold text-texto mt-0.5">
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

              <div className={`${cardSurface} space-y-3`}>
                <h3 className="font-display text-base font-bold text-texto">
                  Leitura setorial e riscos relevantes
                </h3>
                <p className="text-xs text-texto leading-relaxed">
                  {selectedAsset.sectorNote}
                </p>
                <div className="space-y-1.5 pt-2 border-t border-divider">
                  <p className="text-xs font-bold text-petroleo">
                    Pontos de atenção e riscos:
                  </p>
                  {selectedAsset.risks.map((r, i) => (
                    <p key={i} className="text-xs text-texto-secundario">
                      • {r}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}

          {fichaTab === 'fundamentos' && (
            <div className={`${cardSurface} space-y-4`}>
              <h3 className="font-display text-base font-bold text-texto">
                Indicadores adaptados à classe ({selectedAsset.assetClass})
              </h3>
              {(selectedAsset.assetClass === 'Ações' || selectedAsset.assetClass === 'Units') && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <MiniStat
                    label="Valor de mercado"
                    value={
                      selectedAsset.marketCapBi
                        ? `R$ ${formatNumber(selectedAsset.marketCapBi, 1)} bi`
                        : '—'
                    }
                  />
                  <MiniStat
                    label="P/L"
                    value={selectedAsset.pl ? formatNumber(selectedAsset.pl) : '—'}
                  />
                  <MiniStat
                    label="P/VP"
                    value={selectedAsset.pvp ? formatNumber(selectedAsset.pvp) : '—'}
                  />
                  <MiniStat
                    label="LPA / VPA"
                    value={`${selectedAsset.lpa ? formatBRL(selectedAsset.lpa) : '—'} / ${
                      selectedAsset.vpa ? formatBRL(selectedAsset.vpa) : '—'
                    }`}
                  />
                  <MiniStat
                    label="ROE"
                    value={selectedAsset.roe ? `${formatNumber(selectedAsset.roe)}%` : '—'}
                  />
                  {!selectedAsset.isBankOrInsurer && (
                    <>
                      <MiniStat
                        label="ROIC / ROCE"
                        value={`${selectedAsset.roic ?? '—'}% / ${selectedAsset.roce ?? '—'}%`}
                      />
                      <MiniStat
                        label="Margem EBIT / Líq."
                        value={`${selectedAsset.ebitMargin ?? '—'}% / ${
                          selectedAsset.netMargin ?? '—'
                        }%`}
                      />
                      <MiniStat
                        label="Dív. Líq. / EBITDA"
                        value={
                          selectedAsset.netDebtToEbitda !== undefined
                            ? `${formatNumber(selectedAsset.netDebtToEbitda)}x`
                            : '—'
                        }
                      />
                    </>
                  )}
                  {selectedAsset.isBankOrInsurer && (
                    <MiniStat
                      label="Índice de Basileia"
                      value={
                        selectedAsset.basileiaIndex
                          ? `${formatNumber(selectedAsset.basileiaIndex)}%`
                          : '—'
                      }
                    />
                  )}
                  <MiniStat
                    label="Cresc. Receita 5a"
                    value={
                      selectedAsset.revenueGrowth5y
                        ? `${formatNumber(selectedAsset.revenueGrowth5y)}%`
                        : '—'
                    }
                  />
                  <MiniStat
                    label="Cresc. Lucros 5a"
                    value={
                      selectedAsset.earningsGrowth5y
                        ? `${formatNumber(selectedAsset.earningsGrowth5y)}%`
                        : '—'
                    }
                  />
                  <MiniStat
                    label="Payout"
                    value={selectedAsset.payout ? `${formatNumber(selectedAsset.payout)}%` : '—'}
                  />
                  <MiniStat
                    label="Margem FCL"
                    value={
                      selectedAsset.freeCashFlowMargin
                        ? `${formatNumber(selectedAsset.freeCashFlowMargin)}%`
                        : '—'
                    }
                  />
                </div>
              )}

              {(selectedAsset.assetClass === 'FIIs' || selectedAsset.assetClass === 'FIAGROs') && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <MiniStat
                    label="Tipo de fundo"
                    value={selectedAsset.fiiSubtype ?? selectedAsset.assetClass}
                  />
                  <MiniStat
                    label="Valor patrimonial/cota"
                    value={
                      selectedAsset.patrimonialValuePerShare
                        ? formatBRL(selectedAsset.patrimonialValuePerShare)
                        : '—'
                    }
                  />
                  <MiniStat
                    label="P/VP"
                    value={selectedAsset.pvp ? formatNumber(selectedAsset.pvp) : '—'}
                  />
                  <MiniStat
                    label="Rendimento mensal ref."
                    value={
                      selectedAsset.monthlyDividend
                        ? formatBRL(selectedAsset.monthlyDividend)
                        : '—'
                    }
                  />
                  <MiniStat
                    label="Patrimônio líquido"
                    value={
                      selectedAsset.netEquityMi
                        ? `R$ ${formatNumber(selectedAsset.netEquityMi, 0)} mi`
                        : '—'
                    }
                  />
                  <MiniStat
                    label="Liquidez diária"
                    value={
                      selectedAsset.dailyLiquidityMi
                        ? `R$ ${formatNumber(selectedAsset.dailyLiquidityMi, 1)} mi`
                        : '—'
                    }
                  />
                  <MiniStat
                    label="Taxa adm./gestão"
                    value={
                      selectedAsset.adminFeePct
                        ? `${formatNumber(selectedAsset.adminFeePct)}% a.a.`
                        : '—'
                    }
                  />
                  <MiniStat
                    label="Estados / Ativos"
                    value={`${selectedAsset.statesCount ?? 0} estados · ${
                      selectedAsset.propertiesCount ?? 0
                    } imóveis`}
                  />
                  {selectedAsset.fiiSubtype === 'Tijolo' && (
                    <>
                      <MiniStat
                        label="Vacância física"
                        value={`${formatNumber(selectedAsset.vacancyPhysicalPct ?? 0)}%`}
                      />
                      <MiniStat
                        label="Vacância financeira"
                        value={`${formatNumber(selectedAsset.vacancyFinancialPct ?? 0)}%`}
                      />
                    </>
                  )}
                  {selectedAsset.fiiSubtype === 'Papel' && (
                    <>
                      <MiniStat
                        label="Indexadores/Garantias"
                        value={selectedAsset.creditIndexers ?? '—'}
                      />
                      <MiniStat
                        label="Inadimplência"
                        value={`${formatNumber(selectedAsset.defaultRatePct ?? 0)}%`}
                      />
                    </>
                  )}
                  <MiniStat
                    label="Maior inquilino/devedor"
                    value={`${selectedAsset.topTenantSharePct ?? 0}%`}
                  />
                </div>
              )}

              {(selectedAsset.assetClass === 'Renda Fixa' ||
                selectedAsset.assetClass === 'ETFs' ||
                selectedAsset.assetClass === 'BDRs' ||
                selectedAsset.assetClass === 'Internacional') && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <MiniStat
                    label="Indexador"
                    value={selectedAsset.indexer ?? 'Índice de mercado'}
                  />
                  <MiniStat
                    label="Taxa ref. / Adm."
                    value={
                      selectedAsset.annualRatePct
                        ? `${formatNumber(selectedAsset.annualRatePct)}% a.a.`
                        : `${formatNumber(selectedAsset.adminFeePct ?? 0)}% a.a.`
                    }
                  />
                  <MiniStat
                    label="Vencimento / Status"
                    value={
                      selectedAsset.maturityDate ??
                      (selectedAsset.isIntegrated ? 'Fundo aberto' : 'Integração futura')
                    }
                  />
                </div>
              )}

              {selectedAsset.dividendHistory.length > 0 && (
                <div className="pt-3 border-t border-borda-sutil">
                  <p className="text-xs font-bold text-petroleo mb-2">
                    Histórico anual de proventos por ação/cota
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedAsset.dividendHistory.map((d) => (
                      <div
                        key={d.year}
                        className="rounded-xl bg-superficie-suave px-3 py-2 text-xs nilo-numero"
                      >
                        <span className="text-texto-secundario">{d.year}: </span>
                        <strong className="text-texto">{formatBRL(d.amount)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {fichaTab === 'valuation' && selectedAsset && selectedValuation && (
            <div className="space-y-4">
              <div className="rounded-[16px] bg-superficie border border-divisor p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="text-xs font-semibold text-texto space-y-1">
                  <span>
                    Retorno mínimo Bazin (% a.a.):{' '}
                    {formatNumber(state.valuationSettings.bazinMinYieldPct, 1)}%
                  </span>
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
                    className="w-full accent-acao"
                  />
                </label>
                <label className="text-xs font-semibold text-texto space-y-1">
                  <span>
                    Margem de segurança (%):{' '}
                    {formatNumber(state.valuationSettings.safetyMarginPct, 0)}%
                  </span>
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
                    className="w-full accent-acao"
                  />
                </label>
                <label className="text-xs font-semibold text-texto space-y-1">
                  <span>
                    Taxa desconto Gordon (%):{' '}
                    {formatNumber(state.valuationSettings.dcfDiscountRatePct, 1)}%
                  </span>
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
                    className="w-full accent-acao"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <MiniStat label="Preço atual" value={formatBRL(selectedAsset.price)} />
                <MiniStat
                  label={`Referência ${selectedValuation.referenceMethod ?? "indisponível"}`}
                  value={
                    selectedValuation.fairPrice ? formatBRL(selectedValuation.fairPrice) : '—'
                  }
                />
                <MiniStat
                  label="Preço de oportunidade"
                  value={
                    selectedValuation.opportunityPrice
                      ? formatBRL(selectedValuation.opportunityPrice)
                      : '—'
                  }
                />
                <MiniStat
                  label="Preço máximo aceitável"
                  value={
                    selectedValuation.maxAcceptablePrice
                      ? formatBRL(selectedValuation.maxAcceptablePrice)
                      : '—'
                  }
                />
                <MiniStat
                  label="Classificação"
                  value={selectedValuation.verdict}
                  sub={
                    selectedValuation.upsidePct !== null ? (
                      <span className="inline-flex items-center gap-1">
                        <span>Potencial:</span>
                        <SignedPercentBadge
                          value={selectedValuation.upsidePct}
                          className="text-[11px] font-bold"
                        />
                      </span>
                    ) : undefined
                  }
                />
              </div>

              <div className={`${cardSurface} space-y-3 text-xs text-texto`}>
                <p>
                  <strong>Graham:</strong>{' '}
                  {selectedValuation.grahamPrice
                    ? formatBRL(selectedValuation.grahamPrice)
                    : 'N/A'}{' '}
                  — {selectedValuation.grahamNote}
                </p>
                <p>
                  <strong>Bazin:</strong>{' '}
                  {selectedValuation.bazinCeilingPrice
                    ? formatBRL(selectedValuation.bazinCeilingPrice)
                    : 'N/A'}{' '}
                  — {selectedValuation.bazinNote}
                </p>
                <p>
                  <strong>Gordon:</strong>{' '}
                  {selectedValuation.gordonPrice ? formatBRL(selectedValuation.gordonPrice) : 'N/A'} —{' '}
                  {selectedValuation.gordonNote}
                </p>
                <p><strong>FCD:</strong> {selectedValuation.dcfNote}
                </p>
                {selectedValuation.fiiPatrimonialPrice && (
                  <p>
                    <strong>Valor Patrimonial FII:</strong>{' '}
                    {formatBRL(selectedValuation.fiiPatrimonialPrice)}
                  </p>
                )}
                <div className="pt-2 border-t border-divider text-texto-secundario space-y-1">
                  {selectedValuation.assumptions.map((a, idx) => (
                    <p key={idx}>• {a}</p>
                  ))}
                  {selectedValuation.limitations.map((l, idx) => (
                    <p key={idx}>• {l}</p>
                  ))}
                </div>
              </div>
              {(selectedAsset.assetClass === 'Ações' || selectedAsset.assetClass === 'Units') && !selectedAsset.isBankOrInsurer && <ManualEquityDcf key={selectedAsset.ticker} hideValues={state.hideValues} />}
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
                toast.success('Ativo atualizado.', updated.ticker);
                setFichaTab('valuation');
              }}
              className={`${cardSurface} space-y-4`}
            >
              <div className="flex items-center gap-2">
                <Pencil size={18} className="text-acao" aria-hidden="true" />
                <h3 className="font-display text-base font-bold text-texto">
                  Atualização manual de cotação e dados
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="text-xs font-semibold text-texto space-y-1">
                  <span>Cotação atual (R$)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className={`w-full nilo-numero ${inputSurface}`}
                  />
                </label>
                <label className="text-xs font-semibold text-texto space-y-1">
                  <span>LPA (R$)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={editLpa}
                    onChange={(e) => setEditLpa(e.target.value)}
                    className={`w-full nilo-numero ${inputSurface}`}
                  />
                </label>
                <label className="text-xs font-semibold text-texto space-y-1">
                  <span>VPA (R$)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={editVpa}
                    onChange={(e) => setEditVpa(e.target.value)}
                    className={`w-full nilo-numero ${inputSurface}`}
                  />
                </label>
                <label className="text-xs font-semibold text-texto space-y-1">
                  <span>Dividendo sustentável (R$/ano)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={editSustDiv}
                    onChange={(e) => setEditSustDiv(e.target.value)}
                    className={`w-full nilo-numero ${inputSurface}`}
                  />
                </label>
              </div>
              <button
                type="submit"
                className="nilo-botao min-h-[44px] px-5 py-2 rounded-xl bg-petroleo text-white text-xs font-bold"
              >
                Salvar atualização manual
              </button>
            </form>
          )}
        </div>
      )}

      {subTab === 'motor' && (
        <div className="space-y-4">
          <div className={`${cardSurface} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-texto">
                  Motor Inteligente de Priorização de Aportes
                </h2>
                <p className="text-xs text-texto-secundario">
                  Pontuação transparente normalizada por setor. Não executa ordens nem obriga compras mensais.
                </p>
              </div>
              <label className="text-xs font-semibold text-texto flex items-center gap-2">
                <span>Disponível para aporte (R$):</span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={availableCash}
                  onChange={(e) => setAvailableCash(Math.max(0, Number(e.target.value) || 0))}
                  className={`w-28 nilo-numero font-bold ${inputSurface}`}
                />
              </label>
            </div>

            <section className="rounded-[16px] bg-superficie border border-divisor p-4 space-y-3">
              <label className="flex items-center gap-3 min-h-[44px] text-sm font-semibold text-texto">
                <input type="checkbox" checked={useAllocationTargets} onChange={e=>setUseAllocationTargets(e.target.checked)} />
                Simular por metas de alocação
              </label>
              {useAllocationTargets && <>
                <p className="text-xs text-texto-secundario">Escolha os ativos e seus pesos desejados. A soma deve ser 100%. Salve explicitamente as metas para recuperá-las nesta conta. A simulação não executa operações.</p>
                <div className="flex flex-wrap gap-2">
                  <select aria-label="Ativo para adicionar à meta" value={targetTicker} onChange={e=>setTargetTicker(e.target.value)} className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-divisor bg-fundo px-3 text-sm">
                    <option value="">Selecionar ativo</option>
                    {[...new Set([...state.assets.map(a=>a.ticker),...portfolio.positions.map(p=>p.ticker)])].filter(t=>!(t in allocationTargets)).sort().map(t=><option key={t} value={t}>{t}</option>)}
                  </select>
                  <button type="button" disabled={!targetTicker || targetTicker in allocationTargets} onClick={()=>{if(targetTicker){setAllocationTargets(prev=>({...prev,[targetTicker]:0}));setTargetTicker('');}}} className="min-h-[44px] px-4 rounded-xl bg-petroleo text-white text-sm disabled:opacity-50">Adicionar</button>
                </div>
                {Object.entries(allocationTargets).map(([ticker,pct])=><div key={ticker} className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2 flex-1 text-sm text-texto">{ticker}
                    <input aria-label={'Meta de '+ticker+' em porcentagem'} type="number" min={0} max={100} step="0.01" value={pct} onChange={e=>setAllocationTargets(prev=>({...prev,[ticker]:Math.min(100,Math.max(0,Number(e.target.value)||0))}))} className="w-24 min-h-[44px] rounded-xl border border-divisor bg-fundo px-2"/>%
                  </label>
                  <button type="button" onClick={()=>setAllocationTargets(prev=>Object.fromEntries(Object.entries(prev).filter(([t])=>t!==ticker)))} className="min-h-[44px] px-3 text-sm text-negativo">Remover</button>
                </div>)}
                <p className="text-sm font-semibold">Soma: {formatNumber(Object.values(allocationTargets).reduce((sum,p)=>sum+p,0),2)}%</p>
                {aporteResult.targetError && <p role="alert" className="text-sm text-negativo">{aporteResult.targetError}</p>}
                <div className="flex flex-wrap gap-2"><button type="button" disabled={Boolean(aporteResult.targetError)} onClick={()=>onSaveAllocationTargets({...allocationTargets})} className="min-h-[44px] rounded-xl bg-acao text-white px-4 disabled:opacity-50">Salvar metas</button><button type="button" onClick={()=>{onSaveAllocationTargets({});setAllocationTargets({});setUseAllocationTargets(false);}} className="min-h-[44px] px-3 text-sm text-negativo">Limpar metas salvas</button></div>
              </>}
            </section>

            {aporteResult.reserveAlert && (
              <div className="rounded-[16px] bg-superficie-suave border border-dourado p-3.5 flex items-start gap-2.5 text-xs text-texto">
                <AlertCircle size={18} className="text-dourado-texto shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold">Prioridade de Organização Financeira</p>
                  <p className="mt-0.5 text-texto-secundario">{aporteResult.reserveAlert}</p>
                </div>
              </div>
            )}

            <div className="rounded-[16px] bg-superficie-suave border border-borda-sutil p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-texto">
                <span>Pesos configuráveis do algoritmo</span>
                <span className="nilo-numero">Soma: {aporteResult.weightSum}%</span>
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
                  <label key={key} className="text-[11px] font-semibold text-texto space-y-1">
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
                      className="w-full accent-acao"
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
                className="rounded-[16px] bg-superficie border border-divisor p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-superficie-suave text-petroleo font-display font-bold text-xs flex items-center justify-center nilo-numero">
                      #{idx + 1}
                    </span>
                    <div>
                      <button
                        type="button"
                        onClick={() => openAssetSheet(c.asset.ticker)}
                        className="min-h-[44px] sm:min-h-[32px] text-left font-display text-base font-bold text-texto hover:underline flex items-center"
                      >
                        {c.asset.ticker} — {c.asset.name}
                      </button>
                      <p className="text-xs text-texto-secundario">
                        {c.asset.sector} · {c.valuation.verdict} · Peso atual:{' '}
                        {formatNumber(c.currentAllocationPct, 1)}% · Após simulação: {formatNumber(c.projectedAllocationPct, 1)}%{c.targetAllocationPct !== null ? ' · Meta: '+formatNumber(c.targetAllocationPct,1)+'%' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="text-right nilo-numero">
                    <p className="font-display text-xl font-bold text-acao">
                      {c.totalScore} / 100
                    </p>
                    <p className="text-xs text-texto-secundario">
                      Simulação: {c.suggestedShares} un. ({formatBRL(c.suggestedAmount, state.hideValues)})
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 sm:gap-2 text-[11px] text-center text-texto nilo-numero">
                  <div className="rounded-xl bg-superficie-suave px-1.5 py-1.5 truncate">
                    Qualid. <strong>{c.breakdown.quality}</strong>
                  </div>
                  <div className="rounded-xl bg-superficie-suave px-1.5 py-1.5 truncate">
                    Valuat. <strong>{c.breakdown.valuation}</strong>
                  </div>
                  <div className="rounded-xl bg-superficie-suave px-1.5 py-1.5 truncate">
                    Carteira <strong>{c.breakdown.portfolioFit}</strong>
                  </div>
                  <div className="rounded-xl bg-superficie-suave px-1.5 py-1.5 truncate">
                    Renda <strong>{c.breakdown.incomeGrowth}</strong>
                  </div>
                  <div className="rounded-xl bg-superficie-suave px-1.5 py-1.5 truncate col-span-2 sm:col-span-1">
                    Risco <strong>{c.breakdown.risk}</strong>
                  </div>
                </div>

                <div className="text-xs text-texto space-y-1">
                  {c.reasons.map((r, i) => (
                    <p key={i}>• {r}</p>
                  ))}
                  {c.warnings.map((w, i) => (
                    <p
                      key={i}
                      className="text-negativo font-semibold inline-flex items-center gap-1"
                    >
                      <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
                      <span>Alerta: {w}</span>
                    </p>
                  ))}
                </div>

                <div className="pt-2 border-t border-divisor flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-texto-secundario nilo-numero">
                    Cotação atual: {formatBRL(c.asset.price, state.hideValues)}
                  </span>
                  <span className="text-xs text-texto-secundario">Simulação educativa — registre apenas operações efetivamente realizadas na carteira.</span>
                </div>
              </div>
            ))}

            <div className="rounded-[16px] bg-superficie border border-divisor p-4 text-sm text-texto space-y-1">
              <p>Orçamento simulado: {formatBRL(availableCash,state.hideValues)}</p>
              <p>Total distribuído: {formatBRL(aporteResult.allocatedCash,state.hideValues)}</p>
              <p>Saldo não alocado: {formatBRL(aporteResult.remainingCash,state.hideValues)}</p>
              <p className="text-xs text-texto-secundario">Distribuição sequencial por pontuação, em unidades inteiras. Limite conservador de 25% por ativo em carteira existente; carteira inicial exige atenção à diversificação. Custos operacionais não incluídos.</p>
            </div>

            <div className="rounded-[16px] bg-superficie border border-divisor p-4 text-xs text-texto">
              <strong>Alternativa estratégica de caixa:</strong> Caso nenhum ativo esteja abaixo do seu preço de oportunidade ou sua reserva ainda esteja em construção, manter{' '}
              {formatBRL(availableCash, state.hideValues)} em liquidez diária (Tesouro Selic / CDB 100% CDI) pode manter recursos disponíveis, sujeito a riscos, tributos e condições de liquidez.
            </div>
          </div>
        </div>
      )}

      {subTab === 'carteira' && (
        <div className="space-y-4">
          {/* Cartão de resumo da carteira em petróleo (#03454F) */}
          <div className="rounded-[16px] bg-petroleo text-white p-5 space-y-3 border border-petroleo-medio">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-white/15 text-dourado flex items-center justify-center shrink-0">
                  <Briefcase size={24} strokeWidth={1.9} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white/80">
                    {portfolio.missingQuoteTickers.length > 0 ? 'Patrimônio estimado — cotação indisponível' : 'Patrimônio da carteira'}
                  </p>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-white nilo-numero mt-0.5">
                    {portfolio.missingQuoteTickers.length > 0 ? '≈ ' : ''}{formatBRL(portfolio.totalMarketValue, state.hideValues)}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-white/85 mt-1 nilo-numero">
                    <span>Custo: {formatBRL(portfolio.totalInvested, state.hideValues)}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 font-semibold text-white">
                      {isProfitPositive ? (
                        <ArrowUp size={12} aria-hidden="true" />
                      ) : (
                        <ArrowDown size={12} aria-hidden="true" />
                      )}
                      <span>
                        {formatPercent(portfolio.totalReturnPct, true, state.hideValues).replace(
                          /^-/,
                          '−'
                        )}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SegmentedTabs roláveis da Carteira */}
          <div
            role="tablist"
            aria-label="Seções da Carteira"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5"
          >
            {(['resumo', 'ativos', 'proventos'] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={carteiraTab === t}
                onClick={() => setCarteiraTab(t)}
                className={`nilo-botao min-h-[44px] h-11 px-4 rounded-xl text-xs font-bold capitalize whitespace-nowrap shrink-0 transition-colors ${
                  carteiraTab === t
                    ? 'bg-petroleo text-white'
                    : 'bg-superficie-suave text-texto hover:bg-divisor'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {carteiraTab === 'resumo' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className={`${cardSurface} lg:col-span-2 space-y-3`}>
                <h3 className="font-display text-base font-bold text-texto">Resultado dos investimentos{portfolio.missingQuoteTickers.length ? ' (estimado)' : ''}</h3>
                {([['Valorização das posições abertas', portfolio.totalProfitLoss], ['Resultado das vendas', portfolio.realizedProfitLoss], ['Proventos registrados', portfolio.totalDividends], ['Resultado acumulado em reais', portfolio.totalInvestmentResult]] as const).map(([label,value]) => (
                  <div key={label} className="flex flex-wrap justify-between gap-2 text-sm text-texto"><span>{label}</span><strong className="nilo-numero">{formatBRL(value,state.hideValues)}</strong></div>
                ))}
                <p className="text-xs text-texto-secundario">Soma dos resultados das operações e proventos registrados, sem contar aportes como lucro. Não é rentabilidade percentual ponderada pelo tempo.</p>
              </div>
              <div className="space-y-3.5">
                <div className={`${cardSurface} space-y-4`}>
                  <h3 className="font-display text-base font-bold text-texto">
                    Composição por classe
                  </h3>
                  <AllocationDonut
                    items={portfolio.allocationByClass}
                    centerLabel="B3"
                    hideValues={state.hideValues}
                    colors={NILO_CHART_COLORS}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-[16px] bg-superficie border border-divisor p-4">
                    <p className="text-[11px] font-bold text-texto-secundario">
                      Proventos (mês)
                    </p>
                    <p className="font-display text-lg sm:text-xl font-bold text-texto nilo-numero mt-1">
                      {formatBRL(portfolio.dividendsCurrentMonth, state.hideValues)}
                    </p>
                  </div>
                  <div className="rounded-[16px] bg-superficie border border-divisor p-4">
                    <p className="text-[11px] font-bold text-texto-secundario">
                      Variação das posições abertas
                    </p>
                    <div className="mt-1">
                      <SignedPercentBadge
                        value={portfolio.totalReturnPct}
                        hideValues={state.hideValues}
                        className="font-display text-lg sm:text-xl font-bold"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className={`${cardSurface} space-y-4`}>
                <div>
                  <h3 className="font-display text-base font-bold text-texto">
                    Patrimônio vs Aportes Acumulados
                  </h3>
                  <p className="text-xs text-texto-secundario">
                    Comparação histórica entre valor de mercado e capital aportado.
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
                  primaryLabel="Valor de mercado"
                  secondaryLabel="Capital aportado"
                  height={130}
                  hideValues={state.hideValues}
                />
                <div className="flex items-center gap-2 pt-3 border-t border-divider">
                  <input
                    type="text"
                    value={snapMonth}
                    onChange={(e) => setSnapMonth(e.target.value)}
                    placeholder="Mês (ex: Nov)"
                    className={`w-28 ${inputSurface}`}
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
                      toast.success('Fechamento registrado.', snapMonth.trim());
                    }}
                    className="nilo-botao min-h-[44px] px-4 rounded-xl bg-petroleo text-white text-xs font-bold"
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
                  if (isSubmittingPtx) return;
                  const qty = Number(ptxForm.quantity.replace(',', '.'));
                  const unitPrice = Number(
                    String(ptxForm.unitPrice).replace(',', '.') ||
                      state.assets.find((a) => a.ticker === ptxForm.ticker)?.price ||
                      0
                  );
                  const costs = Math.max(0, Number(String(ptxForm.costs).replace(',', '.')) || 0);
                  if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(unitPrice) || unitPrice <= 0) {
                    toast.error('Dados inválidos.', 'Informe quantidade e preço unitário positivos.');
                    return;
                  }
                  const candidateTx: PortfolioTransaction = {
                    id: 'validate_tmp',
                    ticker: ptxForm.ticker,
                    type: ptxForm.type,
                    quantity: qty,
                    unitPrice,
                    costs,
                    date: ptxForm.date,
                  };
                  const validation = replayPortfolioLedger([...state.portfolioTransactions,candidateTx],state.corporateActions??[]);
                  if (!validation.ok) {
                    toast.error('Operação não concluída.',validation.reason);
                    return;
                  }
                  setIsSubmittingPtx(true);
                  try {
                    onAddPortfolioTx({
                      ticker: ptxForm.ticker,
                      type: ptxForm.type,
                      quantity: qty,
                      unitPrice,
                      costs,
                      date: ptxForm.date,
                    });
                    toast.success(
                      ptxForm.type === 'compra' ? 'Compra registrada.' : 'Venda registrada.',
                      `${qty} un. de ${ptxForm.ticker}`
                    );
                    setPtxForm({ ...ptxForm, quantity: '10', unitPrice: '' });
                  } finally {
                    setTimeout(() => setIsSubmittingPtx(false), 180);
                  }
                }}
                className={`${cardSurface} space-y-3 h-fit`}
              >
                <h3 className="font-display text-base font-bold text-texto">
                  Registrar compra ou venda
                </h3>
                <select
                  value={ptxForm.ticker}
                  onChange={(e) => setPtxForm({ ...ptxForm, ticker: e.target.value })}
                  className={`w-full font-semibold ${inputSurface}`}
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
                    className={`font-semibold ${inputSurface}`}
                  >
                    <option value="compra">Compra</option>
                    <option value="venda">Venda</option>
                  </select>
                  <input
                    type="number"
                    step="any"
                    min="0.0001"
                    placeholder="Quantidade"
                    value={ptxForm.quantity}
                    onChange={(e) => setPtxForm({ ...ptxForm, quantity: e.target.value })}
                    className={`${inputSurface} nilo-numero`}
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
                    className={`${inputSurface} nilo-numero`}
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Custos/taxas"
                    value={ptxForm.costs}
                    onChange={(e) => setPtxForm({ ...ptxForm, costs: e.target.value })}
                    className={`${inputSurface} nilo-numero`}
                  />
                </div>
                <input
                  type="date"
                  value={ptxForm.date}
                  onChange={(e) => setPtxForm({ ...ptxForm, date: e.target.value })}
                  className={`w-full ${inputSurface}`}
                />
                <button
                  type="submit"
                  disabled={isSubmittingPtx}
                  className="nilo-botao w-full min-h-[44px] rounded-xl bg-petroleo text-white text-xs font-bold disabled:opacity-60"
                >
                  Lançar operação
                </button>
              </form>

              <div className="lg:col-span-2 space-y-3">
                <CorporateActionForm state={state} onAdd={onAddCorporateAction}/>
                {portfolio.ledgerError && <p role="alert" className="text-sm text-negativo">Histórico inconsistente: {portfolio.ledgerError}. Valores indisponíveis.</p>}
                {portfolio.positions.map((pos) => {
                  const isPosProfit = pos.profitLoss >= 0;
                  return (
                    <div
                      key={pos.ticker}
                      className="p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-12 h-10 rounded-xl bg-superficie-suave text-petroleo font-display text-[11px] font-bold flex items-center justify-center shrink-0">
                          {pos.ticker}
                        </span>
                        <div>
                          <button
                            type="button"
                            onClick={() => openAssetSheet(pos.ticker)}
                            className="min-h-[44px] sm:min-h-[28px] flex items-center font-display text-sm font-bold text-texto hover:underline"
                          >
                            {pos.ticker}
                          </button>
                          <p className="text-xs text-texto-secundario nilo-numero">
                            {pos.quantity} un. · PM {formatBRL(pos.avgPrice, state.hideValues)} · Peso{' '}
                            {formatNumber(pos.allocationPct, 1)}%
                            {state.pausedTickers.includes(pos.ticker) ? ' · Pausado' : ''}
                          </p>
                        </div>
                      </div>
                      <div className="text-right nilo-numero">
                        <p className="font-display text-base font-bold text-texto">
                          {pos.valuationEstimated ? '≈ ' : ''}{formatBRL(pos.currentValue, state.hideValues)}
                        </p>
                        <p
                          className={`text-xs font-bold inline-flex items-center justify-end gap-1 ${
                            isPosProfit ? 'text-positivo' : 'text-negativo'
                          }`}
                        >
                          {pos.valuationEstimated ? <span>Sem cotação</span> : isPosProfit ? (
                            <ArrowUp size={12} aria-hidden="true" />
                          ) : (
                            <ArrowDown size={12} aria-hidden="true" />
                          )}
                          {!pos.valuationEstimated && <span>
                            {isPosProfit ? '+' : '−'}
                            {formatBRL(Math.abs(pos.profitLoss), state.hideValues)} (
                            {formatPercent(pos.profitLossPct, true, state.hideValues).replace(
                              /^-/,
                              '−'
                            )}
                            )
                          </span>}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {carteiraTab === 'proventos' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = Number(divForm.amount);
                  if (amt <= 0) {
                    toast.error('Valor inválido.', 'Informe um valor positivo de provento.');
                    return;
                  }
                  onAddDividend({
                    ticker: divForm.ticker,
                    amount: amt,
                    date: divForm.date,
                    kind: divForm.kind,
                  });
                  toast.success('Provento registrado.', `${divForm.ticker} · ${formatBRL(amt, state.hideValues)}`);
                  setDivForm({ ...divForm, amount: '' });
                }}
                className={`${cardSurface} space-y-3 h-fit`}
              >
                <h3 className="font-display text-base font-bold text-texto">
                  Registrar dividendo / rendimento
                </h3>
                <select
                  value={divForm.ticker}
                  onChange={(e) => setDivForm({ ...divForm, ticker: e.target.value })}
                  className={`w-full font-semibold ${inputSurface}`}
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
                  className={`w-full nilo-numero ${inputSurface}`}
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={divForm.kind}
                    onChange={(e) =>
                      setDivForm({ ...divForm, kind: e.target.value as DividendRecord['kind'] })
                    }
                    className={inputSurface}
                  >
                    <option value="Dividendo">Dividendo</option>
                    <option value="JCP">JCP</option>
                    <option value="Rendimento FII">Rendimento FII</option>
                  </select>
                  <input
                    type="date"
                    value={divForm.date}
                    onChange={(e) => setDivForm({ ...divForm, date: e.target.value })}
                    className={inputSurface}
                  />
                </div>
                <button
                  type="submit"
                  className="nilo-botao w-full min-h-[44px] rounded-xl bg-petroleo text-white text-xs font-bold"
                >
                  Adicionar provento
                </button>
              </form>

              <div className={`lg:col-span-2 ${cardSurface}`}>
                <h3 className="font-display text-base font-bold text-texto mb-3">
                  Proventos recebidos ({formatBRL(portfolio.totalDividends, state.hideValues)})
                </h3>
                <ul className="divide-y divide-borda-sutil">
                  {[...state.dividends]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((d) => (
                      <li
                        key={d.id}
                        className="py-3 flex items-center justify-between text-xs nilo-numero"
                      >
                        <div>
                          <strong className="text-sm text-texto">{d.ticker}</strong>
                          <span className="text-texto-secundario ml-2">
                            {d.kind} · {d.date}
                          </span>
                        </div>
                        <span className="font-bold text-positivo text-sm inline-flex items-center gap-1">
                          <ArrowUp size={13} aria-hidden="true" />
                          <span>+{formatBRL(Math.abs(d.amount), state.hideValues)}</span>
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
          <div className="rounded-[16px] bg-superficie border border-divisor p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-texto">
                  Rankings e Preço-Teto
                </h2>
                <p className="text-[11px] text-texto-secundario">
                  Universo analisado: {state.assets.length} ativos cadastrados neste ambiente (não representa toda a B3).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value as AssetClass | 'Todos')}
                  className={`font-semibold ${inputSurface}`}
                >
                  <option value="Todos">Todas as classes</option>
                  <option value="Ações">Ações</option>
                  <option value="Units">Units</option>
                  <option value="FIIs">FIIs</option>
                  <option value="FIAGROs">FIAGROs</option>
                  <option value="ETFs">ETFs</option>
                  <option value="BDRs">BDRs</option>
                  <option value="Renda Fixa">Renda Fixa</option>
                  <option value="Internacional">Internacional</option>
                </select>
                <select
                  value={sectorFilter}
                  onChange={(e) => setSectorFilter(e.target.value)}
                  className={`font-semibold ${inputSurface}`}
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

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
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
                  className={`nilo-botao min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                    rankingMetric === id
                      ? 'bg-petroleo text-white'
                      : 'bg-superficie-suave text-texto hover:bg-divisor'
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
                className="nilo-cartao nilo-botao w-full p-3.5 text-left space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-texto truncate">
                      {asset.ticker} · {asset.name}
                    </p>
                    <p className="text-[11px] text-texto-secundario truncate">
                      {asset.sector}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-acao shrink-0">
                    {val.verdict}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-[11px] nilo-numero pt-2 border-t border-divider">
                  <div>
                    <span className="block text-[10px] text-texto-secundario">Cotação</span>
                    <strong className="text-texto">{formatBRL(asset.price)}</strong>
                  </div>
                  <div>
                    <span className="block text-[10px] text-texto-secundario">Justo</span>
                    <strong className="text-texto">
                      {val.fairPrice ? formatBRL(val.fairPrice) : '—'}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[10px] text-texto-secundario">Margem</span>
                    {val.upsidePct !== null ? (
                      <SignedPercentBadge value={val.upsidePct} className="text-[11px] font-bold" />
                    ) : (
                      <strong className="text-texto-secundario">—</strong>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="block text-[10px] text-texto-secundario">DY / ROE</span>
                    <strong className="text-texto">
                      {asset.dy12m ? `${formatNumber(asset.dy12m, 1)}%` : '—'}
                    </strong>
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="hidden md:block rounded-[16px] bg-superficie border border-divisor overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-divider text-texto-secundario">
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
              <tbody className="divide-y divide-divider nilo-numero">
                {rankedAssets.map(({ asset, val }) => (
                  <tr
                    key={asset.ticker}
                    onClick={() => openAssetSheet(asset.ticker)}
                    className="hover:bg-fundo cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <strong className="text-texto">{asset.ticker}</strong>
                      <span className="block text-[11px] text-texto-secundario">
                        {asset.sector}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-texto">
                      {formatBRL(asset.price)}
                    </td>
                    <td className="py-3 px-3 text-right text-texto">
                      {val.fairPrice ? formatBRL(val.fairPrice) : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold">
                      {val.upsidePct !== null ? (
                        <SignedPercentBadge value={val.upsidePct} className="text-xs font-semibold" />
                      ) : (
                        <span className="text-texto-secundario">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right text-texto">
                      {asset.dy12m ? `${formatNumber(asset.dy12m)}%` : '—'}
                    </td>
                    <td className="py-3 px-3 text-right text-texto">
                      {asset.pvp ? formatNumber(asset.pvp) : '—'}
                    </td>
                    <td className="py-3 px-3 text-right text-texto">
                      {asset.roe ? `${formatNumber(asset.roe)}%` : '—'}
                    </td>
                    <td className="py-3 px-4 font-bold text-acao">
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

      {subTab === 'renda_variavel' && (
        <RendaVariavelView
          state={state}
          onSelectTicker={openAssetSheet}
        />
      )}
    </div>
  );
};

const MiniStat: React.FC<{ label: string; value: string; sub?: React.ReactNode }> = ({
  label,
  value,
  sub,
}) => (
  <div className="rounded-xl bg-superficie-suave border border-borda-sutil p-3">
    <p className="text-[11px] text-texto-secundario truncate">{label}</p>
    <p className="font-display text-sm font-bold text-texto mt-0.5 nilo-numero truncate">
      {value}
    </p>
    {sub && (
      <div className="text-[11px] text-acao mt-0.5 nilo-numero">{sub}</div>
    )}
  </div>
);
