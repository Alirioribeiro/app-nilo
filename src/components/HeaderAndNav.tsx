import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Bot,
  ChevronDown,
  Coins,
  Eye,
  EyeOff,
  Home,
  LayoutGrid,
  Menu as MenuIcon,
  Moon,
  Search,
  Sun,
  TrendingUp,
  Trophy,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Asset, MainTab, ThemeMode } from '../types/nilo';
import { formatBRL, formatPercent } from '../utils/finance';
import { NiloMascotLogo } from './MascotAvatarSVG';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab, subview?: string) => void;
  canGoBack: boolean;
  onGoBack: () => void;
  subviewTitle?: string;
  unreadNotifications: number;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
  onOpenAuth: () => void;
  onOpenAssistant: () => void;
  hideValues: boolean;
  onToggleHideValues: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  isAuthenticated?: boolean;
  userName: string;
  level: number;
  coins: number;
  assets: Asset[];
  onSelectAsset: (ticker: string) => void;
}

interface TopNavMenuConfig {
  id: MainTab;
  label: string;
  items?: { label: string; sub: string; desc?: string }[];
}

const DESKTOP_MENUS: TopNavMenuConfig[] = [
  { id: 'inicio', label: 'Início' },
  {
    id: 'bolso',
    label: 'Bolso',
    items: [
      { label: 'Visão Geral', sub: 'visao', desc: 'Resumo do mês e fluxo de caixa' },
      { label: 'Lançamentos', sub: 'lancamentos', desc: 'Receitas, despesas e contas' },
      { label: 'Orçamento', sub: 'orcamento', desc: 'Limites por categoria' },
      { label: 'Salário e Holerite', sub: 'salario', desc: 'INSS, IRRF e salário líquido' },
      { label: 'Metas e Reserva', sub: 'metas', desc: 'Objetivos e reserva de emergência' },
    ],
  },
  {
    id: 'investir',
    label: 'Investir',
    items: [
      { label: 'Central do Investidor', sub: 'hub', desc: 'Radar e resumo rápido B3' },
      { label: 'Buscar Ativos', sub: 'buscar', desc: 'Ações, FIIs e cotações' },
      { label: 'Minha Carteira', sub: 'carteira', desc: 'Posições, rentabilidade e proventos' },
      { label: 'Motor de Aportes', sub: 'motor', desc: 'Priorização inteligente de compra' },
      { label: 'Rankings e Preço-Teto', sub: 'rankings', desc: 'Melhores notas e margem Bazin/Graham' },
      { label: 'Estratégias', sub: 'estrategias', desc: 'Modelos e metas de alocação' },
      { label: 'Calculadoras', sub: 'calculadoras', desc: 'Juros compostos, Bazin e FIRE' },
    ],
  },
  {
    id: 'conecta',
    label: 'Conecta',
    items: [
      { label: 'Feed da Comunidade', sub: 'feed', desc: 'Discussões e insights de investidores' },
      { label: 'Carteiras %', sub: 'carteiras', desc: 'Alocações compartilhadas' },
      { label: 'Jornada Nilo', sub: 'jornada', desc: 'Missões, XP, moedas e avatar' },
      { label: 'Academia Nilo', sub: 'academia', desc: 'Trilhas e quizzes educativos' },
    ],
  },
  {
    id: 'menu',
    label: 'Ferramentas',
    items: [
      { label: 'Meu Avatar', sub: 'avatar', desc: 'Personalize o visual do Nilo' },
      { label: 'Loja Nilo', sub: 'loja', desc: 'Personagens, roupas e cenários' },
      { label: 'Minhas Conquistas', sub: 'conquistas', desc: 'Medalhas e marcos financeiros' },
      { label: 'Outros Bens', sub: 'outros_bens', desc: 'Imóveis, reserva e patrimônio fora da B3' },
      { label: 'Configurações', sub: 'configuracoes', desc: 'Perfil, tema, backup e nuvem' },
      { label: 'Ajuda e Suporte', sub: 'ajuda', desc: 'Dúvidas frequentes e guia' },
    ],
  },
];

export const TopHeader: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  canGoBack,
  onGoBack,
  subviewTitle,
  unreadNotifications,
  onOpenNotifications,
  onOpenProfile,
  onOpenAuth,
  onOpenAssistant,
  hideValues,
  onToggleHideValues,
  theme,
  onToggleTheme,
  isAuthenticated = false,
  userName,
  level,
  coins,
  assets,
  onSelectAsset,
}) => {
  const [openDropdown, setOpenDropdown] = useState<MainTab | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
        setProfileMenuOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchMatches = searchQuery.trim()
    ? assets
        .filter((a) => {
          const q = searchQuery.trim().toLowerCase();
          return (
            a.ticker.toLowerCase().includes(q) ||
            a.name.toLowerCase().includes(q) ||
            a.sector.toLowerCase().includes(q)
          );
        })
        .slice(0, 6)
    : [];

  const initials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'N';

  return (
    <header
      ref={navRef}
      className={`sticky top-0 z-40 h-14 lg:h-16 bg-white/95 dark:bg-[#03262D]/95 backdrop-blur-md text-[#03454F] dark:text-white border-b border-[#E2EFF0] dark:border-[#0E4A54] ${
        activeTab === 'inicio' ? 'hidden lg:block' : ''
      }`}
    >
      <div className="max-w-[1360px] mx-auto h-full px-4 lg:px-8 flex items-center justify-between gap-3">
        {/* Esquerda: Logo + Botão voltar mobile */}
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          {canGoBack ? (
            <button
              type="button"
              onClick={onGoBack}
              className="lg:hidden min-w-[48px] min-h-[48px] -ml-1 flex items-center justify-center rounded-full bg-white dark:bg-[#05363F] border border-[#DCEEEF] dark:border-[#0E4A54] text-[#043840] dark:text-white hover:bg-[#E7F4F5] dark:hover:bg-[#084A56] active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8BD]"
              aria-label="Voltar"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              onSelectTab('inicio');
              setOpenDropdown(null);
            }}
            className="flex items-center gap-2.5 rounded-xl pr-2 py-1 hover:bg-[#E7F4F5]/70 dark:hover:bg-white/5 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8BD]"
          >
            <span className="w-9 h-9 rounded-xl bg-white dark:bg-[#05363F] border border-[#DCEEEF] dark:border-[#0E4A54] shadow-xs flex items-center justify-center shrink-0">
              <NiloMascotLogo size={28} className="shrink-0" />
            </span>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display text-lg lg:text-xl font-extrabold tracking-tight text-[#043840] dark:text-white whitespace-nowrap shrink-0">
                Nilo
              </span>
              {subviewTitle ? (
                <span className="lg:hidden flex items-center gap-1.5 min-w-0">
                  <span className="text-[#007E89]/50 dark:text-[#00D2D6]/60 shrink-0">/</span>
                  <span className="text-sm font-semibold text-[#4E6F75] dark:text-[#DCF5F7] truncate">
                    {subviewTitle}
                  </span>
                </span>
              ) : null}
            </div>
          </button>
        </div>

        {/* Centro (Desktop apenas): Abas horizontais superiores */}
        <nav
          aria-label="Navegação superior do site"
          className="hidden lg:flex items-center gap-1 flex-1 justify-center"
        >
          {DESKTOP_MENUS.map((menu) => {
            const isActive = activeTab === menu.id;
            const hasItems = Boolean(menu.items && menu.items.length > 0);
            const isOpen = openDropdown === menu.id;

            return (
              <div
                key={menu.id}
                className="relative"
                onMouseEnter={() => hasItems && setOpenDropdown(menu.id)}
                onMouseLeave={() => hasItems && setOpenDropdown(null)}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!hasItems) {
                      onSelectTab(menu.id);
                      setOpenDropdown(null);
                    } else if (isOpen) {
                      onSelectTab(menu.id);
                      setOpenDropdown(null);
                    } else {
                      setOpenDropdown(menu.id);
                    }
                  }}
                  aria-expanded={hasItems ? isOpen : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-10 px-3.5 rounded-xl text-[13px] font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-[#033D46] text-white dark:bg-[#00B8BD] dark:text-[#022A31] shadow-xs'
                      : 'text-[#4E6F75] dark:text-[#DCF5F7]/90 hover:text-[#043840] dark:hover:text-white hover:bg-[#E7F4F5] dark:hover:bg-white/10'
                  }`}
                >
                  <span>{menu.label}</span>
                  {hasItems && (
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                        isActive
                          ? 'text-white/80 dark:text-[#022A31]'
                          : 'text-[#007E89] dark:text-[#9DE2E8]'
                      } ${isOpen ? 'rotate-180' : ''}`}
                    />
                  )}
                </button>

                {hasItems && isOpen && (
                  <div className="absolute left-0 top-full pt-1.5 w-72 z-50">
                    <div className="rounded-2xl bg-white dark:bg-[#032A32] border border-[#DCEEEF] dark:border-[#0E4A54] shadow-xl p-2 backdrop-blur-md">
                      {menu.items!.map((item) => (
                        <button
                          key={item.sub}
                          type="button"
                          onClick={() => {
                            onSelectTab(menu.id, item.sub);
                            setOpenDropdown(null);
                          }}
                          className="w-full px-3 py-2.5 rounded-xl text-left hover:bg-[#F2F9F9] dark:hover:bg-[#064550] transition-colors group"
                        >
                          <p className="text-xs font-extrabold text-[#043840] dark:text-white group-hover:text-[#007E89] dark:group-hover:text-[#00D2D6] transition-colors">
                            {item.label}
                          </p>
                          {item.desc && (
                            <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE] mt-0.5 leading-snug">
                              {item.desc}
                            </p>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Direita: Ações Desktop + Mobile */}
        <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
          {/* Pesquisa rápida inline (Desktop) */}
          <div className="relative hidden lg:block">
            {searchOpen ? (
              <div className="flex items-center bg-white dark:bg-[#05363F] text-[#043840] dark:text-white rounded-xl h-10 px-2.5 w-60 shadow-md border border-[#DCEEEF] dark:border-[#0E4A54]">
                <Search className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6] shrink-0 mr-1.5" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && searchMatches.length > 0) {
                      onSelectAsset(searchMatches[0].ticker);
                      setSearchOpen(false);
                      setSearchQuery('');
                    } else if (e.key === 'Escape') {
                      setSearchOpen(false);
                    }
                  }}
                  placeholder="Buscar ativo (ex: ITSA4)..."
                  className="bg-transparent text-xs font-semibold outline-none flex-1 min-w-0 placeholder:text-[#4E6F75] dark:placeholder:text-[#9AC9CE]"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery('');
                  }}
                  className="p-1 text-[#4E6F75] dark:text-[#9AC9CE] hover:text-[#043840] dark:hover:text-white"
                  aria-label="Fechar busca"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="w-9 h-9 flex items-center justify-center rounded-xl bg-white dark:bg-[#05363F] border border-[#DCEEEF] dark:border-[#0E4A54] text-[#043840] dark:text-white hover:bg-[#E7F4F5] dark:hover:bg-[#084A56] transition-all"
                aria-label="Buscar ativo"
                title="Buscar ativo B3"
              >
                <Search className="w-4 h-4" />
              </button>
            )}

            {searchOpen && searchQuery.trim() && (
              <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl bg-white dark:bg-[#032A32] text-[#043840] dark:text-white border border-[#DCEEEF] dark:border-[#0E4A54] shadow-2xl p-1.5 z-50">
                {searchMatches.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab('investir', 'buscar');
                      setSearchOpen(false);
                    }}
                    className="w-full px-3 py-2.5 text-left text-xs font-semibold text-[#4E6F75] dark:text-[#9AC9CE] hover:bg-[#F2F9F9] dark:hover:bg-[#064550] rounded-xl"
                  >
                    Nenhum ticker local encontrado. Abrir busca avançada →
                  </button>
                ) : (
                  searchMatches.map((a) => (
                    <button
                      key={a.ticker}
                      type="button"
                      onClick={() => {
                        onSelectAsset(a.ticker);
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full px-3 py-2 rounded-xl hover:bg-[#F2F9F9] dark:hover:bg-[#064550] flex items-center justify-between gap-2 text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold">{a.ticker}</p>
                        <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE] truncate">
                          {a.name}
                        </p>
                      </div>
                      <span className="text-xs font-bold tabular-nums shrink-0">
                        {formatBRL(a.price, hideValues)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Selo Jornada / Nível + Moedas (Desktop) */}
          <button
            type="button"
            onClick={() => onSelectTab('conecta', 'jornada')}
            className="hidden xl:flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#D2F5F7] dark:bg-[#084A56] border border-[#B7E9EC] dark:border-[#0E4A54] text-[#033D46] dark:text-[#7CE8EC] text-xs font-extrabold hover:brightness-95 active:scale-95 transition-all whitespace-nowrap"
            title="Abrir Jornada Nilo e recompensas"
          >
            <Trophy className="w-3.5 h-3.5 text-[#007E89] dark:text-[#00D2D6]" />
            <span>Nível {level}</span>
            <span className="opacity-45">·</span>
            <Coins className="w-3.5 h-3.5 text-[#D99B26]" />
            <span className="tabular-nums">{coins}</span>
          </button>

          {/* Atalho Carteira (Desktop) */}
          <button
            type="button"
            onClick={() => onSelectTab('investir', 'carteira')}
            className={`hidden lg:flex items-center gap-1.5 h-9 px-3.5 rounded-xl border text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'investir'
                ? 'bg-[#033D46] border-[#033D46] text-white dark:bg-[#00B8BD] dark:border-[#00B8BD] dark:text-[#022A31] shadow-xs'
                : 'bg-white dark:bg-[#05363F] border-[#DCEEEF] dark:border-[#0E4A54] text-[#043840] dark:text-white hover:bg-[#E7F4F5] dark:hover:bg-[#084A56]'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Carteira</span>
          </button>

          {/* Botão Instalar App Android / iOS */}
          <PWAInstallButton compact />

          {/* Ocultar valores (Desktop) */}
          <button
            type="button"
            onClick={onToggleHideValues}
            className="hidden lg:flex w-9 h-9 items-center justify-center rounded-xl bg-white dark:bg-[#05363F] border border-[#DCEEEF] dark:border-[#0E4A54] text-[#043840] dark:text-white hover:bg-[#E7F4F5] dark:hover:bg-[#084A56] active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8BD]"
            aria-label={hideValues ? 'Mostrar valores' : 'Ocultar valores'}
            title={hideValues ? 'Mostrar valores' : 'Ocultar valores'}
          >
            {hideValues ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>

          {/* Tema claro/escuro (Tablet e Desktop) */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-w-[48px] min-h-[48px] lg:min-w-0 lg:min-h-0 lg:w-9 lg:h-9 hidden sm:flex items-center justify-center rounded-full lg:rounded-xl bg-white dark:bg-[#05363F] border border-[#DCEEEF] dark:border-[#0E4A54] text-[#043840] dark:text-white hover:bg-[#E7F4F5] dark:hover:bg-[#084A56] active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8BD]"
            aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Sino de Notificações */}
          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative min-w-[48px] min-h-[48px] lg:min-w-0 lg:min-h-0 lg:w-9 lg:h-9 flex items-center justify-center rounded-full lg:rounded-xl text-[#043840] dark:text-white lg:bg-white lg:dark:bg-[#05363F] lg:border lg:border-[#DCEEEF] lg:dark:border-[#0E4A54] hover:bg-[#E7F4F5] dark:hover:bg-[#084A56] active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8BD]"
            aria-label={`Notificações (${unreadNotifications} não lidas)`}
          >
            <Bell className="w-5 h-5 lg:w-4 lg:h-4" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1.5 right-1.5 lg:-top-1 lg:-right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#007E89] dark:bg-[#00D2D6] text-white dark:text-[#022A31] text-[10px] font-extrabold flex items-center justify-center tabular-nums shadow-sm">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </button>

          {/* Mobile: Botão Conta / Login circular clean como na referência */}
          <button
            type="button"
            onClick={onOpenAuth}
            className={`lg:hidden min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8BD] ${
              isAuthenticated
                ? 'bg-[#00B8BD] text-[#022A31] shadow-sm'
                : 'bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31] shadow-sm'
            }`}
            aria-label={isAuthenticated ? 'Conta Google conectada' : 'Entrar ou gerenciar conta'}
            title={isAuthenticated ? 'Conta Google conectada' : 'Entrar no Nilo'}
          >
            <User className="w-5 h-5" />
          </button>

          {/* Desktop: Pill Conta + Menu rápido */}
          <div className="relative hidden lg:block">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              className="h-9 pl-2.5 pr-1.5 rounded-full bg-white dark:bg-[#05363F] border border-[#DCEEEF] dark:border-[#0E4A54] hover:bg-[#E7F4F5] dark:hover:bg-[#084A56] flex items-center gap-2 transition-all"
              aria-label="Abrir menu da conta"
            >
              <MenuIcon className="w-4 h-4 text-[#4E6F75] dark:text-[#DCF5F7]" />
              <span
                className={`w-7 h-7 rounded-full text-[11px] font-extrabold flex items-center justify-center ${
                  isAuthenticated
                    ? 'bg-[#00B8BD] text-[#022A31]'
                    : 'bg-[#033D46] text-white dark:bg-[#00B8BD] dark:text-[#022A31]'
                }`}
              >
                {initials}
              </span>
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl bg-white dark:bg-[#032A32] border border-[#DCEEEF] dark:border-[#0E4A54] shadow-2xl p-2 z-50">
                <div className="px-3 py-2 border-b border-[#DCEEEF] dark:border-white/10 mb-1">
                  <p className="text-xs font-extrabold text-[#043840] dark:text-white truncate">{userName}</p>
                  <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE]">
                    {isAuthenticated ? 'Conta Google sincronizada' : 'Modo local ativo'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('menu', 'avatar');
                    setProfileMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#043840] dark:text-white hover:bg-[#F2F9F9] dark:hover:bg-[#064550] flex items-center justify-between"
                >
                  <span>Meu Avatar e Loja</span>
                  <span className="text-[11px] text-[#007E89] dark:text-[#F6C85F] font-bold">{coins} moedas</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenAssistant();
                    setProfileMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#043840] dark:text-white hover:bg-[#F2F9F9] dark:hover:bg-[#064550] flex items-center gap-2"
                >
                  <Bot className="w-3.5 h-3.5 text-[#007E89] dark:text-[#00D2D6]" />
                  <span>Assistente Educativo Nilo</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenAuth();
                    setProfileMenuOpen(false);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-[#007E89] dark:text-[#00D2D6] hover:bg-[#F2F9F9] dark:hover:bg-[#064550]"
                >
                  {isAuthenticated ? 'Conta Google & Nuvem' : 'Entrar com Google'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenProfile();
                    setProfileMenuOpen(false);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-[#043840] dark:text-white hover:bg-[#F2F9F9] dark:hover:bg-[#064550]"
                >
                  Configurações e Backup
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export const DesktopTickerTape: React.FC<{
  assets: Asset[];
  hideValues: boolean;
  onSelectAsset: (ticker: string) => void;
}> = ({ assets, hideValues, onSelectAsset }) => {
  const tickerList = assets.slice(0, 14);
  if (tickerList.length === 0) return null;

  const loopItems = [...tickerList, ...tickerList];

  return (
    <div
      aria-label="Cotações rápidas da B3"
      className="hidden lg:block w-full bg-[#E7F4F5] dark:bg-[#02242A] border-b border-[#DCEEEF] dark:border-[#0E4A54] text-[#043840] dark:text-white overflow-hidden select-none"
    >
      <div className="animate-nilo-ticker py-2">
        {loopItems.map((asset, idx) => (
          <button
            key={`${asset.ticker}-${idx}`}
            type="button"
            onClick={() => onSelectAsset(asset.ticker)}
            className="inline-flex items-center gap-2 px-5 border-r border-[#CFE5E7] dark:border-white/10 hover:bg-white/60 dark:hover:bg-white/5 transition-colors text-xs whitespace-nowrap"
          >
            <span className="font-display font-extrabold text-[#033D46] dark:text-white">{asset.ticker}</span>
            <span className="font-mono-num text-[#4E6F75] dark:text-[#DCF5F7]">
              {formatBRL(asset.price, hideValues)}
            </span>
            <span
              className={`font-bold tabular-nums ${
                asset.dayChangePct >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatPercent(asset.dayChangePct, true, hideValues)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

const NAV_ITEMS: { id: MainTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'inicio', label: 'Início', Icon: Home },
  { id: 'bolso', label: 'Bolso', Icon: Wallet },
  { id: 'investir', label: 'Investir', Icon: TrendingUp },
  { id: 'conecta', label: 'Conecta', Icon: Users },
  { id: 'menu', label: 'Menu', Icon: LayoutGrid },
];

export const BottomTabBar: React.FC<{
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
}> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="Navegação principal"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#03262D]/95 backdrop-blur-md border-t border-[#E2EFF0] dark:border-[#0E4A54] shadow-[0_-2px_16px_rgba(3,69,79,0.05)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-[64px] max-w-xl mx-auto px-1.5 items-center">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className="flex flex-col items-center justify-center min-h-[48px] min-w-[48px] px-1 active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B8BD] rounded-xl"
              aria-current={isActive ? 'page' : undefined}
            >
              <span
                className={`flex items-center justify-center w-12 h-7 rounded-full transition-colors ${
                  isActive
                    ? 'bg-[#E4F5F6] dark:bg-[#084A56] text-[#007E89] dark:text-[#00D2D6]'
                    : 'text-[#4E6F75] dark:text-[#8FBDC2]'
                }`}
              >
                <Icon className="w-[19px] h-[19px]" />
              </span>
              <span
                className={`text-[11px] leading-none mt-1 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'font-extrabold text-[#03454F] dark:text-[#00D2D6]'
                    : 'font-medium text-[#4E6F75] dark:text-[#8FBDC2]'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
