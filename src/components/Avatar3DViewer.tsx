import React, { useState } from 'react';
import {
  Award,
  Coins,
  Compass,
  Glasses,
  HardHat,
  Lock,
  Shirt,
  Sparkles,
  Watch,
} from 'lucide-react';
import { AvatarCharacterId, EquippedAvatar, StoreItem } from '../types/nilo';
import { AvatarPortrait, NiloMascotMood } from './AvatarPortrait';

interface AvatarStudioViewerProps {
  avatar: EquippedAvatar;
  celebrating?: boolean;
  heightClass?: string;
  compact?: boolean;
  onTriggerCelebrate?: () => void;
  unlockedCharacters?: AvatarCharacterId[];
  onSelectCharacter?: (charId: AvatarCharacterId) => void;
  coins?: number;
  unlockedItems?: string[];
  onBuyOrEquip?: (item: StoreItem) => void;
  catalog?: StoreItem[];
}

const ALL_CHARACTERS: {
  id: AvatarCharacterId;
  name: string;
  price: number;
  levelReq: number;
  mood: NiloMascotMood;
}[] = [
  { id: 'coruja', name: 'Nilo Feliz', price: 0, levelReq: 1, mood: 'feliz' },
  { id: 'touro', name: 'Touro Investidor', price: 150, levelReq: 2, mood: 'confiante' },
  { id: 'urso', name: 'Urso Estratégico', price: 200, levelReq: 3, mood: 'analitico' },
  { id: 'lobo', name: 'Lobo Trader', price: 250, levelReq: 3, mood: 'focado' },
  { id: 'leao', name: 'Leão Investidor', price: 300, levelReq: 4, mood: 'conquista' },
  { id: 'tubarao', name: 'Tubarão LPI', price: 350, levelReq: 5, mood: 'analitico' },
  { id: 'tartaruga', name: 'Tartaruga Paciente', price: 120, levelReq: 2, mood: 'focado' },
  { id: 'aguia', name: 'Águia Analítica', price: 220, levelReq: 3, mood: 'confiante' },
  { id: 'formiga', name: 'Formiga Disciplinada', price: 100, levelReq: 1, mood: 'feliz' },
  { id: 'castor', name: 'Castor Construtor', price: 180, levelReq: 2, mood: 'focado' },
  { id: 'cisne', name: 'Cisne Negro', price: 400, levelReq: 5, mood: 'surpreso' },
];

/**
 * Visualizador legado preservado (sem exclusão de dados ou sistema antigo).
 * Isolado na interface principal por src/config/features.ts até decisão sobre o sistema antigo.
 */
export const Avatar3DViewer: React.FC<AvatarStudioViewerProps> = ({
  avatar,
  celebrating = false,
  heightClass = 'h-52 sm:h-56',
  compact = false,
  onTriggerCelebrate,
  onSelectCharacter,
  unlockedCharacters = ['coruja'],
}) => {
  const [tapBurst, setTapBurst] = useState(false);

  const isBursting = celebrating || tapBurst;
  const activeChar = ALL_CHARACTERS.find((c) => c.id === avatar.characterId);
  const resolvedMood: NiloMascotMood = isBursting ? 'conquista' : activeChar?.mood ?? 'feliz';

  const triggerReaction = () => {
    setTapBurst(true);
    window.setTimeout(() => setTapBurst(false), 850);
    if (onTriggerCelebrate) onTriggerCelebrate();
  };

  return (
    <div className="space-y-4">
      <div
        className={`relative w-full ${heightClass} rounded-[16px] overflow-hidden bg-petroleo text-superficie border border-borda-sutil select-none flex items-center justify-between px-5 py-4`}
      >
        <div className="relative z-10 flex flex-col gap-2">
          <div
            title={`Roupa: ${avatar.outfitId}`}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-petroleo-medio border border-borda-sutil/40 flex items-center justify-center text-superficie"
          >
            <Shirt size={20} />
          </div>
          <div
            title={`Acessório: ${avatar.accessoryId || 'Nenhum'}`}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-petroleo-medio border border-borda-sutil/40 flex items-center justify-center text-dourado"
          >
            {avatar.accessoryId?.includes('relogio') ? (
              <Watch size={20} />
            ) : avatar.accessoryId?.includes('mochila') ? (
              <Compass size={20} />
            ) : avatar.accessoryId?.includes('chapeu') ? (
              <HardHat size={20} />
            ) : (
              <Glasses size={20} />
            )}
          </div>
          <div
            title={`Cenário: ${avatar.scenarioId}`}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-petroleo-medio border border-borda-sutil/40 flex items-center justify-center text-superficie"
          >
            <Sparkles size={20} />
          </div>
        </div>

        <button
          type="button"
          onClick={triggerReaction}
          aria-label="Interagir com o mascote Nilo"
          className="relative z-10 flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dourado"
        >
          <AvatarPortrait
            mood={resolvedMood}
            size={compact ? 84 : 112}
            alt="Mascote Nilo"
            className="border-2 border-dourado"
          />
        </button>

        <div className="relative z-10 flex flex-col items-end justify-center gap-2">
          <button
            type="button"
            onClick={triggerReaction}
            aria-label="Comemorar conquista"
            className="nilo-botao min-w-[44px] min-h-[44px] px-3 rounded-xl bg-dourado text-texto text-xs font-bold flex items-center gap-1.5"
            title="Comemorar"
          >
            <Award size={20} />
            <span className="hidden sm:inline">Comemorar</span>
          </button>
        </div>
      </div>

      {!compact && onSelectCharacter && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold text-texto">
              Expressões e perfis legados
            </h3>
            <span className="text-[11px] text-texto-secundario">
              Deslize para visualizar
            </span>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-2 px-1">
            {ALL_CHARACTERS.map((char) => {
              const unlocked = unlockedCharacters.includes(char.id) || char.price === 0;
              const isSelected = avatar.characterId === char.id;

              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => onSelectCharacter(char.id)}
                  className={`nilo-botao relative min-w-[104px] p-3 rounded-[16px] border flex flex-col items-center gap-2 transition-colors shrink-0 ${
                    isSelected
                      ? 'bg-superficie-suave border-petroleo'
                      : 'bg-superficie border-divisor hover:border-acao/50'
                  }`}
                >
                  <div className="w-14 h-14 rounded-full overflow-hidden bg-petroleo flex items-center justify-center relative">
                    <AvatarPortrait
                      mood={char.mood}
                      size={56}
                      alt={char.name}
                      className="border-0"
                    />
                    {!unlocked && (
                      <div className="absolute inset-0 bg-petroleo/75 flex items-center justify-center">
                        <Lock size={18} className="text-dourado" />
                      </div>
                    )}
                  </div>

                  <div className="text-center w-full">
                    <p className="font-display text-xs font-bold text-texto truncate">
                      {char.name}
                    </p>
                    {unlocked ? (
                      <span className="text-[11px] font-semibold text-acao">
                        {isSelected ? 'Ativo' : 'Disponível'}
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-dourado-texto inline-flex items-center gap-1 nilo-numero">
                        <Coins size={12} /> {char.price}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
