/**
 * Tipos centrais do sistema de combate.
 * Esta camada é pura: não conhece Canvas, DOM nem tempo real.
 */

export type Element = 'mare' | 'magma' | 'corrente' | 'luz' | 'abismo';

export type Side = 'player' | 'enemy';

export interface Stats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  /** Chance de crítico em % (0-100). */
  critRate: number;
  /** Dano crítico adicional em % (ex.: 50 = +50%). */
  critDmg: number;
  /** Resistência a efeitos em %. */
  res: number;
  /** Precisão para aplicar efeitos em %. */
  acc: number;
}

export type StatKey = keyof Stats;

export type EffectType =
  | 'atkUp'
  | 'defUp'
  | 'spdUp'
  | 'regen'
  | 'atkDown'
  | 'defDown'
  | 'slow'
  | 'stun'
  | 'poison';

export interface ActiveEffect {
  type: EffectType;
  turns: number;
  /** Quem aplicou. */
  sourceId: string;
  /**
   * Número do turno global em que foi aplicado. Efeitos aplicados durante o
   * turno do próprio alvo não são descontados no fim desse turno.
   */
  appliedTurn: number;
}

/** Quem o jogador escolhe ao usar a habilidade. */
export type SkillTargeting = 'enemy' | 'ally' | 'none';

/** Sobre quem uma ação específica age. */
export type ActionTarget = 'selected' | 'allEnemies' | 'allAllies' | 'self' | 'lowestHpAlly';

export type SkillAction =
  | {
      kind: 'damage';
      target: ActionTarget;
      /** Multiplicador sobre o atributo escalado (ex.: 3.2 = 320% do ATK). */
      multiplier: number;
      scaling?: 'atk' | 'def' | 'hp';
      hits?: number;
    }
  | {
      kind: 'heal';
      target: ActionTarget;
      /** Fração da vida máxima do alvo (0-1). */
      percentMaxHp: number;
    }
  | {
      kind: 'effect';
      /** 'hit' = apenas alvos atingidos pela última ação de dano. */
      target: ActionTarget | 'hit';
      effect: EffectType;
      turns: number;
      /** Chance base em % (0-100). */
      chance: number;
    }
  | {
      kind: 'attackBar';
      target: ActionTarget | 'hit';
      /** Pontos de barra (100 = barra cheia). Negativo reduz. */
      amount: number;
    }
  | {
      kind: 'cleanse';
      target: ActionTarget;
    };

export interface SkillDef {
  id: string;
  name: string;
  description: string;
  /** Recarga em turnos do usuário. 0 = sempre disponível. */
  cooldown: number;
  targeting: SkillTargeting;
  actions: SkillAction[];
}

export type MonsterShape = 'fish' | 'jelly' | 'crab' | 'eel' | 'ray' | 'octopus' | 'nautilus' | 'shark';

/** Dados de aparência, usados apenas pela renderização. */
export interface MonsterLook {
  shape: MonsterShape;
  primary: string;
  secondary: string;
}

export interface MonsterDef {
  id: string;
  name: string;
  species: string;
  element: Element;
  baseStats: Stats;
  skills: string[];
  look: MonsterLook;
}

export interface Unit {
  /** Id único dentro da batalha. */
  uid: string;
  def: MonsterDef;
  side: Side;
  slot: number;
  maxHp: number;
  hp: number;
  stats: Stats;
  /** De 0 a 100; o monstro age quando chega a 100. */
  attackBar: number;
  cooldowns: Record<string, number>;
  effects: ActiveEffect[];
  alive: boolean;
}
