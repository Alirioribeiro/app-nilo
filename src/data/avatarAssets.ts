import type { AvatarCharacterId } from '../types/nilo';
import idle from '../assets/images/avatar/idle.webp';
import touro from '../assets/images/avatar/touro.webp';
import urso from '../assets/images/avatar/urso.webp';
import lobo from '../assets/images/avatar/lobo.webp';
import leao from '../assets/images/avatar/leao.webp';
import tubarao from '../assets/images/avatar/tubarao.webp';
import oculos from '../assets/images/avatar/overlays/oculos.png';
import moletom from '../assets/images/avatar/overlays/moletom.png';
import mochila from '../assets/images/avatar/overlays/mochila.png';
import relogio from '../assets/images/avatar/overlays/relogio.png';
import chapeu from '../assets/images/avatar/overlays/chapeu.png';
import terno from '../assets/images/avatar/overlays/terno.png';
import camiseta from '../assets/images/avatar/overlays/camiseta.png';
import jaqueta from '../assets/images/avatar/overlays/jaqueta.png';
import estudio from '../assets/images/avatar/overlays/estudio.png';
import escritorio from '../assets/images/avatar/overlays/escritorio.png';
import biblioteca from '../assets/images/avatar/overlays/biblioteca.png';

export type AvatarPose = 'idle' | 'wave' | 'celebrate' | 'think';
type AvatarDefinition = { states: Record<AvatarPose, string> };
// Swap individual URLs for future pose files; all present artwork is usable offline.
const states = (image: string): AvatarDefinition => ({ states: { idle: image, wave: image, celebrate: image, think: image } });
export const avatar = states(idle);
export const AVATARS: Partial<Record<AvatarCharacterId, AvatarDefinition>> = {
  coruja: avatar, touro: states(touro), urso: states(urso), lobo: states(lobo),
  leao: states(leao), tubarao: states(tubarao),
};
export const hasAvatarArt = (character: AvatarCharacterId) => Boolean(AVATARS[character]);
export function resolveAvatarImage(character: AvatarCharacterId, pose: AvatarPose = 'idle') {
  const definition = AVATARS[character] ?? avatar;
  return definition.states[pose] || definition.states.idle || avatar.states.idle;
}

export type AvatarSlot = 'roupa' | 'oculos' | 'bone' | 'relogio' | 'mochila' | 'fundo';
export const SLOT_POSITIONS: Record<AvatarSlot, {left: string; top: string; width: string; height: string}> = {
  roupa: { left: '0%', top: '0%', width: '100%', height: '100%' },
  oculos: { left: '21%', top: '21%', width: '58%', height: '25%' },
  bone: { left: '29%', top: '0%', width: '44%', height: '23%' },
  relogio: { left: '30%', top: '76%', width: '12%', height: '15%' },
  mochila: { left: '8%', top: '57%', width: '17%', height: '34%' },
  fundo: { left: '0%', top: '0%', width: '100%', height: '100%' },
};
export interface AvatarLayer { image: string; slot: AvatarSlot; embedded?: boolean; provisional?: boolean; }
export const AVATAR_LAYERS: Record<string, AvatarLayer> = {
  roupa_moletom_turquesa: {image: moletom, slot: 'roupa', embedded: true},
  roupa_terno_petroleo: {image: terno, slot: 'roupa', provisional: true},
  roupa_camiseta_b3: {image: camiseta, slot: 'roupa', provisional: true},
  roupa_jaqueta_estrategista: {image: jaqueta, slot: 'roupa', provisional: true},
  acessorio_oculos_classico: {image: oculos, slot: 'oculos', embedded: true},
  acessorio_mochila_explorador: {image: mochila, slot: 'mochila', embedded: true},
  acessorio_relogio_dourado: {image: relogio, slot: 'relogio', provisional: true},
  acessorio_chapeu_mestre: {image: chapeu, slot: 'bone', provisional: true},
  cenario_turquesa_nilo: {image: estudio, slot: 'fundo'},
  cenario_escritorio_paulista: {image: escritorio, slot: 'fundo'},
  cenario_biblioteca_valor: {image: biblioteca, slot: 'fundo'},
};
