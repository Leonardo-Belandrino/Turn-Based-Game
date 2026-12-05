import { describe, expect, it } from 'vitest';
import { chooseAction } from '../src/core/ai';
import { Battle } from '../src/core/battle';
import { getMatchup } from '../src/core/elements';
import type { MonsterDef, SkillDef } from '../src/core/types';
import { ENEMY_TEAM, MONSTERS, PLAYER_TEAM } from '../src/data/monsters';
import { SKILLS } from '../src/data/skills';

function dummy(id: string, spd: number, overrides: Partial<MonsterDef> = {}): MonsterDef {
  return {
    id,
    name: id,
    species: 'teste',
    element: 'mare',
    baseStats: { hp: 10000, atk: 1000, def: 500, spd, critRate: 0, critDmg: 50, res: 0, acc: 0 },
    skills: ['basic'],
    look: { shape: 'fish', primary: '#fff', secondary: '#000' },
    ...overrides,
  };
}

const TEST_SKILLS: Record<string, SkillDef> = {
  basic: {
    id: 'basic',
    name: 'Básico',
    description: '',
    cooldown: 0,
    targeting: 'enemy',
    actions: [{ kind: 'damage', target: 'selected', multiplier: 1 }],
  },
  big: {
    id: 'big',
    name: 'Forte',
    description: '',
    cooldown: 3,
    targeting: 'enemy',
    actions: [{ kind: 'damage', target: 'selected', multiplier: 2 }],
  },
  stun: {
    id: 'stun',
    name: 'Atordoar',
    description: '',
    cooldown: 0,
    targeting: 'enemy',
    actions: [{ kind: 'effect', target: 'selected', effect: 'stun', turns: 1, chance: 100 }],
  },
};

describe('elementos', () => {
  it('segue o ciclo Maré > Magma > Corrente > Maré', () => {
    expect(getMatchup('mare', 'magma')).toBe('advantage');
    expect(getMatchup('magma', 'corrente')).toBe('advantage');
    expect(getMatchup('corrente', 'mare')).toBe('advantage');
    expect(getMatchup('magma', 'mare')).toBe('disadvantage');
    expect(getMatchup('mare', 'mare')).toBe('neutral');
  });

  it('Luz e Abismo são fortes um contra o outro', () => {
    expect(getMatchup('luz', 'abismo')).toBe('advantage');
    expect(getMatchup('abismo', 'luz')).toBe('advantage');
    expect(getMatchup('luz', 'mare')).toBe('neutral');
  });
});

describe('barra de ataque', () => {
  it('o mais rápido age primeiro e age mais vezes', () => {
    const b = new Battle([dummy('rapido', 200)], [dummy('lento', 100)], { seed: 1, skills: TEST_SKILLS });
    const order: string[] = [];
    for (let i = 0; i < 6; i++) {
      b.nextTurn();
      order.push(b.activeUnit!.def.id);
      b.act('basic');
    }
    expect(order[0]).toBe('rapido');
    expect(order.filter((x) => x === 'rapido').length).toBe(4);
  });

  it('a previsão de ordem bate com a ordem real', () => {
    const b = new Battle(PLAYER_TEAM, ENEMY_TEAM, { seed: 7, skills: SKILLS });
    const predicted = b.predictTurnOrder(5).map((u) => u.uid);
    const actual: string[] = [];
    while (actual.length < 5) {
      b.nextTurn();
      if (!b.activeUnit) continue;
      actual.push(b.activeUnit.uid);
      b.act(b.activeUnit.def.skills[0]);
    }
    expect(actual).toEqual(predicted);
  });
});

describe('habilidades', () => {
  it('respeita a recarga', () => {
    const b = new Battle([dummy('a', 200, { skills: ['basic', 'big'] })], [dummy('b', 10, { baseStats: { ...dummy('b', 10).baseStats, hp: 1e9 } })], {
      seed: 1,
      skills: TEST_SKILLS,
    });
    b.nextTurn();
    const a = b.activeUnit!;
    b.act('big');
    expect(b.canUse(a, 'big')).toBe(false);
    for (let i = 0; i < 2; i++) {
      b.nextTurn();
      expect(b.activeUnit).toBe(a);
      expect(b.canUse(a, 'big')).toBe(false);
      b.act('basic');
    }
    b.nextTurn();
    expect(b.canUse(a, 'big')).toBe(true);
  });

  it('vantagem elemental causa mais dano', () => {
    const run = (element: 'mare' | 'corrente') => {
      const b = new Battle([dummy('a', 200, { element })], [dummy('b', 10, { element: 'magma' })], { seed: 3, skills: TEST_SKILLS });
      b.nextTurn();
      const ev = b.act('basic').find((e) => e.type === 'damage');
      return ev && ev.type === 'damage' ? ev.amount : 0;
    };
    // Maré tem vantagem sobre Magma; Corrente está em desvantagem contra Magma.
    expect(run('mare')).toBeGreaterThan(run('corrente'));
  });

  it('atordoamento faz o alvo perder o turno', () => {
    // Sempre há 15% de chance mínima de resistir: procura uma semente em que o efeito pegou.
    let b!: Battle;
    for (let seed = 1; seed < 50; seed++) {
      b = new Battle([dummy('a', 200, { skills: ['stun', 'basic'] })], [dummy('b', 150)], { seed, skills: TEST_SKILLS });
      b.nextTurn();
      if (b.act('stun').some((e) => e.type === 'effectApplied')) break;
    }
    const events = b.nextTurn();
    expect(events.some((e) => e.type === 'turnSkipped')).toBe(true);
    expect(b.activeUnit).toBeNull();
    const target = b.units[1];
    expect(target.effects.length).toBe(0);
  });
});

describe('batalha completa', () => {
  it('termina com um vencedor quando ambos os lados usam a IA', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const b = new Battle(PLAYER_TEAM, ENEMY_TEAM, { seed, skills: SKILLS });
      let guard = 0;
      while (!b.winner && guard++ < 1000) {
        b.nextTurn();
        if (b.activeUnit) {
          const d = chooseAction(b, b.activeUnit);
          b.act(d.skillId, d.targetUid);
        }
      }
      expect(b.winner).not.toBeNull();
    }
  });

  it('todos os monstros usam habilidades existentes', () => {
    for (const m of Object.values(MONSTERS)) {
      for (const s of m.skills) expect(SKILLS[s], `${m.id}:${s}`).toBeDefined();
    }
  });
});
