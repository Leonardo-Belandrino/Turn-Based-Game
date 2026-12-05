import type { EffectType, Stats, Unit } from './types';

export interface EffectInfo {
  name: string;
  short: string;
  buff: boolean;
  color: string;
  /** Modificadores percentuais aplicados aos atributos enquanto ativo. */
  statMods?: Partial<Record<keyof Stats, number>>;
}

export const EFFECT_INFO: Record<EffectType, EffectInfo> = {
  atkUp: { name: 'Ataque aumentado', short: 'ATK+', buff: true, color: '#ff9a6b', statMods: { atk: 0.5 } },
  defUp: { name: 'Defesa aumentada', short: 'DEF+', buff: true, color: '#7fb8ff', statMods: { def: 0.7 } },
  spdUp: { name: 'Velocidade aumentada', short: 'VEL+', buff: true, color: '#8affc6', statMods: { spd: 0.3 } },
  regen: { name: 'Regeneração', short: 'REG', buff: true, color: '#9cff8a' },
  atkDown: { name: 'Ataque reduzido', short: 'ATK-', buff: false, color: '#c0563a', statMods: { atk: -0.5 } },
  defDown: { name: 'Defesa reduzida', short: 'DEF-', buff: false, color: '#3a62c0', statMods: { def: -0.7 } },
  slow: { name: 'Lentidão', short: 'LENTO', buff: false, color: '#5a9c80', statMods: { spd: -0.3 } },
  stun: { name: 'Atordoado', short: 'ATORD', buff: false, color: '#f2d64b' },
  poison: { name: 'Veneno', short: 'VEN', buff: false, color: '#b04bd6' },
};

/** Fração da vida máxima perdida por turno com Veneno. */
export const POISON_DAMAGE = 0.05;
/** Fração da vida máxima recuperada por turno com Regeneração. */
export const REGEN_HEAL = 0.15;
/** Chance mínima de resistir a um efeito nocivo (%). */
export const MIN_RESIST = 15;

export function hasEffect(unit: Unit, type: EffectType): boolean {
  return unit.effects.some((e) => e.type === type);
}

/** Atributo efetivo, considerando buffs e debuffs ativos. */
export function effectiveStat(unit: Unit, stat: keyof Stats): number {
  let mod = 0;
  const seen = new Set<EffectType>();
  for (const eff of unit.effects) {
    if (seen.has(eff.type)) continue;
    seen.add(eff.type);
    mod += EFFECT_INFO[eff.type].statMods?.[stat] ?? 0;
  }
  return unit.stats[stat] * Math.max(0.1, 1 + mod);
}

/**
 * Aplica (ou renova) um efeito. Efeitos do mesmo tipo não acumulam:
 * mantém-se a maior duração. Veneno é a exceção e acumula.
 */
export function addEffect(
  unit: Unit,
  type: EffectType,
  turns: number,
  sourceId: string,
  appliedTurn: number,
): void {
  if (type !== 'poison') {
    const existing = unit.effects.find((e) => e.type === type);
    if (existing) {
      if (turns >= existing.turns) {
        existing.turns = turns;
        existing.appliedTurn = appliedTurn;
      }
      return;
    }
  }
  unit.effects.push({ type, turns, sourceId, appliedTurn });
}
