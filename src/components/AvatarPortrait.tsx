import React, { useState } from 'react';
import { AvatarCharacterId, EquippedAvatar } from '../types/nilo';

export type NiloMascotMood =
  | 'feliz'
  | 'confiante'
  | 'analitico'
  | 'surpreso'
  | 'focado'
  | 'conquista'
  | 'polegar';

/**
 * Artes confirmadas da coruja Nilo (óculos pretos e blazer petróleo com "n." dourado).
 * - nilo-minimal-*.png: uso dentro do aplicativo.
 * - nilo-signature-polegar.webp: uso exclusivo em login e boas-vindas.
 */
export const NILO_MASCOT_ASSETS: Record<NiloMascotMood, string> = {
  feliz: '/mascote/nilo-minimal-feliz.png',
  confiante: '/mascote/nilo-minimal-confiante.png',
  analitico: '/mascote/nilo-minimal-analitico.png',
  surpreso: '/mascote/nilo-minimal-surpreso.png',
  focado: '/mascote/nilo-minimal-focado.png',
  conquista: '/mascote/nilo-minimal-conquista.png',
  polegar: '/mascote/nilo-signature-polegar.webp',
};

/**
 * Mapa preservado para compatibilidade não destrutiva com o catálogo legado.
 * Todos os retratos apontam para as artes confirmadas da coruja Nilo.
 */
export const AVATAR_PORTRAIT_URLS: Record<AvatarCharacterId, string> = {
  coruja: NILO_MASCOT_ASSETS.feliz,
  touro: NILO_MASCOT_ASSETS.confiante,
  urso: NILO_MASCOT_ASSETS.analitico,
  lobo: NILO_MASCOT_ASSETS.focado,
  leao: NILO_MASCOT_ASSETS.conquista,
  tubarao: NILO_MASCOT_ASSETS.analitico,
  tartaruga: NILO_MASCOT_ASSETS.focado,
  aguia: NILO_MASCOT_ASSETS.confiante,
  formiga: NILO_MASCOT_ASSETS.feliz,
  castor: NILO_MASCOT_ASSETS.focado,
  cisne: NILO_MASCOT_ASSETS.surpreso,
};

export function formatCompactUserName(fullName: string): string {
  const first = fullName.trim().split(/\s+/).filter(Boolean)[0];
  return first ? first.slice(0, 20) : 'Investidor';
}

export const NiloMascotFallback: React.FC<{
  size?: number;
  className?: string;
}> = ({ size = 44, className = '' }) => (
  <span
    aria-hidden="true"
    style={{ width: size, height: size }}
    className={`rounded-full bg-petroleo inline-flex items-center justify-center shrink-0 select-none ${className}`}
  >
    <span
      className="font-bold tracking-tight text-dourado leading-none"
      style={{ fontSize: Math.max(14, Math.round(size * 0.48)) }}
    >
      n.
    </span>
  </span>
);

export const AvatarPortrait: React.FC<{
  mood?: NiloMascotMood;
  size?: number;
  alt?: string;
  className?: string;
}> = ({ mood = 'feliz', size = 44, alt = 'Mascote Nilo', className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return <NiloMascotFallback size={size} className={className} />;
  }

  return (
    <img
      src={NILO_MASCOT_ASSETS[mood]}
      alt={alt}
      width={size}
      height={size}
      onError={() => setImgFailed(true)}
      style={{ width: size, height: size }}
      className={`rounded-full object-cover border border-borda-sutil bg-petroleo shrink-0 select-none ${className}`}
    />
  );
};

export const NiloMascotImage = AvatarPortrait;

export const UserAvatarCircle: React.FC<{
  avatar?: EquippedAvatar;
  size?: number;
  className?: string;
}> = ({ size = 36, className = '' }) => (
  <span
    style={{ width: size, height: size }}
    className={`rounded-full bg-petroleo inline-flex items-center justify-center overflow-hidden shrink-0 ${className}`}
  >
    <AvatarPortrait mood="feliz" size={size} alt="Perfil Nilo" className="border-0" />
  </span>
);

export const NiloMascotLogo: React.FC<{
  size?: number;
  mood?: NiloMascotMood;
  className?: string;
}> = ({ size = 40, mood = 'feliz', className = '' }) => (
  <AvatarPortrait mood={mood} size={size} alt="Mascote Nilo" className={className} />
);

interface FullAvatarProps {
  avatar?: EquippedAvatar;
  size?: 'sm' | 'md' | 'lg';
  celebrating?: boolean;
  mood?: NiloMascotMood;
  preferPortrait?: boolean;
}

export const MascotAvatarPortrait: React.FC<FullAvatarProps> = ({
  size = 'md',
  celebrating = false,
  mood,
}) => {
  const px = size === 'sm' ? 40 : size === 'md' ? 56 : 96;
  const resolvedMood: NiloMascotMood = mood ?? (celebrating ? 'conquista' : 'feliz');
  return <AvatarPortrait mood={resolvedMood} size={px} alt="Mascote Nilo" />;
};
