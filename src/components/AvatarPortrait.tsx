import React, { useEffect, useState } from 'react';
import type { EquippedAvatar } from '../types/nilo';
import { avatar as defaultAvatar, AVATAR_LAYERS, hasAvatarArt, resolveAvatarImage, SLOT_POSITIONS, type AvatarPose } from '../data/avatarAssets';

export function NiloMascotLogo({ size = 38, className = '' }: { size?: number; className?: string }) {
  return <img src={defaultAvatar.states.idle} alt="Mascote Coruja Nilo" width={size} height={size} draggable={false}
    className={`nilo-logo ${className}`} style={{width: size, height: size}} />;
}

export function AvatarItemThumbnail({ itemId, className = '' }: {itemId: string; className?: string}) {
  const layer = AVATAR_LAYERS[itemId];
  return layer ? <img src={layer.image} alt="" draggable={false} loading="lazy" className={`nilo-item-thumbnail ${className}`} /> : null;
}

interface Props {
  avatar: EquippedAvatar;
  size?: 'sm' | 'md' | 'lg';
  celebrating?: boolean;
  pose?: AvatarPose;
  interactive?: boolean;
  preview?: boolean;
  className?: string;
  onInteract?: () => void;
}

// One shared renderer for Home, Conecta, Meu Avatar and Loja. No SVG fallback.
export function AvatarPortrait({ avatar, size = 'lg', celebrating = false, pose = 'idle', interactive = false, preview = false, className = '', onInteract }: Props) {
  const [tap, setTap] = useState(0);
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const anim = avatar.animationsEnabled;
  const wanted = resolveAvatarImage(avatar.characterId, celebrating || tap ? 'celebrate' : pose);
  const idle = resolveAvatarImage(avatar.characterId, 'idle');
  const source = [wanted, idle, defaultAvatar.states.idle].find(url => !failedUrls.includes(url));
  const idleFailed = !source;
  const isOwl = avatar.characterId === 'coruja' || !hasAvatarArt(avatar.characterId) || source === defaultAvatar.states.idle;
  useEffect(() => { if (!tap) return; const timer = window.setTimeout(() => setTap(0), 950); return () => window.clearTimeout(timer); }, [tap]);
  const layers = [AVATAR_LAYERS[avatar.outfitId], AVATAR_LAYERS[avatar.accessoryId]].filter(layer => layer && !layer.embedded);
  const portrait = <div className={`nilo-avatar-portrait nilo-avatar-${size} ${anim ? 'nilo-avatar-motion' : ''} ${preview ? 'nilo-avatar-preview' : ''} ${className}`}>
    <div className="nilo-avatar-float"><div className="nilo-avatar-breathe"><div key={tap || (celebrating ? 'celebrate' : 'idle')} className={`nilo-avatar-body ${anim && (tap || celebrating) ? 'nilo-avatar-celebrate' : ''}`}>
      {!idleFailed ? <img className={`nilo-avatar-image ${isOwl ? '' : 'nilo-avatar-alt'}`} src={source} alt={isOwl ? 'Coruja Nilo 3D' : `Avatar ${avatar.characterId} 3D`} draggable={false} decoding="async" onError={() => { if (source) setFailedUrls(previous => previous.includes(source) ? previous : [...previous, source]); }} /> : <span className="nilo-avatar-unavailable">Imagem indisponível</span>}
      {isOwl && !idleFailed && layers.map(layer => <img key={layer.slot} className="nilo-avatar-layer" style={SLOT_POSITIONS[layer.slot]} src={layer.image} alt="" aria-hidden="true" draggable={false} />)}
    </div></div></div>
  </div>;
  return interactive ? <button type="button" className={`nilo-avatar-touch ${anim ? 'nilo-avatar-touch-motion' : ''}`} aria-label="Interagir com o avatar" onClick={() => { if (anim) setTap(t => t + 1); onInteract?.(); }}>{portrait}</button> : portrait;
}
