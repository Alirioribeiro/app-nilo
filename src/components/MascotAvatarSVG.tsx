import React, { useState } from 'react';
import { AvatarCharacterId, EquippedAvatar } from '../types/nilo';

export const NILO_MASCOT_PHOTO_URL = '/src/assets/images/nilo_owl_friendly_1795812775264.jpg';

export const AVATAR_PORTRAIT_URLS: Partial<Record<AvatarCharacterId, string>> = {
  coruja: '/src/assets/images/nilo_owl_friendly_1795812775264.jpg',
  touro: '/src/assets/images/avatar_touro_3d_1795812775029.jpg',
  urso: '/src/assets/images/avatar_urso_3d_1795812776494.jpg',
  lobo: '/src/assets/images/avatar_lobo_3d_1795812776849.jpg',
  leao: '/src/assets/images/avatar_leao_3d_1795812777313.jpg',
  tubarao: '/src/assets/images/avatar_tubarao_3d_1795812778298.jpg',
};

export const NiloMascotLogo: React.FC<{ size?: number; className?: string }> = ({
  size = 38,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <img
        src={NILO_MASCOT_PHOTO_URL}
        alt="Mascote Coruja Nilo"
        referrerPolicy="no-referrer"
        width={size}
        height={size}
        onError={() => setImgFailed(true)}
        style={{ width: size, height: size }}
        className={`object-cover rounded-full border-2 border-[#00D2D6]/65 shadow-sm ${className}`}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Mascote Coruja Nilo"
    >
      <rect width="64" height="64" rx="16" fill="url(#niloLogoBg)" />
      <path d="M16 18L24 14L26 22L16 24V18Z" fill="#B87638" />
      <path d="M48 18L40 14L38 22L48 24V18Z" fill="#B87638" />
      <ellipse cx="32" cy="34" rx="18" ry="16" fill="#C98744" />
      <ellipse cx="32" cy="36" rx="14" ry="12" fill="#F4DFC2" />
      <path d="M16 47C20 43 44 43 48 47V58C48 60 46 62 44 62H20C18 62 16 60 16 58V47Z" fill="#007E89" />
      <path d="M25 46L32 52L39 46" stroke="#00B8BD" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="24" cy="32" r="7" fill="#FFFFFF" stroke="#03454F" strokeWidth="2.5" />
      <circle cx="40" cy="32" r="7" fill="#FFFFFF" stroke="#03454F" strokeWidth="2.5" />
      <path d="M31 32H33" stroke="#03454F" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="24.5" cy="32" r="3" fill="#03454F" />
      <circle cx="39.5" cy="32" r="3" fill="#03454F" />
      <circle cx="25.5" cy="31" r="1" fill="#FFFFFF" />
      <circle cx="40.5" cy="31" r="1" fill="#FFFFFF" />
      <path d="M29 36L32 41L35 36H29Z" fill="#E89A2C" />
      <defs>
        <linearGradient id="niloLogoBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#03454F" />
          <stop offset="1" stopColor="#007E89" />
        </linearGradient>
      </defs>
    </svg>
  );
};

interface FullAvatarProps {
  avatar: EquippedAvatar;
  size?: 'sm' | 'md' | 'lg';
  celebrating?: boolean;
  preferPortrait?: boolean;
}

const CHARACTER_PALETTES: Record<
  AvatarCharacterId,
  {
    primary: string;
    primaryHighlight: string;
    secondary: string;
    belly: string;
    snout: string;
    iris: string;
    label: string;
  }
> = {
  coruja: {
    primary: '#C48141',
    primaryHighlight: '#E6AB6A',
    secondary: '#854D1F',
    belly: '#F6E6CE',
    snout: '#F09D28',
    iris: '#F3AC28',
    label: 'Nilo (Coruja)',
  },
  touro: {
    primary: '#7A492C',
    primaryHighlight: '#A76E4B',
    secondary: '#4C2A17',
    belly: '#DAB99A',
    snout: '#E3C3A3',
    iris: '#4C2A17',
    label: 'Touro Investidor',
  },
  urso: {
    primary: '#875A39',
    primaryHighlight: '#B2805B',
    secondary: '#56361F',
    belly: '#DFC5AC',
    snout: '#E7CFAF',
    iris: '#3D2414',
    label: 'Urso Estratégico',
  },
  lobo: {
    primary: '#5D707B',
    primaryHighlight: '#8598A4',
    secondary: '#374750',
    belly: '#EAF2F5',
    snout: '#DCE8EC',
    iris: '#00B8BD',
    label: 'Lobo Trader',
  },
  leao: {
    primary: '#C8802C',
    primaryHighlight: '#E7A64F',
    secondary: '#7B4614',
    belly: '#F7E0B8',
    snout: '#F2CFA0',
    iris: '#9C5A16',
    label: 'Leão Investidor',
  },
  tubarao: {
    primary: '#2A78A8',
    primaryHighlight: '#55A4D4',
    secondary: '#164B6E',
    belly: '#E5F3F9',
    snout: '#CBE7F5',
    iris: '#03454F',
    label: 'Tubarão LPI',
  },
  tartaruga: {
    primary: '#2A8975',
    primaryHighlight: '#4EB5A0',
    secondary: '#175447',
    belly: '#CFEFE4',
    snout: '#4FB09B',
    iris: '#175447',
    label: 'Tartaruga Paciente',
  },
  aguia: {
    primary: '#52423A',
    primaryHighlight: '#7D6A60',
    secondary: '#2E241F',
    belly: '#F6F3EE',
    snout: '#E8A328',
    iris: '#F3B834',
    label: 'Águia Analítica',
  },
  formiga: {
    primary: '#93392C',
    primaryHighlight: '#BF5D4E',
    secondary: '#5E2017',
    belly: '#E38A78',
    snout: '#B54E3E',
    iris: '#03454F',
    label: 'Formiga Disciplinada',
  },
  castor: {
    primary: '#955E36',
    primaryHighlight: '#BC8459',
    secondary: '#623A1C',
    belly: '#E6C9AE',
    snout: '#D7B08C',
    iris: '#3D2414',
    label: 'Castor Construtor',
  },
  cisne: {
    primary: '#1C2C35',
    primaryHighlight: '#36505E',
    secondary: '#0C161C',
    belly: '#344955',
    snout: '#E59A38',
    iris: '#00B8BD',
    label: 'Cisne Negro',
  },
};

export const MascotAvatarSVG: React.FC<FullAvatarProps> = ({
  avatar,
  size = 'lg',
  celebrating = false,
  preferPortrait = true,
}) => {
  const [portraitFailed, setPortraitFailed] = useState(false);
  const pal = CHARACTER_PALETTES[avatar.characterId] ?? CHARACTER_PALETTES.coruja;
  const dims =
    size === 'sm' ? 'w-20 h-20' : size === 'md' ? 'w-32 h-36' : 'w-48 h-56';

  const portraitUrl = preferPortrait ? AVATAR_PORTRAIT_URLS[avatar.characterId] : undefined;

  if (portraitUrl && !portraitFailed) {
    return (
      <div
        className={`relative rounded-2xl overflow-hidden border border-[#00D2D6]/40 bg-[#03454F] shadow-md select-none shrink-0 ${dims} ${
          avatar.animationsEnabled ? 'animate-nilo-breathe animate-nilo-tilt' : ''
        }`}
      >
        <img
          src={portraitUrl}
          alt={`${pal.label} em 3D`}
          referrerPolicy="no-referrer"
          onError={() => setPortraitFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  const outfitColors = (() => {
    switch (avatar.outfitId) {
      case 'roupa_terno_petroleo':
        return { main: '#03454F', shadow: '#022A31', trim: '#00B8BD', shirt: '#E4F5F6', tie: '#D99B26' };
      case 'roupa_camiseta_b3':
        return { main: '#E4F5F6', shadow: '#B9E5E8', trim: '#007E89', shirt: '#FFFFFF', tie: '' };
      case 'roupa_jaqueta_estrategista':
        return { main: '#102F38', shadow: '#071B21', trim: '#00B8BD', shirt: '#007E89', tie: '' };
      default:
        return { main: '#007E89', shadow: '#03454F', trim: '#00B8BD', shirt: '#03454F', tie: '' };
    }
  })();

  const hasGlasses = avatar.accessoryId === 'acessorio_oculos_classico';
  const hasWatch = avatar.accessoryId === 'acessorio_relogio_dourado';
  const hasBackpack = avatar.accessoryId === 'acessorio_mochila_explorador';
  const hasHat = avatar.accessoryId === 'acessorio_chapeu_mestre';
  const animClass = avatar.animationsEnabled ? 'animate-nilo-breathe' : '';
  const tiltClass = avatar.animationsEnabled ? 'animate-nilo-tilt' : '';
  const blinkClass = avatar.animationsEnabled ? 'animate-nilo-blink' : '';
  const uid = `${avatar.characterId}_${size}`;

  return (
    <div
      className={`relative flex items-center justify-center rounded-2xl overflow-hidden select-none shadow-sm shrink-0 ${dims}`}
      role="img"
      aria-label={`${pal.label} personalizado`}
    >
      <svg
        viewBox="0 0 220 260"
        className="w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`bgTurq_${uid}`} x1="0" y1="0" x2="220" y2="260" gradientUnits="userSpaceOnUse">
            <stop stopColor="#03454F" />
            <stop offset="0.55" stopColor="#006A75" />
            <stop offset="1" stopColor="#02323A" />
          </linearGradient>
          <radialGradient id={`headGrad_${uid}`} cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor={pal.primaryHighlight} />
            <stop offset="65%" stopColor={pal.primary} />
            <stop offset="100%" stopColor={pal.secondary} />
          </radialGradient>
          <linearGradient id={`torsoGrad_${uid}`} x1="0" y1="110" x2="220" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={outfitColors.main} />
            <stop offset="100%" stopColor={outfitColors.shadow} />
          </linearGradient>
        </defs>

        <rect width="220" height="260" rx="20" fill={`url(#bgTurq_${uid})`} />
        <ellipse cx="110" cy="237" rx="64" ry="12" fill="#01181C" opacity="0.55" />

        <g className={animClass}>
          {hasBackpack && (
            <g>
              <rect x="48" y="128" width="28" height="62" rx="10" fill="#D97B29" stroke="#03454F" strokeWidth="2" />
              <rect x="144" y="128" width="28" height="62" rx="10" fill="#D97B29" stroke="#03454F" strokeWidth="2" />
            </g>
          )}
          <rect x="82" y="192" width="18" height="32" rx="8" fill="#132F38" />
          <rect x="120" y="192" width="18" height="32" rx="8" fill="#132F38" />
          <ellipse cx="91" cy="226" rx="16" ry="7.5" fill="#0A1D24" />
          <ellipse cx="129" cy="226" rx="16" ry="7.5" fill="#0A1D24" />
          <path d="M78 227H104" stroke="#00B8BD" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M116 227H142" stroke="#00B8BD" strokeWidth="2.5" strokeLinecap="round" />

          <path
            d="M66 132C66 116 84 110 110 110C136 110 154 116 154 132L158 194C158 202 150 206 142 206H78C70 206 62 202 62 194L66 132Z"
            fill={`url(#torsoGrad_${uid})`}
            stroke="#022B33"
            strokeWidth="2"
          />
          <path d="M94 112L110 134L126 112Z" fill={outfitColors.shirt} />
          {outfitColors.tie && (
            <path d="M107 123H113L115 154L110 162L105 154L107 123Z" fill={outfitColors.tie} />
          )}

          <path
            d="M67 124C52 134 48 158 56 176C60 184 70 182 72 172L76 144"
            fill={`url(#headGrad_${uid})`}
            stroke="#022B33"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d={
              celebrating
                ? 'M153 124C168 112 178 96 170 86C164 80 154 88 152 104L146 136'
                : 'M153 124C168 134 172 158 164 176C160 184 150 182 148 172L144 144'
            }
            fill={`url(#headGrad_${uid})`}
            stroke="#022B33"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {hasWatch && (
            <g transform={celebrating ? 'translate(161, 96)' : 'translate(154, 166)'}>
              <rect x="-7" y="-5" width="14" height="10" rx="3" fill="#D99B26" stroke="#03454F" strokeWidth="1.5" />
              <circle cx="0" cy="0" r="3" fill="#FFF7E0" />
            </g>
          )}

          <g className={tiltClass}>
            <ellipse cx="110" cy="84" rx="42" ry="38" fill={`url(#headGrad_${uid})`} stroke="#022B33" strokeWidth="2" />
            <ellipse cx="110" cy="91" rx="31" ry="25" fill={pal.belly} opacity="0.96" />

            <g className={blinkClass}>
              <circle cx="93" cy="82" r="11" fill="#FFFFFF" stroke="#03454F" strokeWidth="1.8" />
              <circle cx="127" cy="82" r="11" fill="#FFFFFF" stroke="#03454F" strokeWidth="1.8" />
              <circle cx="94" cy="82" r="7" fill={pal.iris} />
              <circle cx="126" cy="82" r="7" fill={pal.iris} />
              <circle cx="94" cy="82" r="4.2" fill="#061E24" />
              <circle cx="126" cy="82" r="4.2" fill="#061E24" />
              <circle cx="96" cy="79.5" r="2" fill="#FFFFFF" />
              <circle cx="128" cy="79.5" r="2" fill="#FFFFFF" />
            </g>

            {hasGlasses && (
              <g>
                <circle cx="93" cy="82" r="13.5" fill="rgba(220,250,255,0.14)" stroke="#03454F" strokeWidth="3" />
                <circle cx="127" cy="82" r="13.5" fill="rgba(220,250,255,0.14)" stroke="#03454F" strokeWidth="3" />
                <line x1="106.5" y1="82" x2="113.5" y2="82" stroke="#03454F" strokeWidth="3" />
              </g>
            )}

            <ellipse cx="110" cy="98" rx="13" ry="8.5" fill={pal.snout} stroke="#03454F" strokeWidth="1.4" />
            <path d="M103 99Q110 105 117 99" stroke="#03454F" strokeWidth="2" fill="none" strokeLinecap="round" />

            {hasHat && (
              <g>
                <ellipse cx="110" cy="48" rx="44" ry="8" fill="#03454F" />
                <path d="M84 48C86 30 96 24 110 24C124 24 134 30 136 48Z" fill="#007E89" stroke="#03454F" strokeWidth="2" />
                <rect x="85" y="42" width="50" height="5" fill="#D99B26" />
              </g>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
};
