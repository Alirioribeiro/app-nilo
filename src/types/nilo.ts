export type MainTab = 'inicio' | 'financas' | 'investir' | 'academia' | 'menu';

export type ThemeMode = 'light' | 'dark';

export type ExpenseCategory =
  | 'Moradia'
  | 'Alimentação'
  | 'Transporte'
  | 'Saúde'
  | 'Educação'
  | 'Lazer'
  | 'Dívidas'
  | 'Investimentos'
  | 'Outros';

export type TransactionType = 'receita' | 'despesa' | 'aporte' | 'reserva';

export type AssetClass =
  | 'Ações'
  | 'Units'
  | 'FIIs'
  | 'FIAGROs'
  | 'ETFs'
  | 'BDRs'
  | 'Renda Fixa'
  | 'Internacional';

export type SectorCategory =
  | 'Bancos e Financeiro'
  | 'Energia Elétrica'
  | 'Indústria e Bens de Capital'
  | 'Mineração e Siderurgia'
  | 'FII Logística'
  | 'FII Recebíveis (Papel)'
  | 'FII Híbrido / Renda Urbana'
  | 'FIAGRO'
  | 'Índice Amplo'
  | 'BDRs / Tecnologia Global'
  | 'Títulos Públicos'
  | 'Ações Globais';

export type ValuationVerdict =
  | 'Oportunidade'
  | 'Faixa aceitável'
  | 'Aguardar'
  | 'Dados insuficientes';

export interface DashboardWidgetConfig {
  id:
    | 'patrimonio'
    | 'indicadores_mes'
    | 'top3_aportes'
    | 'carteira_resumo'
    | 'reserva_emergencia'
    | 'meta_aportes'
    | 'proximas_contas'
    | 'acessos_rapidos'
    | 'jornada_avatar';
  label: string;
  visible: boolean;
  size?: 'P' | 'M' | 'G';
}

export interface UserProfile {
  name: string;
  email: string;
  objective: 'Renda passiva' | 'Crescimento patrimonial' | 'Estratégia híbrida' | 'Proteção patrimonial';
  monthlyContributionGoal: number;
  lgpdConsentAccepted: boolean;
  lgpdConsentDate?: string;
}

export interface PayslipData {
  referenceMonth: string; // YYYY-MM
  grossSalary: number;
  netSalary: number;
  discounts: number;
  benefits: number;
  otherIncome: number;
  payday: number; // day of month 1-31
}

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD
  dueDate?: string;
  paid: boolean;
  recurring: boolean;
  isSubscription?: boolean;
  fixedBillExpectedAmount?: number;
  notes?: string;
}

export interface BudgetConfig {
  overallLimit: number;
  alertThresholdPercent: number;
  categoryLimits: Record<ExpenseCategory, number>;
}

export interface GoalContribution {
  id: string;
  date: string;
  amount: number;
  reversed?: boolean;
}

export interface FinancialGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string; // YYYY-MM
  monthlyContribution: number;
  isEmergencyReserve?: boolean;
  contributions?: GoalContribution[];
}

export interface OtherAssetItem {
  id: string;
  name: string;
  category: string;
  estimatedValue: number;
  updatedAt: string;
}

export interface Asset {
  ticker: string;
  name: string;
  assetClass: AssetClass;
  sector: SectorCategory;
  isBankOrInsurer?: boolean;
  fiiSubtype?: 'Tijolo' | 'Papel' | 'Híbrido';
  price: number;
  dayChangePct: number;
  source: string;
  updatedAt: string;
  isIntegrated: boolean; // false for non-integrated classes marked clearly
  // Equity / shared fundamentals
  marketCapBi?: number;
  pl?: number;
  pvp?: number;
  dy12m?: number; // %
  sustainableDividendPerShare?: number; // R$ annual recurring
  lpa?: number;
  vpa?: number;
  roe?: number; // %
  roic?: number; // %
  roce?: number; // %
  ebitMargin?: number; // %
  netMargin?: number; // %
  revenueGrowth5y?: number; // %
  earningsGrowth5y?: number; // %
  netDebtToEbitda?: number;
  basileiaIndex?: number; // for banks %
  payout?: number; // %
  freeCashFlowMargin?: number; // %
  // FII specifics
  patrimonialValuePerShare?: number;
  monthlyDividend?: number;
  netEquityMi?: number;
  dailyLiquidityMi?: number;
  adminFeePct?: number;
  vacancyPhysicalPct?: number;
  vacancyFinancialPct?: number;
  propertiesCount?: number;
  statesCount?: number;
  topTenantSharePct?: number;
  creditIndexers?: string;
  defaultRatePct?: number;
  // Renda Fixa specifics
  indexer?: string;
  annualRatePct?: number;
  maturityDate?: string;
  // History (recorded reference snapshots)
  historyPoints: { label: string; value: number }[];
  dividendHistory: { year: string; amount: number }[];
  risks: string[];
  sectorNote: string;
}

export interface PortfolioTransaction {
  id: string;
  ticker: string;
  type: 'compra' | 'venda';
  quantity: number;
  unitPrice: number;
  costs: number;
  date: string;
}

export interface DividendRecord {
  id: string;
  ticker: string;
  amount: number;
  date: string;
  kind: 'Dividendo' | 'JCP' | 'Rendimento FII';
}

export interface ValuationSettings {
  bazinMinYieldPct: number; // default 6
  safetyMarginPct: number; // default 20
  dcfDiscountRatePct: number; // default 11
  dcfGrowthRatePct: number; // default 4
}

export interface PrioritizationWeights {
  quality: number; // 30
  valuation: number; // 25
  portfolioFit: number; // 20
  incomeGrowth: number; // 15
  risk: number; // 10
}

export interface AcademyQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AcademyLesson {
  id: string;
  title: string;
  durationMin: number;
  summary: string;
  content: string[];
  practicalExample: string;
  xpReward: number;
  coinReward: number;
  quiz: AcademyQuestion[];
}

export interface AcademyModule {
  id: string;
  title: string;
  track: string;
  level: 'Iniciante' | 'Intermediário' | 'Avançado';
  description: string;
  lessons: AcademyLesson[];
}

export type AvatarCharacterId =
  | 'coruja'
  | 'touro'
  | 'urso'
  | 'lobo'
  | 'leao'
  | 'tubarao'
  | 'tartaruga'
  | 'aguia'
  | 'formiga'
  | 'castor'
  | 'cisne';

export interface StoreItem {
  id: string;
  category: 'avatar' | 'roupa' | 'acessorio' | 'cenario' | 'medalha';
  name: string;
  description: string;
  price: number;
  characterId?: AvatarCharacterId;
  trait?: string;
}

export interface EquippedAvatar {
  characterId: AvatarCharacterId;
  outfitId: string;
  accessoryId: string;
  scenarioId: string;
  animationsEnabled: boolean;
  showOnHome: boolean;
}

export interface ChallengeItem {
  id: string;
  title: string;
  description: string;
  category: 'Hábitos' | 'Educação' | 'Reserva' | 'Orçamento';
  xpReward: number;
  coinReward: number;
}

export interface CommunityPost {
  id: string;
  authorName: string;
  authorHandle: string;
  isOfficial: boolean;
  isLocalDraft?: boolean;
  group: string;
  createdAt: string;
  content: string;
  likes: number;
  likedByMe?: boolean;
  sharedAllocation?: { label: string; pct: number }[];
  comments: { id: string; author: string; text: string; createdAt: string; isLocal?: boolean }[];
  reported?: boolean;
}

export interface NotificationItem {
  id: string;
  category:
    | 'Vencimentos'
    | 'Orçamento'
    | 'Metas'
    | 'Reserva'
    | 'Aportes'
    | 'Cotações'
    | 'Preço-teto'
    | 'Dividendos'
    | 'Academia'
    | 'Comunidade'
    | 'Conquistas';
  title: string;
  message: string;
  timestamp: string;
  sourceNote?: string;
  read: boolean;
}

export interface NotificationPrefs {
  vencimentos: boolean;
  orcamento: boolean;
  metas: boolean;
  reserva: boolean;
  aportes: boolean;
  cotacoes: boolean;
  dividendos: boolean;
  academia: boolean;
}

export interface GamificationState {
  xp: number;
  coins: number;
  completedLessons: string[];
  favoriteLessons?: string[];
  passedQuizzes: string[];
  completedChallenges: string[];
  unlockedItems: string[];
  history: { id: string; label: string; xp: number; coins: number; date: string }[];
}

export interface FixedBill {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  dueDay: number;
  startsOn: string;
  active: boolean;
  paymentMethod?: string;
  muteReminder?: boolean;
}

export interface PriceAlert {
  id: string;
  ticker: string;
  metric: 'price' | 'daily';
  direction: 'above' | 'below';
  target: number;
  active: boolean;
  startedAt: string;
  triggeredAt?: string;
  triggerValue?: number;
}

export interface PortfolioDailySnapshot {
  date: string;
  marketValue: number;
  cost: number;
  netFlows: number;
}

export interface NiloAppState {
  version: number;
  theme: ThemeMode;
  hideValues: boolean;
  profile: UserProfile;
  widgets: DashboardWidgetConfig[];
  payslip: PayslipData;
  transactions: Transaction[];
  fixedBills?: FixedBill[];
  allocationTarget?: number[];
  priceAlerts?: PriceAlert[];
  skippedFixedBills?: string[];
  budget: BudgetConfig;
  goals: FinancialGoal[];
  otherAssets: OtherAssetItem[];
  assets: Asset[];
  portfolioTransactions: PortfolioTransaction[];
  dividends: DividendRecord[];
  favorites: string[];
  radar: string[];
  pausedTickers: string[];
  valuationSettings: ValuationSettings;
  prioritizationWeights: PrioritizationWeights;
  portfolioDailyHistory?: PortfolioDailySnapshot[];
  portfolioSnapshots: { month: string; marketValue: number; invested: number }[];
  gamification: GamificationState;
  avatar: EquippedAvatar;
  posts: CommunityPost[];
  blockedAuthors: string[];
  notifications: NotificationItem[];
  notificationPrefs: NotificationPrefs;
}
