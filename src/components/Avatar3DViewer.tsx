import React from 'react';
import { Sparkles } from 'lucide-react';
import type { EquippedAvatar } from '../types/nilo';
import { AVATAR_LAYERS, hasAvatarArt } from '../data/avatarAssets';
import { AvatarPortrait, AvatarItemThumbnail } from './AvatarPortrait';
import { STORE_CATALOG } from '../data/initialState';

interface Avatar3DViewerProps {
  avatar: EquippedAvatar;
  celebrating?: boolean;
  heightClass?: string;
  compact?: boolean;
  onTriggerCelebrate?: () => void;
}

export const Avatar3DViewer: React.FC<Avatar3DViewerProps> = ({ avatar, celebrating = false, heightClass = 'h-48 sm:h-52', compact = false, onTriggerCelebrate }) => {
  const scene = AVATAR_LAYERS[avatar.scenarioId] ?? AVATAR_LAYERS.cenario_turquesa_nilo;
  const equippedIds = [avatar.outfitId, avatar.accessoryId, avatar.scenarioId];
  const name = (id: string) => STORE_CATALOG.find(item => item.id === id)?.name ?? id;
  return <div className={`nilo-avatar-studio ${heightClass}`}>
    <img src={scene.image} className="nilo-avatar-scenario" alt="" aria-hidden="true" />
    <AvatarPortrait avatar={avatar} size={compact ? 'md' : 'lg'} celebrating={celebrating} interactive onInteract={onTriggerCelebrate} />
    <div className="nilo-avatar-equipped" aria-label="Itens equipados">
      {equippedIds.map(id => <span key={id} title={name(id)}><AvatarItemThumbnail itemId={id} /><span className="sr-only">{name(id)}</span></span>)}
    </div>
    {!hasAvatarArt(avatar.characterId) && <span className="nilo-avatar-pending">Arte em preparação · Nilo provisório</span>}
    {avatar.characterId !== 'coruja' && hasAvatarArt(avatar.characterId) && <span className="nilo-avatar-pending">Roupas e acessórios disponíveis na coruja</span>}
    {!compact && onTriggerCelebrate && <button type="button" className="nilo-avatar-sparkle" aria-label="Animar e celebrar" onClick={onTriggerCelebrate}><Sparkles className="w-4 h-4" /></button>}
  </div>;
};
