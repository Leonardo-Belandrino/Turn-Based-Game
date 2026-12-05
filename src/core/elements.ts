import type { Element } from './types';

export const ELEMENT_INFO: Record<Element, { name: string; color: string }> = {
  mare: { name: 'Maré', color: '#3fa9ff' },
  magma: { name: 'Magma', color: '#ff6a3d' },
  corrente: { name: 'Corrente', color: '#5fe3b0' },
  luz: { name: 'Luz', color: '#ffe680' },
  abismo: { name: 'Abismo', color: '#b37bff' },
};

/**
 * Ciclo principal: Maré > Magma > Corrente > Maré.
 * Luz e Abismo são fortes um contra o outro.
 */
const STRONG_AGAINST: Record<Element, Element[]> = {
  mare: ['magma'],
  magma: ['corrente'],
  corrente: ['mare'],
  luz: ['abismo'],
  abismo: ['luz'],
};

export type Matchup = 'advantage' | 'disadvantage' | 'neutral';

export function getMatchup(attacker: Element, defender: Element): Matchup {
  if (STRONG_AGAINST[attacker].includes(defender)) return 'advantage';
  if (STRONG_AGAINST[defender].includes(attacker) && !STRONG_AGAINST[attacker].includes(defender)) {
    // Luz/Abismo são mútuos, então nunca caem aqui.
    return 'disadvantage';
  }
  return 'neutral';
}

export const MATCHUP_RULES = {
  advantage: { damage: 1.3, bonusCrit: 15, glancingChance: 0 },
  disadvantage: { damage: 0.85, bonusCrit: 0, glancingChance: 50 },
  neutral: { damage: 1, bonusCrit: 0, glancingChance: 0 },
} as const;
