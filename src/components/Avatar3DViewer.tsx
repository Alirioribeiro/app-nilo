import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Building2,
  Compass,
  Glasses,
  HardHat,
  Shirt,
  Sparkles,
  Watch,
} from 'lucide-react';
import { AvatarCharacterId, EquippedAvatar } from '../types/nilo';
import { AVATAR_PORTRAIT_URLS, MascotAvatarSVG } from './MascotAvatarSVG';

interface Avatar3DViewerProps {
  avatar: EquippedAvatar;
  celebrating?: boolean;
  heightClass?: string;
  compact?: boolean;
  onTriggerCelebrate?: () => void;
}

const CHARACTER_META: Record<
  AvatarCharacterId,
  { label: string; glow: string; rim: string }
> = {
  coruja: { label: 'Nilo', glow: 'rgba(0, 210, 214, 0.45)', rim: '#00D2D6' },
  touro: { label: 'Touro Investidor', glow: 'rgba(246, 200, 95, 0.4)', rim: '#F6C85F' },
  urso: { label: 'Urso Estratégico', glow: 'rgba(0, 184, 189, 0.4)', rim: '#00B8BD' },
  lobo: { label: 'Lobo Trader', glow: 'rgba(56, 217, 224, 0.45)', rim: '#38D9E0' },
  leao: { label: 'Leão Investidor', glow: 'rgba(246, 186, 75, 0.45)', rim: '#F6BA4B' },
  tubarao: { label: 'Tubarão LPI', glow: 'rgba(46, 184, 230, 0.45)', rim: '#2EB8E6' },
  tartaruga: { label: 'Tartaruga Paciente', glow: 'rgba(52, 245, 197, 0.4)', rim: '#34F5C5' },
  aguia: { label: 'Águia Analítica', glow: 'rgba(0, 210, 214, 0.4)', rim: '#00D2D6' },
  formiga: { label: 'Formiga Disciplinada', glow: 'rgba(246, 200, 95, 0.36)', rim: '#F6C85F' },
  castor: { label: 'Castor Construtor', glow: 'rgba(0, 184, 189, 0.4)', rim: '#00B8BD' },
  cisne: { label: 'Cisne Negro', glow: 'rgba(56, 217, 224, 0.42)', rim: '#38D9E0' },
};

const OUTFIT_STYLES: Record<
  string,
  { border: string; ring: string; label: string }
> = {
  roupa_moletom_turquesa: {
    border: 'border-[#00D2D6]/85',
    ring: 'rgba(0, 210, 214, 0.42)',
    label: 'Moletom Turquesa',
  },
  roupa_terno_petroleo: {
    border: 'border-[#F6C85F]/85',
    ring: 'rgba(246, 200, 95, 0.42)',
    label: 'Terno Petról.',
  },
  roupa_camiseta_b3: {
    border: 'border-[#B9E5E8]/85',
    ring: 'rgba(185, 229, 232, 0.45)',
    label: 'Camiseta B3',
  },
  roupa_jaqueta_estrategista: {
    border: 'border-[#34F5C5]/85',
    ring: 'rgba(52, 245, 197, 0.42)',
    label: 'Jaqueta Estrat.',
  },
};

const SCENARIO_THEMES: Record<
  string,
  { bg: string; radial: string; accent: string; label: string }
> = {
  cenario_turquesa_nilo: {
    bg: 'from-[#023842] via-[#034C58] to-[#01242B]',
    radial: 'rgba(0, 210, 214, 0.3)',
    accent: '#00D2D6',
    label: 'Estúdio Turquesa',
  },
  cenario_escritorio_paulista: {
    bg: 'from-[#063447] via-[#0A5368] to-[#02232E]',
    radial: 'rgba(115, 216, 222, 0.28)',
    accent: '#73D8DE',
    label: 'Escritório',
  },
  cenario_biblioteca_valor: {
    bg: 'from-[#0B2E34] via-[#13464A] to-[#071F23]',
    radial: 'rgba(246, 200, 95, 0.26)',
    accent: '#F6C85F',
    label: 'Biblioteca',
  },
};

export const Avatar3DViewer: React.FC<Avatar3DViewerProps> = ({
  avatar,
  celebrating = false,
  heightClass = 'h-48 sm:h-52',
  compact = false,
  onTriggerCelebrate,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [tapBurst, setTapBurst] = useState(false);

  const portraitUrl = AVATAR_PORTRAIT_URLS[avatar.characterId];
  const meta = CHARACTER_META[avatar.characterId] ?? CHARACTER_META.coruja;
  const outfit =
    OUTFIT_STYLES[avatar.outfitId] ?? OUTFIT_STYLES.roupa_moletom_turquesa;
  const scenario =
    SCENARIO_THEMES[avatar.scenarioId] ?? SCENARIO_THEMES.cenario_turquesa_nilo;

  useEffect(() => {
    setImgFailed(false);
  }, [avatar.characterId]);

  const isBursting = celebrating || tapBurst;
  const animOn = avatar.animationsEnabled;

  const triggerReaction = () => {
    setTapBurst(true);
    window.setTimeout(() => setTapBurst(false), 820);
    if (onTriggerCelebrate) {
      onTriggerCelebrate();
    }
  };

  const renderAccessoryIcon = () => {
    switch (avatar.accessoryId) {
      case 'acessorio_relogio_dourado':
        return <Watch className="w-3.5 h-3.5 text-[#F6C85F]" />;
      case 'acessorio_mochila_explorador':
        return <Compass className="w-3.5 h-3.5 text-[#F69D5F]" />;
      case 'acessorio_chapeu_mestre':
        return <HardHat className="w-3.5 h-3.5 text-[#34F5C5]" />;
      default:
        return <Glasses className="w-3.5 h-3.5 text-[#00D2D6]" />;
    }
  };

  const renderScenarioIcon = () => {
    if (avatar.scenarioId === 'cenario_escritorio_paulista') {
      return <Building2 className="w-3.5 h-3.5 text-[#73D8DE]" />;
    }
    if (avatar.scenarioId === 'cenario_biblioteca_valor') {
      return <BookOpen className="w-3.5 h-3.5 text-[#F6C85F]" />;
    }
    return <Sparkles className="w-3.5 h-3.5 text-[#00D2D6]" />;
  };

  const frameSize = compact
    ? 'w-28 h-32 sm:w-32 sm:h-36'
    : 'w-32 h-36 sm:w-36 sm:h-40';

  return (
    <div
      className={`relative w-full ${heightClass} rounded-[20px] overflow-hidden bg-gradient-to-b ${scenario.bg} border border-[#00D2D6]/25 select-none flex items-center justify-center`}
    >
      {/* Atmospheric Backdrop Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${scenario.radial} 0%, transparent 68%)`,
        }}
      />

      {avatar.scenarioId === 'cenario_escritorio_paulista' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between px-4 opacity-25"
        >
          <div className="flex items-end gap-1.5">
            <div className="w-4 h-16 rounded-t bg-[#73D8DE]/40" />
            <div className="w-6 h-24 rounded-t bg-[#73D8DE]/30" />
          </div>
          <div className="flex items-end gap-1.5">
            <div className="w-5 h-20 rounded-t bg-[#73D8DE]/30" />
            <div className="w-4 h-14 rounded-t bg-[#73D8DE]/40" />
          </div>
        </div>
      )}

      {avatar.scenarioId === 'cenario_biblioteca_valor' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 bottom-2 top-3 flex justify-between opacity-25"
        >
          <div className="w-8 h-full border-r border-[#F6C85F]/40 flex flex-col justify-around py-2">
            <div className="h-1.5 w-6 bg-[#F6C85F]/50 rounded" />
            <div className="h-1.5 w-7 bg-[#00D2D6]/50 rounded" />
            <div className="h-1.5 w-5 bg-[#F6C85F]/50 rounded" />
          </div>
          <div className="w-8 h-full border-l border-[#F6C85F]/40 flex flex-col justify-around items-end py-2">
            <div className="h-1.5 w-6 bg-[#F6C85F]/50 rounded" />
            <div className="h-1.5 w-7 bg-[#00D2D6]/50 rounded" />
            <div className="h-1.5 w-5 bg-[#F6C85F]/50 rounded" />
          </div>
        </div>
      )}

      {/* Lightweight CSS Floating Ambient Orbs */}
      {animOn && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {[
            { left: '18%', delay: '0s', dur: '4.4s' },
            { left: '80%', delay: '1.3s', dur: '5.1s' },
            { left: '30%', delay: '2.4s', dur: '4.8s' },
            { left: '68%', delay: '0.7s', dur: '4.1s' },
          ].map((orb, idx) => (
            <span
              key={idx}
              className="animate-nilo-orb absolute bottom-2 w-1.5 h-1.5 rounded-full"
              style={{
                left: orb.left,
                backgroundColor: scenario.accent,
                animationDelay: orb.delay,
                animationDuration: orb.dur,
              }}
            />
          ))}
        </div>
      )}

      {/* Glowing Studio Pedestal Ring */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-2 w-40 sm:w-44 h-5 rounded-full blur-[1px] ${
          animOn ? 'animate-nilo-pedestal' : 'opacity-70'
        }`}
        style={{
          background: `radial-gradient(ellipse at center, ${meta.glow} 0%, rgba(0, 184, 189, 0.14) 62%, transparent 100%)`,
          borderBottom: `2px solid ${meta.rim}66`,
        }}
      />

      {/* Interactive Character with CSS Keyframe Micro-Animations */}
      <button
        type="button"
        onClick={triggerReaction}
        aria-label={`Interagir com ${meta.label}`}
        className={`relative z-10 flex items-center justify-center rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2D6] cursor-pointer active:scale-95 transition-transform ${
          isBursting ? 'animate-nilo-celebrate' : ''
        }`}
      >
        <div className={animOn ? 'animate-nilo-breathe' : ''}>
          <div className={animOn ? 'animate-nilo-tilt' : ''}>
            <div
              className={`relative ${frameSize} rounded-2xl overflow-hidden border-2 ${outfit.border} bg-[#023842] shadow-xl ${
                animOn ? 'animate-nilo-portrait-blink' : ''
              }`}
              style={{
                boxShadow: `0 10px 26px -4px ${outfit.ring}, 0 0 18px ${meta.glow}`,
              }}
            >
              {portraitUrl && !imgFailed ? (
                <>
                  <img
                    src={portraitUrl}
                    alt={`${meta.label} ilustrado em 3D`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover object-top"
                  />
                  {/* Subtle optical blink reflection aligned with irregular CSS blink cadence */}
                  {animOn && (
                    <span
                      aria-hidden="true"
                      className="animate-nilo-eye-glint pointer-events-none absolute inset-x-[18%] top-[24%] h-[20%] rounded-full bg-gradient-to-b from-white/35 via-[#00D2D6]/20 to-transparent blur-[2px]"
                    />
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <MascotAvatarSVG
                    avatar={avatar}
                    size={compact ? 'md' : 'md'}
                    celebrating={isBursting}
                    preferPortrait={false}
                  />
                </div>
              )}

              {/* Subtle Studio Specular Rim */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#02242A]/35 via-transparent to-white/10"
              />
            </div>
          </div>
        </div>
      </button>

      {/* Equipped Outfit / Accessory / Scenario Indicators */}
      <div className="pointer-events-none absolute left-3 bottom-3 flex items-center gap-1.5">
        <span
          title={`Roupa: ${outfit.label}`}
          className="w-7 h-7 rounded-lg bg-[#02242A]/85 border border-[#00D2D6]/30 flex items-center justify-center text-[#00D2D6] shadow-sm"
        >
          <Shirt className="w-3.5 h-3.5" />
        </span>
        <span
          title="Acessório equipado"
          className="w-7 h-7 rounded-lg bg-[#02242A]/85 border border-[#00D2D6]/30 flex items-center justify-center shadow-sm"
        >
          {renderAccessoryIcon()}
        </span>
        <span
          title={`Cenário: ${scenario.label}`}
          className="w-7 h-7 rounded-lg bg-[#02242A]/85 border border-[#00D2D6]/30 flex items-center justify-center shadow-sm"
        >
          {renderScenarioIcon()}
        </span>
      </div>

      {/* Top-Right Celebrate Trigger Only (No 360° Controls) */}
      {!compact && onTriggerCelebrate && (
        <button
          type="button"
          onClick={triggerReaction}
          className="absolute right-3 top-3 w-10 h-10 rounded-full bg-[#00D2D6] hover:bg-[#38E8EC] text-[#023842] flex items-center justify-center shadow-md transition-transform active:scale-95"
          title="Animar e celebrar"
          aria-label="Animar e celebrar"
        >
          <Sparkles className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
