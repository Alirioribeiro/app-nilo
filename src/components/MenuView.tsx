import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  Check,
  ChevronRight,
  Coins,
  Compass,
  Download,
  Glasses,
  HardHat,
  HelpCircle,
  LogIn,
  Moon,
  PiggyBank,
  Plus,
  Receipt,
  Repeat,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Shirt,
  ShoppingBag,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  TrendingUp,
  Upload,
  User,
  Wallet,
  Watch,
} from 'lucide-react';
import { STORE_CATALOG } from '../data/initialState';
import {
  EquippedAvatar,
  MainTab,
  NiloAppState,
  OtherAssetItem,
  StoreItem,
  ThemeMode,
  UserProfile,
} from '../types/nilo';
import { formatBRL, getLevelInfo } from '../utils/finance';
import { Avatar3DViewer } from './Avatar3DViewer';
import { AvatarPortrait, AvatarItemThumbnail, NiloMascotLogo } from './AvatarPortrait';
import { AVATAR_LAYERS, hasAvatarArt } from '../data/avatarAssets';
import { PWAInstallCard } from './PWAInstallButton';

export type MenuSubView =
  | 'hub'
  | 'avatar'
  | 'loja'
  | 'conquistas'
  | 'outros_bens'
  | 'configuracoes'
  | 'ajuda'
  | 'legal';

interface MenuViewProps {
  state: NiloAppState;
  subView: MenuSubView;
  onChangeSubView: (v: MenuSubView) => void;
  onNavigateTab: (tab: MainTab, sub?: string) => void;
  onOpenNotifications: () => void;
  onOpenAssistant: () => void;
  onBuyStoreItem: (item: StoreItem) => { ok: boolean; message: string };
  onEquipItem: (item: StoreItem) => void;
  onUpdateAvatarSettings: (patch: Partial<EquippedAvatar>) => void;
  onUpdateProfile: (profile: UserProfile) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onAddOtherAsset: (item: Omit<OtherAssetItem, 'id'>) => void;
  onDeleteOtherAsset: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonStr: string) => { ok: boolean; message: string };
  onResetAllData: () => void;
  authUser: { uid: string; email: string; displayName: string } | null;
  authError: string;
  onOpenAuth?: () => void;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
}

const ITEM_SWATCH_COLORS: Record<string, string> = {
  roupa_moletom_turquesa: '#007E89',
  roupa_terno_petroleo: '#033038',
  roupa_camiseta_b3: '#E4F5F6',
  roupa_jaqueta_estrategista: '#4E3728',
  acessorio_oculos_classico: '#1C2E36',
  acessorio_relogio_dourado: '#E8A82C',
  acessorio_mochila_explorador: '#D97B29',
  acessorio_chapeu_mestre: '#00B8BD',
  cenario_turquesa_nilo: '#03454F',
  cenario_escritorio_paulista: '#0A5368',
  cenario_biblioteca_valor: '#13464A',
};

export const MenuView: React.FC<MenuViewProps> = ({
  state,
  subView,
  onChangeSubView,
  onNavigateTab,
  onOpenNotifications,
  onOpenAssistant,
  onBuyStoreItem,
  onEquipItem,
  onUpdateAvatarSettings,
  onUpdateProfile,
  onSetTheme,
  onAddOtherAsset,
  onDeleteOtherAsset,
  onExportBackup,
  onImportBackup,
  onResetAllData,
  authUser,
  authError,
  onOpenAuth,
  onSignInGoogle,
  onSignOutGoogle,
}) => {
  const [storeFilter, setStoreFilter] = useState<'todos' | StoreItem['category']>('todos');
  const [storeFeedback, setStoreFeedback] = useState('');
  const [celebrating, setCelebrating] = useState(false);
  const celebrateTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(celebrateTimer.current), []);
  const [tryOn, setTryOn] = useState<{ id: string; sequence: number } | null>(null);
  const [avatarTab, setAvatarTab] = useState<'roupa' | 'acessorio' | 'cenario' | 'avatar'>('roupa');

  // Outros bens form
  const [otherName, setOtherName] = useState('');
  const [otherCat, setOtherCat] = useState('Liquidez / Caixa');
  const [otherVal, setOtherVal] = useState('');

  // Profile & Backup state
  const [profileDraft, setProfileDraft] = useState<UserProfile>(state.profile);
  const [profileMsg, setProfileMsg] = useState('');
  const [backupMsg, setBackupMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const levelInfo = getLevelInfo(state.gamification.xp);

  const isEquipped = (item: StoreItem): boolean => {
    if (item.category === 'avatar') return state.avatar.characterId === item.characterId;
    if (item.category === 'roupa') return state.avatar.outfitId === item.id;
    if (item.category === 'acessorio') return state.avatar.accessoryId === item.id;
    if (item.category === 'cenario') return state.avatar.scenarioId === item.id;
    return false;
  };

  const handleStoreAction = (item: StoreItem) => {
    if (item.category === 'avatar' && item.characterId && !hasAvatarArt(item.characterId)) return;
    const unlocked = state.gamification.unlockedItems.includes(item.id) || item.price === 0;
    if (unlocked) {
      if (item.category !== 'medalha') {
        onEquipItem(item);
        setStoreFeedback(`${item.name} equipado com sucesso.`);
      }
      return;
    }
    const res = onBuyStoreItem(item);
    setStoreFeedback(res.message);
  };

  if (subView === 'avatar') {
    const activeCharacter = STORE_CATALOG.find(
      (i) => i.category === 'avatar' && i.characterId === state.avatar.characterId && hasAvatarArt(i.characterId)
    );
    const unlockedForTab = STORE_CATALOG.filter(
      (i) =>
        i.category === avatarTab &&
        (i.price === 0 || state.gamification.unlockedItems.includes(i.id))
    );

    const renderWardrobeIcon = (item: StoreItem) => {
      if (item.category === 'roupa') return <Shirt className="w-5 h-5 text-white" />;
      if (item.category === 'acessorio') {
        if (item.id === 'acessorio_relogio_dourado') return <Watch className="w-5 h-5 text-white" />;
        if (item.id === 'acessorio_mochila_explorador') return <Compass className="w-5 h-5 text-white" />;
        if (item.id === 'acessorio_chapeu_mestre') return <HardHat className="w-5 h-5 text-white" />;
        return <Glasses className="w-5 h-5 text-white" />;
      }
      if (item.id === 'cenario_escritorio_paulista') return <Building2 className="w-5 h-5 text-white" />;
      if (item.id === 'cenario_biblioteca_valor') return <BookOpen className="w-5 h-5 text-white" />;
      return <Sparkles className="w-5 h-5 text-white" />;
    };

    return (
      <div className="space-y-3">
        {/* Estúdio do Avatar coeso com tema claro/escuro */}
        <div className="rounded-[24px] bg-white dark:bg-[#052E36] text-[#03454F] dark:text-white p-3.5 sm:p-4 border border-[#E2EFF0] dark:border-[#0E4A54] space-y-3">
          <div className="rounded-2xl overflow-hidden">
            <Avatar3DViewer
              avatar={state.avatar}
              celebrating={celebrating}
              heightClass="h-44 sm:h-48"
              onTriggerCelebrate={() => {
                if (!state.avatar.animationsEnabled) return;
                window.clearTimeout(celebrateTimer.current);
                setCelebrating(true);
                celebrateTimer.current = window.setTimeout(() => setCelebrating(false), 950);
              }}
            />
          </div>

          <div className="text-center space-y-0.5">
            <h2 className="font-display text-xl font-extrabold tracking-tight text-[#03454F] dark:text-white">
              {activeCharacter?.name.replace(' (Padrão)', '') ?? 'Nilo'}
            </h2>
            <p className="text-xs font-semibold text-[#007E89] dark:text-[#9DE2E8] tabular-nums">
              Nível {levelInfo.level} · {state.gamification.xp} XP · {state.gamification.coins} moedas
            </p>
          </div>

          {/* Controles rápidos de exibição */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateAvatarSettings({
                  animationsEnabled: !state.avatar.animationsEnabled,
                })
              }
              className="min-h-[48px] sm:min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] hover:bg-[#E4F5F6] dark:hover:bg-[#083842] text-xs font-semibold"
            >
              Animações: {state.avatar.animationsEnabled ? 'Ativas' : 'Pausadas'}
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateAvatarSettings({ showOnHome: !state.avatar.showOnHome })
              }
              className="min-h-[48px] sm:min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] hover:bg-[#E4F5F6] dark:hover:bg-[#083842] text-xs font-semibold"
            >
              Início: {state.avatar.showOnHome ? 'Visível' : 'Oculto'}
            </button>
            <button
              type="button"
              onClick={() => onChangeSubView('loja')}
              className="min-h-[48px] sm:min-h-[38px] px-4 py-1.5 rounded-full bg-[#007E89] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-extrabold flex items-center gap-1"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Loja de Avatares
            </button>
          </div>

          {/* Segmented Bar: Roupas | Acessórios | Cenários | Personagens */}
          <div className="p-1 rounded-full bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] grid grid-cols-4 items-center gap-1">
            {(
              [
                ['roupa', 'Roupas', 'Roupas'],
                ['acessorio', 'Acessórios', 'Acessór.'],
                ['cenario', 'Cenários', 'Cenários'],
                ['avatar', 'Personagens', 'Avatares'],
              ] as const
            ).map(([cat, label, shortLabel]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setAvatarTab(cat)}
                className={`min-h-[48px] sm:min-h-[38px] px-1 sm:px-2 py-1.5 rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap truncate transition-all ${
                  avatarTab === cat
                    ? 'bg-[#007E89] dark:bg-[#00B8BD] text-white dark:text-[#022A31]'
                    : 'text-[#4E6F75] dark:text-[#DCF5F7] hover:bg-white/70 dark:hover:bg-white/10'
                }`}
              >
                <span className="sm:hidden">{shortLabel}</span>
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          {/* Cards visuais inferiores estilo guarda-roupa */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {unlockedForTab.map((item) => {
              const eq = isEquipped(item);
              const swatch = ITEM_SWATCH_COLORS[item.id] ?? '#007E89';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onEquipItem(item)}
                  disabled={item.category === 'avatar' && !!item.characterId && !hasAvatarArt(item.characterId)}
                  className={`rounded-2xl p-2.5 border text-left transition-all flex flex-col items-center gap-1.5 ${
                    eq
                      ? 'bg-[#D2F5F7] dark:bg-[#084A56] border-[#007E89] dark:border-[#00D2D6] shadow-xs'
                      : 'bg-[#EEF6F7] dark:bg-[#03262D] border-[#E2EFF0] dark:border-[#0E4A54] hover:border-[#00B8BD]/50'
                  }`}
                >
                  {item.category === 'avatar' && item.characterId ? (
                    <AvatarPortrait
                      avatar={{ ...state.avatar, characterId: item.characterId }}
                      size="sm"
                    />
                  ) : (
                    <div
                      className="relative w-11 h-11 rounded-xl border border-[#E2EFF0] dark:border-white/25 flex items-center justify-center shadow-inner"
                      style={{ backgroundColor: swatch }}
                    >
                      {AVATAR_LAYERS[item.id] ? <AvatarItemThumbnail itemId={item.id} /> : renderWardrobeIcon(item)}
                      {eq && (
                        <span className="absolute -right-1.5 -top-1.5 w-4 h-4 rounded-full bg-[#033D46] dark:bg-[#00D2D6] text-white dark:text-[#02242A] flex items-center justify-center shadow">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  )}
                  <span className="text-[11px] font-bold text-center text-[#043840] dark:text-white leading-tight line-clamp-2">
                    {item.name}
                  </span>
                  {item.characterId && !hasAvatarArt(item.characterId) && <span className="text-[10px]">Arte em preparação</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (subView === 'loja') {
    const items = STORE_CATALOG.filter(
      (i) => storeFilter === 'todos' || i.category === storeFilter
    );
    return (
      <div className="space-y-4">
        <div className="rounded-[24px] bg-white dark:bg-[#052E36] text-[#043840] dark:text-white p-5 flex flex-wrap items-center justify-between gap-4 border border-[#E2EFF0] dark:border-[#0E4A54] shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
          <div>
            <h2 className="font-display text-xl font-extrabold">Loja de Avatares</h2>
            <p className="text-xs text-[#4E6F75] dark:text-[#9DE2E8]">
              Desbloqueie novos personagens e itens cosméticos com suas moedas.
            </p>
          </div>
          <div className="rounded-full bg-[#D2F5F7] dark:bg-[#084A56] border border-[#E2EFF0] dark:border-[#0E4A54] px-4 py-2 flex items-center gap-2 tabular-nums">
            <Coins className="w-5 h-5 text-[#D99B26]" />
            <span className="font-display text-lg font-extrabold text-[#033D46] dark:text-[#F6C85F]">
              {state.gamification.coins}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {(
            [
              ['todos', 'Todos'],
              ['avatar', 'Avatares'],
              ['roupa', 'Roupas'],
              ['acessorio', 'Acessórios'],
              ['cenario', 'Cenários'],
              ['medalha', 'Medalhas'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStoreFilter(id)}
              className={`min-h-[48px] sm:min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                storeFilter === id
                  ? 'bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31] shadow-xs'
                  : 'bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] text-[#4E6F75] dark:text-[#E4F5F6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {storeFeedback && (
          <div className="rounded-xl bg-[#D2F5F7] dark:bg-[#084A56] px-4 py-2.5 text-xs font-bold text-[#043840] dark:text-white">
            {storeFeedback}
          </div>
        )}

        {/* Showcase cards em 2 colunas no mobile / 3 colunas no desktop igual à Loja de Avatares da foto */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {items.map((item) => {
            const unlocked =
              state.gamification.unlockedItems.includes(item.id) || item.price === 0;
            const equipped = isEquipped(item);
            const canAfford = state.gamification.coins >= item.price;

            const available = !item.characterId || hasAvatarArt(item.characterId);
            const testing = tryOn?.id === item.id;
            const previewAvatar: EquippedAvatar = {
              ...state.avatar,
              ...(item.characterId ? { characterId: item.characterId } : {}),
              ...(item.category === 'roupa' ? { outfitId: item.id } : {}),
              ...(item.category === 'acessorio' ? { accessoryId: item.id } : {}),
              ...(item.category === 'cenario' ? { scenarioId: item.id } : {}),
            };
            return (
              <article
                key={item.id}
                className={`rounded-[24px] bg-white dark:bg-[#052E36] text-[#043840] dark:text-white p-3.5 border text-center flex flex-col items-center justify-between gap-3 transition-all active:scale-[0.98] shadow-[0_2px_10px_rgba(3,61,70,0.04)] ${
                  equipped
                    ? 'border-[#007E89] dark:border-[#00D2D6] ring-2 ring-[#00B8BD]/30'
                    : 'border-[#E2EFF0] dark:border-[#0E4A54] hover:border-[#00B8BD]/60'
                }`}
              >
                <div className="w-full flex flex-col items-center gap-2">
                  {item.category === 'avatar' && item.characterId ? (
                    <div className="w-full flex justify-center">
                      <AvatarPortrait
                        key={testing ? tryOn?.sequence : 0}
                        avatar={previewAvatar}
                        size="md"
                        preview
                      />
                    </div>
                  ) : (
                    <div
                      className="w-20 h-20 rounded-2xl border border-[#E2EFF0] dark:border-[#00D2D6]/30 flex items-center justify-center shadow-inner"
                      style={{
                        backgroundColor: ITEM_SWATCH_COLORS[item.id] ?? '#03505C',
                      }}
                    >
                      {AVATAR_LAYERS[item.id] ? <AvatarItemThumbnail itemId={item.id} /> : <ShoppingBag className="w-8 h-8 text-white" />}
                    </div>
                  )}

                  <div>
                    <h3 className="font-display text-sm font-extrabold text-[#043840] dark:text-white leading-tight">
                      {item.name}
                    </h3>
                    <p className="text-[11px] text-[#4E6F75] dark:text-[#9DE2E8]/85 mt-0.5 line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                </div>

                {!available && <p className="text-[11px] font-semibold text-[#4E6F75] dark:text-[#9DE2E8]">Arte em preparação · prévia da coruja</p>}
                {AVATAR_LAYERS[item.id]?.provisional && <p className="text-[11px] text-[#4E6F75] dark:text-[#9DE2E8]">Arte provisória{item.category === 'roupa' ? ' · variação de cor do moletom' : ''}</p>}
                {item.category !== 'medalha' && <button type="button" disabled={!available} onClick={() => setTryOn(previous => ({ id: item.id, sequence: (previous?.sequence ?? 0) + 1 }))} className="w-full min-h-[40px] rounded-xl border border-[#007E89] text-[#007E89] dark:text-[#9DE2E8] text-xs font-bold disabled:opacity-50">Experimentar</button>}
                {testing && !item.characterId && item.category !== 'medalha' && <div className="w-full"><Avatar3DViewer key={tryOn?.sequence} avatar={previewAvatar} heightClass="h-36" compact celebrating /><p className="text-[10px] mt-1">Apenas prévia · não altera seus itens</p></div>}
                <button type="button" disabled={!available || (equipped || (unlocked && item.category === 'medalha'))} onClick={() => handleStoreAction(item)} className="min-h-[40px] w-full flex justify-center items-center rounded-xl focus-visible:ring-2 focus-visible:ring-[#00B8BD] disabled:opacity-60" aria-label={`${unlocked ? 'Equipar' : 'Comprar'} ${item.name}`}>
                {equipped ? (
                  <span className="w-8 h-8 rounded-full bg-emerald-500 text-white dark:text-[#02242A] flex items-center justify-center shadow-sm">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </span>
                ) : unlocked ? (
                  <span className="min-h-[34px] px-4 py-1.5 rounded-full bg-[#D2F5F7] dark:bg-[#00D2D6] text-[#033D46] dark:text-[#023842] text-xs font-extrabold inline-flex items-center justify-center">
                    {item.category === 'medalha' ? 'Desbloqueada' : 'Equipar'}
                  </span>
                ) : (
                  <span
                    className={`min-h-[34px] px-3.5 py-1 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 tabular-nums ${
                      canAfford
                        ? 'bg-[#F6C85F] text-[#02242A]'
                        : 'bg-[#EEF6F7] dark:bg-white/10 text-[#4E6F75] dark:text-[#9DE2E8]'
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5" />
                    {item.price}
                  </span>
                )}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  if (subView === 'conquistas') {
    return (
      <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-4">
        <h2 className="font-display text-lg font-extrabold text-[#03454F] dark:text-white">
          Minhas Conquistas e Marcos
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#EEF6F7] dark:bg-[#03262D] p-4">
            <p className="text-xs text-[#47636B] dark:text-[#9AC9CE]">Nível atual</p>
            <p className="font-display text-xl font-extrabold text-[#03454F] dark:text-white mt-1">
              {levelInfo.level} · {levelInfo.title}
            </p>
          </div>
          <div className="rounded-2xl bg-[#EEF6F7] dark:bg-[#03262D] p-4">
            <p className="text-xs text-[#47636B] dark:text-[#9AC9CE]">Aulas concluídas</p>
            <p className="font-display text-xl font-extrabold text-[#03454F] dark:text-white mt-1 tabular-nums">
              {state.gamification.completedLessons.length}
            </p>
          </div>
          <div className="rounded-2xl bg-[#EEF6F7] dark:bg-[#03262D] p-4">
            <p className="text-xs text-[#47636B] dark:text-[#9AC9CE]">Itens desbloqueados</p>
            <p className="font-display text-xl font-extrabold text-[#03454F] dark:text-white mt-1 tabular-nums">
              {state.gamification.unlockedItems.length}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (subView === 'outros_bens') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = Number(otherVal);
            if (!otherName.trim() || val < 0) return;
            onAddOtherAsset({
              name: otherName.trim(),
              category: otherCat,
              estimatedValue: val,
              updatedAt: new Date().toISOString().slice(0, 10),
            });
            setOtherName('');
            setOtherVal('');
          }}
          className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-3 h-fit"
        >
          <h2 className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
            Cadastrar outro bem ou reserva
          </h2>
          <input
            type="text"
            required
            placeholder="Ex.: Tesouro Direto, Imóvel, Caixa..."
            value={otherName}
            onChange={(e) => setOtherName(e.target.value)}
            className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs"
          />
          <select
            value={otherCat}
            onChange={(e) => setOtherCat(e.target.value)}
            className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs"
          >
            <option value="Liquidez / Caixa">Liquidez / Caixa</option>
            <option value="Imóveis">Imóveis</option>
            <option value="Previdência">Previdência</option>
            <option value="Outros bens">Outros bens</option>
          </select>
          <input
            type="number"
            required
            min={0}
            step="0.01"
            placeholder="Valor estimado (R$)"
            value={otherVal}
            onChange={(e) => setOtherVal(e.target.value)}
            className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs tabular-nums"
          />
          <button
            type="submit"
            className="w-full min-h-[48px] sm:min-h-[44px] rounded-xl bg-gradient-to-r from-[#007E89] to-[#00B8BD] text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Adicionar ao patrimônio
          </button>
        </form>

        <div className="lg:col-span-2 rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-3">
          <h2 className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
            Outros bens registrados
          </h2>
          <ul className="divide-y divide-[#007E89]/10">
            {state.otherAssets.map((oa) => (
              <li key={oa.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#03454F] dark:text-white">{oa.name}</p>
                  <p className="text-xs text-[#47636B] dark:text-[#9AC9CE]">
                    {oa.category} · Atualizado {oa.updatedAt}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-extrabold tabular-nums">
                    {formatBRL(oa.estimatedValue, state.hideValues)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteOtherAsset(oa.id)}
                    className="min-w-[48px] min-h-[48px] sm:min-w-[38px] sm:min-h-[38px] flex items-center justify-center rounded-xl text-rose-600 hover:bg-rose-500/10"
                    aria-label={`Excluir ${oa.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  if (subView === 'configuracoes') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateProfile(profileDraft);
              setProfileMsg('Perfil e preferências salvos.');
              setTimeout(() => setProfileMsg(''), 3000);
            }}
            className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-3"
          >
            <h2 className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
              Perfil do Investidor
            </h2>
            <label className="block text-xs font-semibold space-y-1">
              <span>Nome exibido</span>
              <input
                type="text"
                required
                value={profileDraft.name}
                onChange={(e) =>
                  setProfileDraft({ ...profileDraft, name: e.target.value })
                }
                className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54]"
              />
            </label>
            <label className="block text-xs font-semibold space-y-1">
              <span>Objetivo principal</span>
              <select
                value={profileDraft.objective}
                onChange={(e) =>
                  setProfileDraft({
                    ...profileDraft,
                    objective: e.target.value as UserProfile['objective'],
                  })
                }
                className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54]"
              >
                <option value="Renda passiva">Renda passiva</option>
                <option value="Crescimento patrimonial">Crescimento patrimonial</option>
                <option value="Estratégia híbrida">Estratégia híbrida</option>
                <option value="Proteção patrimonial">Proteção patrimonial</option>
              </select>
            </label>
            <label className="block text-xs font-semibold space-y-1">
              <span>Meta mensal de aportes (R$)</span>
              <input
                type="number"
                min={0}
                value={profileDraft.monthlyContributionGoal}
                onChange={(e) =>
                  setProfileDraft({
                    ...profileDraft,
                    monthlyContributionGoal: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full min-h-[48px] sm:min-h-[42px] px-3 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] tabular-nums"
              />
            </label>
            <label className="flex items-center gap-2.5 text-xs cursor-pointer min-h-[48px] sm:min-h-[36px]">
              <input
                type="checkbox"
                checked={profileDraft.lgpdConsentAccepted}
                onChange={(e) =>
                  setProfileDraft({
                    ...profileDraft,
                    lgpdConsentAccepted: e.target.checked,
                    lgpdConsentDate: new Date().toISOString().slice(0, 10),
                  })
                }
                className="w-5 h-5 accent-[#007E89]"
              />
              <span>Consentimento LGPD para armazenamento local no navegador</span>
            </label>
            <button
              type="submit"
              className="w-full sm:w-auto min-h-[48px] sm:min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#007E89] to-[#00B8BD] text-white text-xs font-bold"
            >
              Salvar perfil
            </button>
            {profileMsg && (
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {profileMsg}
              </p>
            )}
          </form>

          <div className="space-y-4">
            <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-3">
              <h2 className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
                Aparência e Tema
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onSetTheme('light')}
                  className={`flex-1 min-h-[48px] rounded-xl text-xs font-bold flex items-center justify-center gap-2 ${
                    state.theme === 'light'
                      ? 'bg-[#03454F] text-white'
                      : 'bg-[#EEF6F7] dark:bg-[#03262D] text-[#102F38] dark:text-[#E4F5F6]'
                  }`}
                >
                  <Sun className="w-4 h-4" />
                  Claro Turquesa
                </button>
                <button
                  type="button"
                  onClick={() => onSetTheme('dark')}
                  className={`flex-1 min-h-[48px] rounded-xl text-xs font-bold flex items-center justify-center gap-2 ${
                    state.theme === 'dark'
                      ? 'bg-[#00B8BD] text-[#023842]'
                      : 'bg-[#EEF6F7] dark:bg-[#03262D] text-[#102F38] dark:text-[#E4F5F6]'
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  Escuro Petróleo
                </button>
              </div>
            </div>

            <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-3">
              <h2 className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
                Backup JSON, Privacidade e Dados (LGPD)
              </h2>
              <p className="text-xs text-[#47636B] dark:text-[#9AC9CE]">
                Exporte ou importe backups JSON a qualquer momento.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="min-h-[48px] sm:min-h-[42px] px-4 py-2 rounded-xl bg-[#007E89] text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  Exportar JSON
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[48px] sm:min-h-[42px] px-4 py-2 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] text-[#03454F] dark:text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" />
                  Importar JSON
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const res = onImportBackup(String(reader.result ?? ''));
                      setBackupMsg(res.message);
                    };
                    reader.readAsText(file);
                    e.target.value = '';
                  }}
                />
              </div>

              {backupMsg && (
                <p className="text-xs font-semibold text-[#007E89] dark:text-[#00D2D6]">
                  {backupMsg}
                </p>
              )}

              <div className="pt-2 border-t border-[#007E89]/15">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="min-h-[48px] sm:min-h-[40px] px-3.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Excluir dados locais / Restaurar padrão
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
                      Confirmar reinício dos dados?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onResetAllData();
                        setConfirmReset(false);
                        setBackupMsg('Dados locais reiniciados.');
                      }}
                      className="min-h-[48px] sm:min-h-[38px] px-3.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="min-h-[48px] sm:min-h-[38px] px-3.5 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] text-xs font-bold"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-3">
              <h2 className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
                Conta Google e Sincronização em Nuvem
              </h2>
              {authUser ? (
                <div className="space-y-2.5">
                  <p className="text-xs text-[#102F38] dark:text-[#E4F5F6]">
                    Conectado como <strong>{authUser.displayName}</strong> ({authUser.email}). Seus dados sincronizam automaticamente.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {onOpenAuth && (
                      <button
                        type="button"
                        onClick={onOpenAuth}
                        className="min-h-[48px] sm:min-h-[42px] px-4 py-2 rounded-xl bg-[#007E89] text-white text-xs font-bold"
                      >
                        Gerenciar conta e LGPD
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void onSignOutGoogle()}
                      className="min-h-[48px] sm:min-h-[42px] px-4 py-2 rounded-xl bg-[#03454F] text-white text-xs font-bold"
                    >
                      Sair da conta Google
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs text-[#47636B] dark:text-[#9AC9CE]">
                    Entre com sua conta Google para sincronizar sua carteira, metas e avatar na nuvem e publicar no Conecta.
                  </p>
                  <button
                    type="button"
                    onClick={() => (onOpenAuth ? onOpenAuth() : void onSignInGoogle())}
                    className="min-h-[48px] sm:min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#007E89] to-[#00B8BD] text-white text-xs font-bold"
                  >
                    Entrar com Google
                  </button>
                </div>
              )}
              {authError && (
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                  {authError}
                </p>
              )}
            </div>

            <PWAInstallCard />
          </div>
        </div>
      </div>
    );
  }

  if (subView === 'ajuda' || subView === 'legal') {
    return (
      <div className="rounded-[22px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-4 text-sm leading-relaxed">
        <h2 className="font-display text-lg font-extrabold text-[#03454F] dark:text-white">
          {subView === 'ajuda'
            ? 'Ajuda, Suporte e Transparência do Nilo'
            : 'Termos de Uso e Política de Privacidade (LGPD)'}
        </h2>
        {subView === 'ajuda' ? (
          <div className="space-y-2.5 text-xs text-[#102F38] dark:text-[#E4F5F6]">
            <p>
              <strong>1. Origem dos dados de mercado:</strong> Os ativos cadastrados trazem valores de referência didática editáveis manualmente.
            </p>
            <p>
              <strong>2. Sem recomendação financeira:</strong> Fórmulas como Graham, Bazin, FCD e o Motor de Priorização de Aportes são ferramentas educativas e analíticas.
            </p>
            <p>
              <strong>3. Assistente Nilo:</strong> Funciona localmente por regras transparentes sem envio de dados financeiros a terceiros.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 text-xs text-[#102F38] dark:text-[#E4F5F6]">
            <p>
              <strong>Privacidade e LGPD:</strong> Suas informações financeiras são salvas localmente e, quando autenticado com Google, sincronizadas com segurança na sua conta Nilo.
            </p>
            <p>
              <strong>Direitos do titular:</strong> Você pode exportar seus dados em JSON ou excluí-los integralmente em Menu → Configurações.
            </p>
            <p>
              <strong>Segurança na Comunidade:</strong> É proibido compartilhar dados pessoais sensíveis, promessas de retorno garantido ou venda de cursos não oficiais.
            </p>
          </div>
        )}
      </div>
    );
  }

  // Hub Menu estilo aplicativo Android da foto
  const primaryRows = [
    {
      title: 'Meu Avatar',
      subtitle: 'Personalize e evolua',
      customIcon: <NiloMascotLogo size={40} className="shrink-0" />,
      onClick: () => onChangeSubView('avatar'),
    },
    {
      title: 'Loja de Avatares',
      subtitle: 'Desbloqueie novos personagens',
      Icon: ShoppingBag,
      onClick: () => onChangeSubView('loja'),
    },
    {
      title: 'Minhas Conquistas',
      subtitle: `Nível ${levelInfo.level} · ${levelInfo.title}`,
      Icon: Shield,
      onClick: () => onChangeSubView('conquistas'),
    },
    {
      title: 'Notificações',
      subtitle: 'Alertas e avisos',
      Icon: Bell,
      onClick: onOpenNotifications,
    },
    {
      title: 'Assistente Nilo',
      subtitle: 'Explicações por regras locais',
      Icon: Sparkles,
      onClick: onOpenAssistant,
    },
    {
      title: 'Outros Bens',
      subtitle: 'Imóveis, caixa e reservas',
      Icon: Briefcase,
      onClick: () => onChangeSubView('outros_bens'),
    },
    {
      title: 'Configurações',
      subtitle: 'Tema, perfil e backup JSON',
      Icon: Settings,
      onClick: () => onChangeSubView('configuracoes'),
    },
    {
      title: 'Ajuda e Suporte',
      subtitle: 'Dúvidas frequentes',
      Icon: HelpCircle,
      onClick: () => onChangeSubView('ajuda'),
    },
    {
      title: 'Sobre o Nilo e LGPD',
      subtitle: 'Privacidade e transparência',
      Icon: Compass,
      onClick: () => onChangeSubView('legal'),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#03454F] dark:text-white leading-tight">
            Menu
          </h1>
          <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] mt-0.5">
            Configurações, conta e ferramentas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSetTheme(state.theme === 'dark' ? 'light' : 'dark')}
          className="min-h-[48px] sm:min-h-[40px] px-4 py-1.5 rounded-full bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-bold text-[#03454F] dark:text-[#E4F5F6] flex items-center gap-1.5 hover:bg-[#EEF6F7] dark:hover:bg-[#083842] transition-colors"
        >
          {state.theme === 'dark' ? <Sun className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6]" /> : <Moon className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6]" />}
          {state.theme === 'dark' ? 'Tema Claro' : 'Tema Escuro'}
        </button>
      </div>

      {/* Lista vertical unificada estilo Nubank com divisórias 1px e ícones circulares */}
      <div className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] divide-y divide-[#E2EFF0] dark:divide-[#0E4A54] overflow-hidden">
        {primaryRows.map((row) => (
          <button
            key={row.title}
            type="button"
            onClick={row.onClick}
            className="w-full min-h-[64px] hover:bg-[#EEF6F7] dark:hover:bg-[#083842] px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors active:opacity-80"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              {row.customIcon ? (
                row.customIcon
              ) : (
                <span className="w-10 h-10 rounded-full bg-[#EEF6F7] dark:bg-[#083842] text-[#007E89] dark:text-[#00D2D6] flex items-center justify-center shrink-0">
                  {row.Icon && <row.Icon className="w-5 h-5" />}
                </span>
              )}
              <div className="min-w-0">
                <p className="font-display text-sm font-extrabold text-[#03454F] dark:text-white truncate">
                  {row.title}
                </p>
                <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] truncate">
                  {row.subtitle}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#4E6F75] dark:text-[#9AC9CE] shrink-0" />
          </button>
        ))}
      </div>

      {/* Botão de Conta Google / Tela de Login e Privacidade */}
      {authUser ? (
        <button
          type="button"
          onClick={() => (onOpenAuth ? onOpenAuth() : void onSignOutGoogle())}
          className="w-full min-h-[52px] rounded-full bg-[#007E89] hover:bg-[#006973] dark:bg-[#00B8BD] px-5 py-3 flex items-center justify-center gap-2 text-sm font-extrabold text-white dark:text-[#022A31] transition-colors"
        >
          <User className="w-4 h-4" />
          Conta conectada ({authUser.displayName})
        </button>
      ) : (
        <button
          type="button"
          onClick={() => (onOpenAuth ? onOpenAuth() : void onSignInGoogle())}
          className="w-full min-h-[52px] rounded-full bg-[#007E89] hover:bg-[#006973] dark:bg-[#00B8BD] px-5 py-3 flex items-center justify-center gap-2 text-sm font-extrabold text-white dark:text-[#022A31] transition-colors"
        >
          <LogIn className="w-4 h-4" />
          Entrar com Google e sincronizar
        </button>
      )}

      {/* Atalhos rápidos por domínio (para navegação direta desktop/tablet) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
        <MenuCategory
          title="Meu dinheiro"
          items={[
            { label: 'Salário e holerite', Icon: Receipt, onClick: () => onNavigateTab('bolso', 'holerite') },
            { label: 'Lançamentos', Icon: Wallet, onClick: () => onNavigateTab('bolso', 'lancamentos') },
            { label: 'Metas e reserva', Icon: PiggyBank, onClick: () => onNavigateTab('bolso', 'metas') },
            { label: 'Orçamento mensal', Icon: Sliders, onClick: () => onNavigateTab('bolso', 'orcamento') },
            { label: 'Assinaturas', Icon: Repeat, onClick: () => onNavigateTab('bolso', 'lancamentos') },
          ]}
        />

        <MenuCategory
          title="Investimentos & Educação"
          items={[
            { label: 'Buscar ativos', Icon: Search, onClick: () => onNavigateTab('investir', 'buscar') },
            { label: 'Minha carteira', Icon: TrendingUp, onClick: () => onNavigateTab('investir', 'carteira') },
            { label: 'Rankings e preço-teto', Icon: Award, onClick: () => onNavigateTab('investir', 'rankings') },
            { label: 'Calculadoras financeiras', Icon: Calculator, onClick: () => onNavigateTab('investir', 'calculadoras') },
            { label: 'Academia Nilo', Icon: BookOpen, onClick: () => onNavigateTab('conecta', 'academia') },
          ]}
        />
      </div>
    </div>
  );
};

const MenuCategory: React.FC<{
  title: string;
  items: { label: string; Icon: React.ComponentType<{ className?: string }>; onClick: () => void }[];
}> = ({ title, items }) => (
  <div className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 space-y-2">
    <h3 className="font-display text-sm font-extrabold text-[#03454F] dark:text-[#9DE2E8] px-2">
      {title}
    </h3>
    <ul className="divide-y divide-[#E2EFF0] dark:divide-[#0E4A54]">
      {items.map(({ label, Icon, onClick }) => (
        <li key={label}>
          <button
            type="button"
            onClick={onClick}
            className="w-full min-h-[48px] sm:min-h-[44px] px-2 py-2 flex items-center justify-between gap-3 text-left text-xs font-bold text-[#03454F] dark:text-[#E4F5F6] hover:bg-[#EEF6F7] dark:hover:bg-[#083842] rounded-xl transition-colors"
          >
            <span className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-[#EEF6F7] dark:bg-[#083842] text-[#007E89] dark:text-[#00D2D6] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </span>
              <span>{label}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#4E6F75] dark:text-[#9AC9CE]" />
          </button>
        </li>
      ))}
    </ul>
  </div>
);
