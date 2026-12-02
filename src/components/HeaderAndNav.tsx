import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Coins,
  Eye,
  EyeOff,
  Settings,
  Trophy,
  User,
} from 'lucide-react';
import { FEATURES } from '../config/features';
import { Asset, EquippedAvatar, MainTab } from '../types/nilo';
import { formatBRL, formatPercent } from '../utils/finance';
import { UserAvatarCircle } from './AvatarPortrait';
import {
  NiloAcademyIcon,
  NiloHomeIcon,
  NiloIconProps,
  NiloInvestIcon,
  NiloMenuIcon,
  NiloWalletIcon,
} from './ui/NiloIcons';

const SHOW_XP = FEATURES.xpGamification;

interface HeaderProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab, subview?: string) => void;
  canGoBack?: boolean;
  onGoBack?: () => void;
  subviewTitle?: string;
  unreadNotifications: number;
  onOpenNotifications: () => void;
  hideValues: boolean;
  onToggleHideValues: () => void;
  avatar: EquippedAvatar;
  userName: string;
  level?: number;
  coins?: number;
  assets?: Asset[];
  onSelectAsset?: (ticker: string) => void;
  onOpenAuth?: () => void;
  authUser?: { uid: string; email: string; displayName: string; provider?: string } | null;
  syncStatusMessage?: string;
}

const PRIMARY_NAV_ITEMS: {
  id: MainTab;
  label: string;
  Icon: React.ComponentType<NiloIconProps>;
}[] = [
  { id: 'inicio', label: 'Início', Icon: NiloHomeIcon },
  { id: 'financas', label: 'Finanças', Icon: NiloWalletIcon },
  { id: 'investir', label: 'Investir', Icon: NiloInvestIcon },
  { id: 'academia', label: 'Academia', Icon: NiloAcademyIcon },
];

export const TopHeader: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  unreadNotifications,
  onOpenNotifications,
  hideValues,
  onToggleHideValues,
  avatar,
  userName,
  level = 1,
  coins = 0,
  onOpenAuth,
  authUser,
  syncStatusMessage = '',
}) => {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 pt-[env(safe-area-inset-top)] bg-superficie text-texto border-b border-borda-sutil"
    >
      {/* Linha principal do topo: 56px — Esquerda: Perfil | Centro: "nilo." | Direita: Sino + Menu */}
      <div className="nilo-container h-14 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        {/* Esquerda: Símbolo do perfil com círculo petróleo + mascote */}
        <div className="relative flex items-center justify-start">
          <button
            type="button"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            aria-label="Abrir perfil e privacidade"
            aria-expanded={profileMenuOpen}
            title="Perfil e privacidade"
            className="min-w-[44px] min-h-[44px] -ml-1 flex items-center justify-center rounded-full active:scale-[0.97] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
          >
            <UserAvatarCircle
              avatar={avatar}
              size={36}
              className="border-2 border-petroleo"
            />
          </button>

          {profileMenuOpen && (
            <div className="absolute left-0 top-full mt-2 w-64 rounded-[16px] bg-superficie text-texto border border-borda-sutil shadow-lg p-2 z-50 space-y-1">
              <div className="px-3 py-2 border-b border-divisor">
                <p className="text-[13px] font-bold text-petroleo truncate">
                  {userName || 'Investidor'}
                </p>
                <p className="text-[11px] text-texto-secundario truncate">
                  {authUser?.provider && authUser.provider !== 'demo'
                    ? authUser.email
                    : 'Conta e privacidade'}
                </p>
              </div>

              <button
                type="button"
                onClick={onToggleHideValues}
                className="nilo-botao w-full min-h-[44px] px-3 py-2 rounded-xl hover:bg-fundo flex items-center justify-between gap-2 text-left text-[13px] font-medium text-texto transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  {hideValues ? (
                    <Eye size={20} className="text-petroleo shrink-0" />
                  ) : (
                    <EyeOff size={20} className="text-petroleo shrink-0" />
                  )}
                  <span>{hideValues ? 'Mostrar valores' : 'Ocultar valores'}</span>
                </span>
                <span
                  className={`text-[11px] font-bold ${
                    hideValues ? 'text-dourado-texto' : 'text-texto-secundario'
                  }`}
                >
                  {hideValues ? 'Oculto' : 'Visível'}
                </span>
              </button>

              {onOpenAuth && (
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onOpenAuth();
                  }}
                  className="nilo-botao w-full min-h-[44px] px-3 py-2 rounded-xl hover:bg-fundo flex items-center gap-2.5 text-left text-[13px] font-medium text-texto transition-colors"
                >
                  <User size={20} className="text-petroleo shrink-0" />
                  <span>
                    {authUser?.provider && authUser.provider !== 'demo'
                      ? 'Conta Google & Nuvem'
                      : 'Conta e Sincronização'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onSelectTab('menu', 'configuracoes');
                }}
                className="nilo-botao w-full min-h-[44px] px-3 py-2 rounded-xl hover:bg-fundo flex items-center gap-2.5 text-left text-[13px] font-medium text-texto transition-colors"
              >
                <Settings size={20} className="text-petroleo shrink-0" />
                <span>Configurações e Instalar</span>
              </button>
            </div>
          )}
        </div>

        {/* Centro: wordmark "nilo." com ponto em dourado */}
        <button
          type="button"
          onClick={() => {
            setProfileMenuOpen(false);
            onSelectTab('inicio');
          }}
          className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
          aria-label="Ir para Início Nilo"
        >
          <span className="text-[22px] font-bold tracking-tight text-petroleo leading-none">
            nilo<span className="text-dourado">.</span>
          </span>
        </button>

        {/* Direita: Status de sincronização + Sino + Menu */}
        <div className="flex items-center justify-end gap-1">
          {syncStatusMessage && (
            <span
              role="status"
              aria-live="polite"
              className="hidden sm:inline-flex items-center max-w-[140px] truncate px-2 py-1 rounded-full bg-superficie-suave border border-borda-sutil text-[11px] font-semibold text-petroleo"
              title={syncStatusMessage}
            >
              {syncStatusMessage}
            </span>
          )}
          {SHOW_XP && (
            <button
              type="button"
              onClick={() => onSelectTab('academia', 'jornada')}
              className="hidden xl:flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-fundo text-petroleo text-[12px] font-semibold whitespace-nowrap"
              title="Jornada Nilo"
            >
              <Trophy size={18} />
              <span>Nível {level}</span>
              <span aria-hidden="true">·</span>
              <Coins size={18} />
              <span className="nilo-numero">{coins}</span>
            </button>
          )}

          {/* Sino de Notificações */}
          <button
            type="button"
            onClick={() => {
              setProfileMenuOpen(false);
              onOpenNotifications();
            }}
            className="relative min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-full text-petroleo hover:bg-fundo active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
            aria-label={`Notificações (${unreadNotifications} não lidas)`}
          >
            <Bell size={22} strokeWidth={1.75} />
            {unreadNotifications > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-dourado text-texto text-[10px] font-bold flex items-center justify-center nilo-numero">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </button>

          {/* Botão Menu */}
          <button
            type="button"
            onClick={() => {
              setProfileMenuOpen(false);
              onSelectTab('menu', 'hub');
            }}
            className={`min-w-[44px] min-h-[44px] w-11 h-11 -mr-1 flex items-center justify-center rounded-full transition-all active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao ${
              activeTab === 'menu'
                ? 'bg-petroleo text-superficie'
                : 'text-petroleo hover:bg-fundo'
            }`}
            aria-label="Abrir Menu"
            aria-current={activeTab === 'menu' ? 'page' : undefined}
            title="Menu e configurações"
          >
            <NiloMenuIcon size={24} />
          </button>
        </div>
      </div>

      {/* Computador (>= 768px): navegação horizontal para os 4 itens principais dentro de .nilo-container */}
      <nav
        aria-label="Navegação principal"
        className="hidden md:block border-t border-divisor bg-superficie"
      >
        <div className="nilo-container flex items-center justify-center gap-2 py-1">
          {PRIMARY_NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onSelectTab(id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`nilo-botao min-h-[44px] px-4 rounded-xl text-[13px] flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao ${
                  isActive
                    ? 'font-bold text-superficie bg-petroleo'
                    : 'font-semibold text-texto-secundario hover:text-petroleo hover:bg-fundo'
                }`}
              >
                <Icon size={24} filled={isActive} className="shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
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

  return (
    <section
      aria-label="Faixa de cotações"
      className="w-full bg-superficie border-b border-divisor text-texto"
    >
      <div className="nilo-container flex flex-nowrap items-center overflow-x-auto no-scrollbar py-0.5">
        {tickerList.map((asset) => {
          const isPositive = asset.dayChangePct >= 0;
          const pctText = formatPercent(asset.dayChangePct, true, hideValues).replace(/^-/, '−');
          return (
            <button
              key={asset.ticker}
              type="button"
              onClick={() => onSelectAsset(asset.ticker)}
              className="min-h-[44px] inline-flex shrink-0 items-center gap-2 px-3.5 border-r border-divisor last:border-r-0 hover:bg-fundo transition-colors text-[12px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
            >
              <span className="font-bold text-petroleo">{asset.ticker}</span>
              <span className="nilo-numero font-medium text-texto-secundario">
                {formatBRL(asset.price, hideValues)}
              </span>
              <span
                className={`font-semibold nilo-numero inline-flex items-center gap-0.5 ${
                  isPositive ? 'text-positivo' : 'text-negativo'
                }`}
              >
                {isPositive ? (
                  <ArrowUp size={12} aria-hidden="true" />
                ) : (
                  <ArrowDown size={12} aria-hidden="true" />
                )}
                <span>{pctText}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export const BottomTabBar: React.FC<{
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
}> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="Navegação inferior"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-superficie border-t border-borda-sutil rounded-t-[20px] shadow-[0_-4px_16px_rgba(3,69,79,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="min-h-[64px] max-w-xl mx-auto px-3 py-1.5 grid grid-cols-4 items-center gap-1.5">
        {PRIMARY_NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              className={`nilo-botao relative flex flex-col items-center justify-center gap-1 min-h-[48px] min-w-[44px] py-1.5 px-2 rounded-2xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao ${
                isActive
                  ? 'bg-petroleo text-superficie'
                  : 'text-texto-secundario hover:text-petroleo hover:bg-fundo'
              }`}
            >
              <Icon size={24} filled={isActive} className={isActive ? 'text-superficie' : ''} />
              <span
                className={`text-[11px] leading-none whitespace-nowrap ${
                  isActive ? 'font-bold text-superficie' : 'font-semibold text-texto-secundario'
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
