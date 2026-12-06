import { ImprovementsCenter } from './ImprovementsCenter';
import { downloadDataFile, exportTransactionsCsv, parseBackup } from '../utils/backup';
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
  Eye,
  EyeOff,
  Glasses,
  HardHat,
  HelpCircle,
  LogIn,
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
  Trash2,
  TrendingUp,
  Upload,
  User,
  Wallet,
  Watch,
} from 'lucide-react';
import { FEATURES } from '../config/features';
import { STORE_CATALOG } from '../data/initialState';
import {
  AvatarCharacterId,
  EquippedAvatar,
  MainTab,
  NiloAppState,
  OtherAssetItem,
  StoreItem,
  UserProfile,
} from '../types/nilo';
import { formatBRL, getLevelInfo } from '../utils/finance';
import { Avatar3DViewer } from './Avatar3DViewer';
import { AvatarPortrait } from './AvatarPortrait';
import { PWAInstallCard, useOnlineStatus } from './PWAInstallButton';
import { HelpView } from './HelpView';
import { isFirebaseConfigured } from '../lib/firebase';
import { CLOUD_ENABLED } from '../services/cloud';
import { Dialog } from './ui/Dialog';
import { useToast } from './ui/Toast';

export type MenuSubView =
  | 'hub'
  | 'avatar'
  | 'loja'
  | 'conquistas'
  | 'outros_bens'
  | 'configuracoes'
  | 'ajuda'
  | 'melhorias'
  | 'legal';

interface MenuViewProps {
  state: NiloAppState;
  subView: MenuSubView;
  onChangeSubView: (v: MenuSubView) => void;
  onNavigateTab: (tab: MainTab, sub?: string) => void;
  onOpenNotifications: () => void;
  onToggleHideValues?: () => void;
  onOpenAssistant?: () => void;
  onBuyStoreItem: (item: StoreItem) => { ok: boolean; message: string };
  onEquipItem: (item: StoreItem) => void;
  onUpdateAvatarSettings: (patch: Partial<EquippedAvatar>) => void;
  onUpdateProfile: (profile: UserProfile) => void;
  onAddOtherAsset: (item: Omit<OtherAssetItem, 'id'>) => void;
  onDeleteOtherAsset: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonStr: string) => { ok: boolean; message: string };
  onResetAllData: () => void;
  authUser: {
    uid: string;
    email: string;
    displayName: string;
    provider?: 'email' | 'google' | 'demo';
  } | null;
  authError: string;
  onOpenAuth?: () => void;
  onSignOutLocal?: () => Promise<void>;
}

const ITEM_SWATCH_COLORS: Record<string, string> = {
  roupa_moletom_turquesa: '#007E89',
  roupa_terno_petroleo: '#03454F',
  roupa_camiseta_b3: '#E2EFEB',
  roupa_jaqueta_estrategista: '#7D5E13',
  acessorio_oculos_classico: '#0B2E33',
  acessorio_relogio_dourado: '#C9A24A',
  acessorio_mochila_explorador: '#0E5A60',
  acessorio_chapeu_mestre: '#2A9D8F',
  cenario_turquesa_nilo: '#03454F',
  cenario_escritorio_paulista: '#0E5A60',
  cenario_biblioteca_valor: '#007E89',
};

export const MenuView: React.FC<MenuViewProps> = ({
  state,
  subView,
  onChangeSubView,
  onNavigateTab,
  onOpenNotifications,
  onToggleHideValues,
  onOpenAssistant,
  onBuyStoreItem,
  onEquipItem,
  onUpdateAvatarSettings,
  onUpdateProfile,
  onAddOtherAsset,
  onDeleteOtherAsset,
  onExportBackup,
  onImportBackup,
  onResetAllData,
  authUser,
  authError,
  onOpenAuth,
  onSignOutLocal,
}) => {
  const online = useOnlineStatus();
  const toast = useToast();
  const [storeFilter, setStoreFilter] = useState<'todos' | StoreItem['category']>('todos');
  const [storeFeedback, setStoreFeedback] = useState('');
  const [celebrating, setCelebrating] = useState(false);
  const [avatarTab, setAvatarTab] = useState<'roupa' | 'acessorio' | 'cenario' | 'avatar'>('roupa');

  const [otherName, setOtherName] = useState('');
  const [otherCat, setOtherCat] = useState('Liquidez / Caixa');
  const [otherVal, setOtherVal] = useState('');
  const [assetToDelete, setAssetToDelete] = useState<OtherAssetItem | null>(null);

  const [profileDraft, setProfileDraft] = useState<UserProfile>(state.profile);
  useEffect(() => {
    setProfileDraft(state.profile);
  }, [state.profile]);
  const [pendingBackupConfirm, setPendingBackupConfirm] = useState<{
    rawJson: string;
    summary: string;
  } | null>(null);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveSubView: MenuSubView =
    subView === 'avatar' && !FEATURES.extraAvatars
      ? 'hub'
      : subView === 'loja' && !FEATURES.store
      ? 'hub'
      : subView === 'conquistas' && !FEATURES.xpGamification
      ? 'hub'
      : subView;

  const levelInfo = getLevelInfo(state.gamification.xp);

  const isEquipped = (item: StoreItem): boolean => {
    if (item.category === 'avatar') return state.avatar.characterId === item.characterId;
    if (item.category === 'roupa') return state.avatar.outfitId === item.id;
    if (item.category === 'acessorio') return state.avatar.accessoryId === item.id;
    if (item.category === 'cenario') return state.avatar.scenarioId === item.id;
    return false;
  };

  const handleStoreAction = (item: StoreItem) => {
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

  if (FEATURES.extraAvatars && effectiveSubView === 'avatar') {
    const activeCharacter = STORE_CATALOG.find(
      (i) => i.category === 'avatar' && i.characterId === state.avatar.characterId
    );
    const unlockedForTab = STORE_CATALOG.filter(
      (i) =>
        i.category === avatarTab &&
        (i.price === 0 || state.gamification.unlockedItems.includes(i.id))
    );

    const renderWardrobeIcon = (item: StoreItem) => {
      if (item.category === 'roupa') return <Shirt size={20} className="text-superficie" />;
      if (item.category === 'acessorio') {
        if (item.id === 'acessorio_relogio_dourado') return <Watch size={20} className="text-superficie" />;
        if (item.id === 'acessorio_mochila_explorador') return <Compass size={20} className="text-superficie" />;
        if (item.id === 'acessorio_chapeu_mestre') return <HardHat size={20} className="text-superficie" />;
        return <Glasses size={20} className="text-superficie" />;
      }
      if (item.id === 'cenario_escritorio_paulista') return <Building2 size={20} className="text-superficie" />;
      if (item.id === 'cenario_biblioteca_valor') return <BookOpen size={20} className="text-superficie" />;
      return <Sparkles size={20} className="text-superficie" />;
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-petroleo leading-tight">
              Meu Avatar
            </h1>
            <p className="text-xs text-texto-secundario">
              Personalize roupas, acessórios e cenários do seu companheiro.
            </p>
          </div>
          {FEATURES.store && (
            <button
              type="button"
              onClick={() => onChangeSubView('loja')}
              className="nilo-botao min-h-[44px] px-4 py-2 rounded-full bg-petroleo text-superficie text-xs font-bold flex items-center gap-1.5 shrink-0"
            >
              <ShoppingBag size={18} />
              <span>Loja</span>
            </button>
          )}
        </div>

        <div className="nilo-cartao p-4 space-y-4">
          <Avatar3DViewer
            avatar={state.avatar}
            celebrating={celebrating}
            heightClass="h-52 sm:h-56"
            onTriggerCelebrate={() => {
              setCelebrating(true);
              setTimeout(() => setCelebrating(false), 1200);
            }}
            unlockedCharacters={
              STORE_CATALOG.filter(
                (i) =>
                  i.category === 'avatar' &&
                  (i.price === 0 || state.gamification.unlockedItems.includes(i.id))
              )
                .map((i) => i.characterId!)
                .filter(Boolean) as AvatarCharacterId[]
            }
            onSelectCharacter={(charId) => {
              const foundItem = STORE_CATALOG.find(
                (i) => i.category === 'avatar' && i.characterId === charId
              );
              if (
                foundItem &&
                (foundItem.price === 0 || state.gamification.unlockedItems.includes(foundItem.id))
              ) {
                onEquipItem(foundItem);
              } else {
                onUpdateAvatarSettings({ characterId: charId });
              }
            }}
            coins={state.gamification.coins}
            unlockedItems={state.gamification.unlockedItems}
          />

          <div className="text-center space-y-0.5">
            <h2 className="font-display text-xl font-bold text-texto">
              {activeCharacter?.name.replace(' (Padrão)', '') ?? 'Nilo'}
            </h2>
            <p className="text-xs font-semibold text-acao nilo-numero">
              Nível {levelInfo.level} · {state.gamification.xp} XP · {state.gamification.coins} moedas
            </p>
          </div>

          <div className="p-1 rounded-full bg-fundo border border-divisor flex items-center gap-1 overflow-x-auto no-scrollbar">
            {(
              [
                ['roupa', 'Roupas'],
                ['acessorio', 'Acessórios'],
                ['cenario', 'Cenários'],
                ['avatar', 'Personagens'],
              ] as const
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setAvatarTab(cat)}
                className={`nilo-botao min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  avatarTab === cat
                    ? 'bg-petroleo text-superficie'
                    : 'text-texto-secundario hover:bg-superficie'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {unlockedForTab.map((item) => {
              const eq = isEquipped(item);
              const swatch = ITEM_SWATCH_COLORS[item.id] ?? '#007E89';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onEquipItem(item)}
                  className={`nilo-botao rounded-[16px] p-3 border text-center transition-colors flex flex-col items-center justify-between gap-2 ${
                    eq
                      ? 'bg-superficie-suave border-petroleo'
                      : 'bg-fundo border-divisor hover:border-acao/50'
                  }`}
                >
                  {item.category === 'avatar' && item.characterId ? (
                    <AvatarPortrait mood="feliz" size={48} alt={item.name} />
                  ) : (
                    <div className="relative pt-1 pr-1">
                      <div
                        className="w-12 h-12 rounded-xl border border-divisor flex items-center justify-center"
                        style={{ backgroundColor: swatch }}
                      >
                        {renderWardrobeIcon(item)}
                      </div>
                      {eq && (
                        <span className="absolute right-0 top-0 w-5 h-5 rounded-full bg-petroleo text-superficie flex items-center justify-center">
                          <Check size={12} />
                        </span>
                      )}
                    </div>
                  )}
                  <span className="text-[11px] font-bold text-center text-texto leading-tight line-clamp-2 w-full">
                    {item.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (FEATURES.store && effectiveSubView === 'loja') {
    const items = STORE_CATALOG.filter(
      (i) => storeFilter === 'todos' || i.category === storeFilter
    );
    return (
      <div className="space-y-4">
        <div className="nilo-cartao p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-texto">Loja de Avatares</h2>
            <p className="text-xs text-texto-secundario">
              Desbloqueie itens com suas moedas educativas.
            </p>
          </div>
          <div className="rounded-full bg-superficie-suave border border-borda-sutil px-4 py-2 flex items-center gap-2 nilo-numero">
            <Coins size={20} className="text-dourado-texto" />
            <span className="font-display text-lg font-bold text-petroleo">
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
              className={`nilo-botao min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                storeFilter === id
                  ? 'bg-petroleo text-superficie'
                  : 'bg-superficie border border-divisor text-texto-secundario'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {storeFeedback && (
          <div className="rounded-xl bg-superficie-suave border border-borda-sutil px-4 py-2.5 text-xs font-bold text-petroleo">
            {storeFeedback}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {items.map((item) => {
            const unlocked =
              state.gamification.unlockedItems.includes(item.id) || item.price === 0;
            const equipped = isEquipped(item);
            const canAfford = state.gamification.coins >= item.price;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleStoreAction(item)}
                className={`nilo-cartao nilo-botao p-3.5 border text-center flex flex-col items-center justify-between gap-3 transition-colors ${
                  equipped ? 'border-petroleo bg-superficie-suave' : 'border-divisor'
                }`}
              >
                <div className="w-full flex flex-col items-center gap-2">
                  {item.category === 'avatar' && item.characterId ? (
                    <AvatarPortrait mood="feliz" size={56} alt={item.name} />
                  ) : (
                    <div
                      className="w-20 h-20 rounded-2xl border border-divisor flex items-center justify-center"
                      style={{
                        backgroundColor: ITEM_SWATCH_COLORS[item.id] ?? '#03454F',
                      }}
                    >
                      <ShoppingBag size={28} className="text-superficie" />
                    </div>
                  )}

                  <div>
                    <h3 className="font-display text-sm font-bold text-texto leading-tight line-clamp-2">
                      {item.name}
                    </h3>
                    <p className="text-[11px] text-texto-secundario mt-0.5 line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                </div>

                {equipped ? (
                  <span className="min-h-[34px] px-3 rounded-full bg-positivo text-superficie text-xs font-bold inline-flex items-center gap-1">
                    <Check size={14} />
                    Equipado
                  </span>
                ) : unlocked ? (
                  <span className="min-h-[34px] px-4 py-1.5 rounded-full bg-superficie-suave text-petroleo text-xs font-bold inline-flex items-center justify-center">
                    {item.category === 'medalha' ? 'Desbloqueada' : 'Equipar'}
                  </span>
                ) : (
                  <span
                    className={`min-h-[34px] px-3.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 nilo-numero ${
                      canAfford
                        ? 'bg-dourado text-texto'
                        : 'bg-fundo text-texto-secundario'
                    }`}
                  >
                    <Coins size={14} />
                    {item.price}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (FEATURES.xpGamification && effectiveSubView === 'conquistas') {
    return (
      <div className="nilo-cartao p-5 space-y-4">
        <h2 className="font-display text-lg font-bold text-petroleo">
          Minhas Conquistas e Marcos
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-fundo border border-divisor p-4">
            <p className="text-xs text-texto-secundario">Nível atual</p>
            <p className="font-display text-xl font-bold text-petroleo mt-1">
              {levelInfo.level} · {levelInfo.title}
            </p>
          </div>
          <div className="rounded-2xl bg-fundo border border-divisor p-4">
            <p className="text-xs text-texto-secundario">Aulas concluídas</p>
            <p className="font-display text-xl font-bold text-petroleo mt-1 nilo-numero">
              {state.gamification.completedLessons.length}
            </p>
          </div>
          <div className="rounded-2xl bg-fundo border border-divisor p-4">
            <p className="text-xs text-texto-secundario">Itens desbloqueados</p>
            <p className="font-display text-xl font-bold text-petroleo mt-1 nilo-numero">
              {state.gamification.unlockedItems.length}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (effectiveSubView === 'outros_bens') {
    return (
      <>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const val = Number(otherVal);
              if (!otherName.trim() || Number.isNaN(val) || val < 0) {
                toast.error('Dados inválidos.', 'Informe um nome e valor válido.');
                return;
              }
              const trimmedName = otherName.trim();
              onAddOtherAsset({
                name: trimmedName,
                category: otherCat,
                estimatedValue: val,
                updatedAt: new Date().toISOString().slice(0, 10),
              });
              setOtherName('');
              setOtherVal('');
              toast.success('Bem adicionado.', trimmedName);
            }}
            className="nilo-cartao p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-base font-bold text-petroleo">
              Cadastrar outro bem ou reserva
            </h2>
            <input
              type="text"
              required
              placeholder="Ex.: Tesouro Direto, Imóvel, Caixa..."
              value={otherName}
              onChange={(e) => setOtherName(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-xs text-texto"
            />
            <select
              value={otherCat}
              onChange={(e) => setOtherCat(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-xs text-texto"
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
              className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-xs text-texto nilo-numero"
            />
            <button
              type="submit"
              className="nilo-botao w-full min-h-[44px] rounded-full bg-petroleo hover:bg-petroleo-medio text-superficie text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus size={18} />
              <span>Adicionar ao patrimônio</span>
            </button>
          </form>

          <div className="lg:col-span-2 nilo-cartao p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-petroleo">
              Outros bens registrados
            </h2>
            {state.otherAssets.length === 0 ? (
              <div className="py-6 flex flex-col items-center gap-2 text-center">
                <AvatarPortrait mood="analitico" size={44} alt="Nenhum bem extra" />
                <p className="text-xs text-texto-secundario">
                  Nenhum bem adicional cadastrado até o momento.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-divisor">
                {state.otherAssets.map((oa) => (
                  <li key={oa.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-texto">{oa.name}</p>
                      <p className="text-xs text-texto-secundario">
                        {oa.category} · Atualizado {oa.updatedAt}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-petroleo nilo-numero">
                        {formatBRL(oa.estimatedValue, state.hideValues)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setAssetToDelete(oa)}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-negativo hover:bg-fundo"
                        aria-label={`Excluir ${oa.name}`}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <Dialog
          open={Boolean(assetToDelete)}
          onCancel={() => setAssetToDelete(null)}
          onConfirm={() => {
            if (!assetToDelete) return;
            const removedName = assetToDelete.name;
            onDeleteOtherAsset(assetToDelete.id);
            setAssetToDelete(null);
            toast.info('Bem removido.', removedName);
          }}
          title="Remover bem cadastrado?"
          description={
            assetToDelete
              ? `Deseja remover "${assetToDelete.name}" do seu patrimônio registrado?`
              : ''
          }
          confirmLabel="Remover"
          variant="destructive"
        />
      </>
    );
  }

  if (effectiveSubView === 'configuracoes') {
    return (
      <>
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onUpdateProfile(profileDraft);
                toast.success('Perfil atualizado.', 'Suas preferências foram salvas.');
              }}
              className="nilo-cartao p-5 space-y-3"
            >
              <h2 className="font-display text-base font-bold text-petroleo">
                Perfil do Investidor
              </h2>
              <label className="block text-xs font-semibold text-texto space-y-1">
                <span>Nome exibido</span>
                <input
                  type="text"
                  required
                  value={profileDraft.name}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, name: e.target.value })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto"
                />
              </label>
              <label className="block text-xs font-semibold text-texto space-y-1">
                <span>Objetivo principal</span>
                <select
                  value={profileDraft.objective}
                  onChange={(e) =>
                    setProfileDraft({
                      ...profileDraft,
                      objective: e.target.value as UserProfile['objective'],
                    })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto"
                >
                  <option value="Renda passiva">Renda passiva</option>
                  <option value="Crescimento patrimonial">Crescimento patrimonial</option>
                  <option value="Estratégia híbrida">Estratégia híbrida</option>
                  <option value="Proteção patrimonial">Proteção patrimonial</option>
                </select>
              </label>
              <label className="block text-xs font-semibold text-texto space-y-1">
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
                  className="w-full min-h-[44px] px-3 rounded-xl bg-fundo border border-divisor text-texto nilo-numero"
                />
              </label>

              {onToggleHideValues && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={state.hideValues}
                  onClick={onToggleHideValues}
                  className="nilo-botao w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-fundo border border-divisor flex items-center justify-between gap-3 text-left text-xs font-semibold text-texto"
                >
                  <span className="flex items-center gap-2">
                    {state.hideValues ? (
                      <Eye size={18} className="text-petroleo" />
                    ) : (
                      <EyeOff size={18} className="text-petroleo" />
                    )}
                    <span>Ocultar valores em R$ na tela</span>
                  </span>
                  <span
                    className={`font-bold ${
                      state.hideValues ? 'text-dourado-texto' : 'text-texto-secundario'
                    }`}
                  >
                    {state.hideValues ? 'Ativado' : 'Desativado'}
                  </span>
                </button>
              )}

              <label className="flex items-center gap-2.5 text-xs text-texto cursor-pointer min-h-[44px]">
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
                  className="w-5 h-5 accent-petroleo shrink-0"
                />
                <span>Consentimento LGPD para armazenamento local no navegador</span>
              </label>
              <button
                type="submit"
                className="nilo-botao w-full sm:w-auto min-h-[44px] px-5 py-2 rounded-full bg-petroleo hover:bg-petroleo-medio text-superficie text-xs font-bold transition-colors"
              >
                Salvar perfil
              </button>
            </form>

            <div className="space-y-4">
              <div className="nilo-cartao p-5 space-y-3">
                <h2 className="font-display text-base font-bold text-petroleo">
                  Backup JSON, Privacidade e Dados (LGPD)
                </h2>
                <p className="text-xs text-texto-secundario">
                  Exporte ou importe backups JSON a qualquer momento.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="nilo-botao min-h-[44px] px-4 py-2 rounded-full bg-petroleo text-superficie text-xs font-bold flex items-center gap-1.5"
                  >
                    <Download size={18} />
                    <span>Exportar JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadDataFile(exportTransactionsCsv(state.transactions), 'text/csv;charset=utf-8', `nilo-transacoes-${new Date().toISOString().slice(0, 10)}.csv`)}
                    className="nilo-botao min-h-[44px] px-4 py-2 rounded-full bg-superficie-suave border border-borda-sutil text-petroleo text-xs font-bold"
                  >
                    Exportar transações CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="nilo-botao min-h-[44px] px-4 py-2 rounded-full bg-superficie-suave border border-borda-sutil text-petroleo text-xs font-bold flex items-center gap-1.5"
                  >
                    <Upload size={18} />
                    <span>Importar JSON</span>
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
                        const rawJson = String(reader.result ?? '');
                        try {
                          const { state: st, exportedAt } = parseBackup(rawJson);
                          const txCount = st.transactions?.length ?? 0;
                          const ptxCount = st.portfolioTransactions?.length ?? 0;
                          const goalCount = st.goals?.length ?? 0;
                          setPendingBackupConfirm({
                            rawJson,
                            summary: `${exportedAt ? 'Exportado em ' + new Date(exportedAt).toLocaleDateString('pt-BR') + '. ' : ''}Este backup contém ${txCount} lançamentos, ${ptxCount} operações em carteira e ${goalCount} metas. A importação substituirá os dados atuais e poderá sincronizá-los com sua conta. Exporte uma cópia do estado atual antes de continuar.`,
                          });
                        } catch (error) {
                          toast.error('Arquivo inválido.', error instanceof SyntaxError
                            ? 'Não foi possível interpretar o arquivo JSON selecionado.'
                            : error instanceof Error ? error.message : 'O arquivo é incompatível.');
                        }
                      };
                      reader.readAsText(file);
                      e.target.value = '';
                    }}
                  />
                </div>

                <div className="pt-2 border-t border-divisor">
                  <button
                    type="button"
                    onClick={() => setResetDialogOpen(true)}
                    className="nilo-botao min-h-[44px] px-4 py-1.5 rounded-full bg-superficie border border-negativo text-negativo text-xs font-bold flex items-center gap-1.5 hover:bg-fundo"
                  >
                    <RotateCcw size={18} />
                    <span>Excluir dados locais / Restaurar padrão</span>
                  </button>
                </div>
              </div>

              <div className="nilo-cartao p-5 space-y-3">
                <h2 className="font-display text-base font-bold text-petroleo">
                  Conta e Sincronização em Nuvem
                </h2>
                <p className="text-xs text-texto-secundario">
                  {!online
                    ? 'Sem conexão · Seus dados permanecem salvos localmente no aparelho (IndexedDB) e serão sincronizados ao reconectar.'
                    : CLOUD_ENABLED && isFirebaseConfigured
                    ? 'Sincronização em nuvem habilitada entre site e aplicativo Android.'
                    : 'Modo offline-first ativo. Configure as chaves Firebase no ambiente para sincronizar entre dispositivos.'}
                </p>
                {authUser ? (
                  <div className="space-y-2.5">
                    <p className="text-xs text-texto">
                      {authUser.provider && authUser.provider !== 'demo'
                        ? 'Conta conectada: '
                        : 'Perfil local ativo: '}
                      <strong>{authUser.displayName}</strong> ({authUser.email}).
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {onOpenAuth && (
                        <button
                          type="button"
                          onClick={onOpenAuth}
                          className="nilo-botao min-h-[44px] px-4 py-2 rounded-full bg-petroleo text-superficie text-xs font-bold"
                        >
                          {authUser.provider && authUser.provider !== 'demo'
                            ? 'Gerenciar conta e nuvem'
                            : 'Gerenciar perfil e LGPD'}
                        </button>
                      )}
                      {onSignOutLocal && (
                        <button
                          type="button"
                          onClick={async () => {
                            await onSignOutLocal();
                            toast.info('Sessão encerrada.');
                          }}
                          className="nilo-botao min-h-[44px] px-4 py-2 rounded-full bg-superficie-suave border border-borda-sutil text-petroleo text-xs font-bold"
                        >
                          {authUser.provider && authUser.provider !== 'demo'
                            ? 'Sair da conta'
                            : 'Alternar perfil local'}
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenAuth?.()}
                    className="nilo-botao min-h-[44px] px-4 py-2 rounded-full bg-petroleo text-superficie text-xs font-bold"
                  >
                    {isFirebaseConfigured ? 'Entrar / Criar Conta na Nuvem' : 'Configurar Perfil Local'}
                  </button>
                )}
                {authError && (
                  <p className="text-xs font-semibold text-negativo">{authError}</p>
                )}
              </div>

              <PWAInstallCard />
            </div>
          </div>
        </div>

        <Dialog
          open={Boolean(pendingBackupConfirm)}
          onCancel={() => setPendingBackupConfirm(null)}
          onConfirm={() => {
            if (!pendingBackupConfirm) return;
            const res = onImportBackup(pendingBackupConfirm.rawJson);
            setPendingBackupConfirm(null);
            if (res.ok) {
              toast.success('Backup restaurado.', res.message);
            } else {
              toast.error('Erro ao restaurar backup.', res.message);
            }
          }}
          title="Confirmar importação de backup?"
          description={pendingBackupConfirm?.summary}
          confirmLabel="Restaurar backup"
        />

        <Dialog
          open={resetDialogOpen}
          onCancel={() => setResetDialogOpen(false)}
          onConfirm={() => {
            onResetAllData();
            setResetDialogOpen(false);
            toast.info('Dados locais restaurados.');
          }}
          title="Restaurar dados padrão?"
          description="Todos os seus lançamentos, metas e operações em carteira salvos localmente serão removidos e substituídos pelo estado inicial."
          confirmLabel="Restaurar padrão"
          variant="destructive"
        />
      </>
    );
  }

  if (effectiveSubView === 'melhorias') {
    return <ImprovementsCenter />;
  }

  if (effectiveSubView === 'ajuda') {
    return <HelpView state={state} />;
  }

  if (effectiveSubView === 'legal') {
    return (
      <div className="nilo-cartao p-5 space-y-4 text-sm leading-relaxed">
        <h2 className="font-display text-lg font-bold text-petroleo">
          Termos de Uso e Política de Privacidade (LGPD)
        </h2>
        <div className="space-y-2.5 text-xs text-texto">
          <p>
            <strong>Privacidade e LGPD:</strong> Suas informações financeiras são salvas localmente neste dispositivo (IndexedDB) com sincronização em nuvem opcional ao entrar com sua conta.
          </p>
          <p>
            <strong>Direitos do titular:</strong> Você pode exportar seus dados em JSON ou excluí-los integralmente em Menu → Configurações.
          </p>
          <p>
            <strong>Uso consciente:</strong> Informações financeiras têm caráter educativo e organizacional, não constituindo recomendação individual de investimento.
          </p>
        </div>
      </div>
    );
  }

  const primaryRows: {
    title: string;
    subtitle: string;
    Icon?: React.ComponentType<{ size?: number; className?: string }>;
    customIcon?: React.ReactNode;
    onClick: () => void;
  }[] = [
    ...(FEATURES.extraAvatars
      ? [
          {
            title: 'Meu Avatar',
            subtitle: 'Personalize seu mascote',
            customIcon: <AvatarPortrait mood="feliz" size={40} className="shrink-0" />,
            onClick: () => onChangeSubView('avatar'),
          },
        ]
      : []),
    ...(FEATURES.store
      ? [
          {
            title: 'Loja de Avatares',
            subtitle: 'Desbloqueie novos itens',
            Icon: ShoppingBag,
            onClick: () => onChangeSubView('loja'),
          },
        ]
      : []),
    ...(FEATURES.xpGamification
      ? [
          {
            title: 'Minhas Conquistas',
            subtitle: `Nível ${levelInfo.level} · ${levelInfo.title}`,
            Icon: Shield,
            onClick: () => onChangeSubView('conquistas'),
          },
        ]
      : []),
    {
      title: 'Notificações',
      subtitle: 'Alertas e avisos internos',
      Icon: Bell,
      onClick: onOpenNotifications,
    },
    ...(FEATURES.assistantChat && onOpenAssistant
      ? [
          {
            title: 'Assistente Nilo',
            subtitle: 'Explicações por regras locais',
            Icon: Sparkles,
            onClick: onOpenAssistant,
          },
        ]
      : []),
    {
      title: 'Outros Bens',
      subtitle: 'Imóveis, caixa e reservas',
      Icon: Briefcase,
      onClick: () => onChangeSubView('outros_bens'),
    },
    {
      title: 'Configurações e Instalar',
      subtitle: 'Perfil, backup JSON e app offline',
      Icon: Settings,
      onClick: () => onChangeSubView('configuracoes'),
    },
    {
      title: 'Central de Melhorias',
      subtitle: 'Espaço de ideias e melhorias aplicadas',
      Icon: Sparkles,
      onClick: () => onChangeSubView('melhorias'),
    },
    {
      title: 'Ajuda e Suporte',
      subtitle: 'Dúvidas frequentes e diagnóstico',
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
    <div className="w-full max-w-[1120px] mx-auto space-y-4">
      <div className="nilo-cartao p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <AvatarPortrait mood="feliz" size={48} alt="Perfil Nilo" className="shrink-0" />
          <div className="min-w-0">
            <h1 className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-petroleo leading-tight truncate">
              Menu
            </h1>
            <p className="text-xs text-texto-secundario truncate">
              Configurações, conta, privacidade e atalhos.
            </p>
          </div>
        </div>
        {onToggleHideValues && (
          <button
            type="button"
            onClick={onToggleHideValues}
            className="nilo-botao min-h-[44px] px-3.5 rounded-full bg-superficie-suave border border-borda-sutil text-xs font-semibold text-petroleo inline-flex items-center gap-1.5 shrink-0"
          >
            {state.hideValues ? <Eye size={18} /> : <EyeOff size={18} />}
            <span>{state.hideValues ? 'Mostrar' : 'Ocultar'}</span>
          </button>
        )}
      </div>

      <div className="nilo-cartao divide-y divide-divisor overflow-hidden">
        {primaryRows.map((row) => (
          <button
            key={row.title}
            type="button"
            onClick={row.onClick}
            className="nilo-botao w-full min-h-[64px] hover:bg-fundo px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              {row.customIcon ? (
                row.customIcon
              ) : (
                <span className="w-11 h-11 rounded-full bg-superficie-suave border border-borda-sutil text-petroleo flex items-center justify-center shrink-0">
                  {row.Icon && <row.Icon size={24} />}
                </span>
              )}
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-texto truncate">
                  {row.title}
                </p>
                <p className="text-xs text-texto-secundario truncate">{row.subtitle}</p>
              </div>
            </div>
            <ChevronRight size={18} className="text-texto-secundario shrink-0" />
          </button>
        ))}
      </div>

      {authUser ? (
        <button
          type="button"
          onClick={() => (onOpenAuth ? onOpenAuth() : void onSignOutLocal?.())}
          className="nilo-botao w-full min-h-[48px] rounded-full bg-petroleo hover:bg-petroleo-medio px-5 py-3 flex items-center justify-center gap-2 text-sm font-bold text-superficie transition-colors"
        >
          <User size={20} />
          <span>
            {authUser.provider && authUser.provider !== 'demo'
              ? `Conta conectada (${authUser.displayName})`
              : `Perfil local ativo (${authUser.displayName})`}
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => onOpenAuth?.()}
          className="nilo-botao w-full min-h-[48px] rounded-full bg-petroleo hover:bg-petroleo-medio px-5 py-3 flex items-center justify-center gap-2 text-sm font-bold text-superficie transition-colors"
        >
          <LogIn size={20} />
          <span>{isFirebaseConfigured ? 'Entrar e Sincronizar Dados' : 'Perfil Local e Backup'}</span>
        </button>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
        <MenuCategory
          title="Meu dinheiro"
          items={[
            { label: 'Salário e holerite', Icon: Receipt, onClick: () => onNavigateTab('financas', 'holerite') },
            { label: 'Lançamentos', Icon: Wallet, onClick: () => onNavigateTab('financas', 'lancamentos') },
            { label: 'Metas e reserva', Icon: PiggyBank, onClick: () => onNavigateTab('financas', 'metas') },
            { label: 'Orçamento mensal', Icon: Sliders, onClick: () => onNavigateTab('financas', 'orcamento') },
            { label: 'Assinaturas', Icon: Repeat, onClick: () => onNavigateTab('financas', 'lancamentos') },
          ]}
        />

        <MenuCategory
          title="Investimentos & Educação"
          items={[
            { label: 'Buscar ativos', Icon: Search, onClick: () => onNavigateTab('investir', 'buscar') },
            { label: 'Minha carteira', Icon: TrendingUp, onClick: () => onNavigateTab('investir', 'carteira') },
            { label: 'Rankings e preço-teto', Icon: Award, onClick: () => onNavigateTab('investir', 'rankings') },
            { label: 'Calculadoras financeiras', Icon: Calculator, onClick: () => onNavigateTab('investir', 'calculadoras') },
            { label: 'Academia Nilo', Icon: BookOpen, onClick: () => onNavigateTab('academia', 'academia') },
          ]}
        />
      </div>
    </div>
  );
};

const MenuCategory: React.FC<{
  title: string;
  items: {
    label: string;
    Icon: React.ComponentType<{ size?: number; className?: string }>;
    onClick: () => void;
  }[];
}> = ({ title, items }) => (
  <div className="nilo-cartao p-4 space-y-2">
    <h3 className="font-display text-sm font-bold text-petroleo px-2">{title}</h3>
    <ul className="divide-y divide-divisor">
      {items.map(({ label, Icon, onClick }) => (
        <li key={label}>
          <button
            type="button"
            onClick={onClick}
            className="nilo-botao w-full min-h-[44px] px-2 py-2 flex items-center justify-between gap-3 text-left text-xs font-bold text-texto hover:bg-fundo rounded-xl transition-colors"
          >
            <span className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-superficie-suave border border-borda-sutil text-petroleo flex items-center justify-center shrink-0">
                <Icon size={18} />
              </span>
              <span>{label}</span>
            </span>
            <ChevronRight size={16} className="text-texto-secundario" />
          </button>
        </li>
      ))}
    </ul>
  </div>
);
