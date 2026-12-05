import type { SkillDef } from '../core/types';

/**
 * Catálogo de habilidades. Cada habilidade é só dados: uma lista de ações
 * executadas em ordem pelo motor. Para criar uma nova, combine ações.
 */
const list: SkillDef[] = [
  // ---------------------------------------------------------------- Serrafim
  {
    id: 'mordida_serrilhada',
    name: 'Mordida Serrilhada',
    description: 'Morde o alvo. 30% de chance de reduzir a defesa por 2 turnos.',
    cooldown: 0,
    targeting: 'enemy',
    actions: [
      { kind: 'damage', target: 'selected', multiplier: 3.6 },
      { kind: 'effect', target: 'hit', effect: 'defDown', turns: 2, chance: 30 },
    ],
  },
  {
    id: 'frenesi',
    name: 'Frenesi Sanguíneo',
    description: 'Aumenta o próprio ataque por 2 turnos e ataca 3 vezes.',
    cooldown: 3,
    targeting: 'enemy',
    actions: [
      { kind: 'effect', target: 'self', effect: 'atkUp', turns: 2, chance: 100 },
      { kind: 'damage', target: 'selected', multiplier: 1.7, hits: 3 },
    ],
  },
  {
    id: 'corte_das_mares',
    name: 'Corte das Marés',
    description: 'Uma onda cortante atinge todos os inimigos.',
    cooldown: 4,
    targeting: 'none',
    actions: [{ kind: 'damage', target: 'allEnemies', multiplier: 2.6 }],
  },

  // ----------------------------------------------------------------- Medúsia
  {
    id: 'ferroada_luminosa',
    name: 'Ferroada Luminosa',
    description: 'Ataca com tentáculos brilhantes. 25% de chance de reduzir o ataque por 2 turnos.',
    cooldown: 0,
    targeting: 'enemy',
    actions: [
      { kind: 'damage', target: 'selected', multiplier: 3.2 },
      { kind: 'effect', target: 'hit', effect: 'atkDown', turns: 2, chance: 25 },
    ],
  },
  {
    id: 'veu_curativo',
    name: 'Véu Curativo',
    description: 'Recupera 25% da vida de todos os aliados.',
    cooldown: 3,
    targeting: 'none',
    actions: [{ kind: 'heal', target: 'allAllies', percentMaxHp: 0.25 }],
  },
  {
    id: 'mare_serena',
    name: 'Maré Serena',
    description: 'Remove efeitos nocivos dos aliados e concede Regeneração por 2 turnos.',
    cooldown: 4,
    targeting: 'none',
    actions: [
      { kind: 'cleanse', target: 'allAllies' },
      { kind: 'effect', target: 'allAllies', effect: 'regen', turns: 2, chance: 100 },
    ],
  },

  // --------------------------------------------------------------- Conchador
  {
    id: 'concha_giratoria',
    name: 'Concha Giratória',
    description: 'Gira e acerta o alvo. Dano baseado na defesa.',
    cooldown: 0,
    targeting: 'enemy',
    actions: [{ kind: 'damage', target: 'selected', multiplier: 3.0, scaling: 'def' }],
  },
  {
    id: 'carapaca_espiral',
    name: 'Carapaça Espiral',
    description: 'Aumenta a defesa de todos os aliados por 2 turnos.',
    cooldown: 3,
    targeting: 'none',
    actions: [{ kind: 'effect', target: 'allAllies', effect: 'defUp', turns: 2, chance: 100 }],
  },
  {
    id: 'pressao_abissal',
    name: 'Pressão Abissal',
    description: 'Esmaga todos os inimigos (dano pela defesa). 50% de chance de causar Lentidão por 2 turnos.',
    cooldown: 4,
    targeting: 'none',
    actions: [
      { kind: 'damage', target: 'allEnemies', multiplier: 1.9, scaling: 'def' },
      { kind: 'effect', target: 'hit', effect: 'slow', turns: 2, chance: 50 },
    ],
  },

  // --------------------------------------------------------------- Voltaguia
  {
    id: 'choque',
    name: 'Choque',
    description: 'Ataca 2 vezes. 20% de chance de atordoar por 1 turno.',
    cooldown: 0,
    targeting: 'enemy',
    actions: [
      { kind: 'damage', target: 'selected', multiplier: 1.8, hits: 2 },
      { kind: 'effect', target: 'hit', effect: 'stun', turns: 1, chance: 20 },
    ],
  },
  {
    id: 'descarga_em_cadeia',
    name: 'Descarga em Cadeia',
    description: 'Atinge todos os inimigos e reduz a barra de ataque deles em 25%.',
    cooldown: 3,
    targeting: 'none',
    actions: [
      { kind: 'damage', target: 'allEnemies', multiplier: 2.0 },
      { kind: 'attackBar', target: 'hit', amount: -25 },
    ],
  },
  {
    id: 'corrente_galvanica',
    name: 'Corrente Galvânica',
    description: 'Enche 30% da barra de ataque dos aliados e aumenta a velocidade deles por 2 turnos.',
    cooldown: 4,
    targeting: 'none',
    actions: [
      { kind: 'attackBar', target: 'allAllies', amount: 30 },
      { kind: 'effect', target: 'allAllies', effect: 'spdUp', turns: 2, chance: 100 },
    ],
  },

  // ---------------------------------------------------------------- Fumarola
  {
    id: 'pinca_escaldante',
    name: 'Pinça Escaldante',
    description: 'Ataca com a pinça fervente. 30% de chance de envenenar por 2 turnos.',
    cooldown: 0,
    targeting: 'enemy',
    actions: [
      { kind: 'damage', target: 'selected', multiplier: 3.4 },
      { kind: 'effect', target: 'hit', effect: 'poison', turns: 2, chance: 30 },
    ],
  },
  {
    id: 'jato_vulcanico',
    name: 'Jato Vulcânico',
    description: 'Ataca 2 vezes. 35% de chance de atordoar por 1 turno.',
    cooldown: 3,
    targeting: 'enemy',
    actions: [
      { kind: 'damage', target: 'selected', multiplier: 2.4, hits: 2 },
      { kind: 'effect', target: 'hit', effect: 'stun', turns: 1, chance: 35 },
    ],
  },
  {
    id: 'erupcao',
    name: 'Erupção',
    description: 'Atinge todos os inimigos. 50% de chance de reduzir a defesa por 2 turnos.',
    cooldown: 5,
    targeting: 'none',
    actions: [
      { kind: 'damage', target: 'allEnemies', multiplier: 2.8 },
      { kind: 'effect', target: 'hit', effect: 'defDown', turns: 2, chance: 50 },
    ],
  },

  // -------------------------------------------------------------- Planarraia
  {
    id: 'golpe_de_cauda',
    name: 'Golpe de Cauda',
    description: 'Chicoteia o alvo. 40% de chance de causar Lentidão por 2 turnos.',
    cooldown: 0,
    targeting: 'enemy',
    actions: [
      { kind: 'damage', target: 'selected', multiplier: 3.2 },
      { kind: 'effect', target: 'hit', effect: 'slow', turns: 2, chance: 40 },
    ],
  },
  {
    id: 'ferrao_toxico',
    name: 'Ferrão Tóxico',
    description: 'Ataca e aplica 2 venenos por 3 turnos (70% cada).',
    cooldown: 3,
    targeting: 'enemy',
    actions: [
      { kind: 'damage', target: 'selected', multiplier: 3.0 },
      { kind: 'effect', target: 'hit', effect: 'poison', turns: 3, chance: 70 },
      { kind: 'effect', target: 'hit', effect: 'poison', turns: 3, chance: 70 },
    ],
  },
  {
    id: 'voo_rasante',
    name: 'Voo Rasante',
    description: 'Ataca com força e aumenta a própria velocidade por 2 turnos.',
    cooldown: 4,
    targeting: 'enemy',
    actions: [
      { kind: 'damage', target: 'selected', multiplier: 4.4 },
      { kind: 'effect', target: 'self', effect: 'spdUp', turns: 2, chance: 100 },
    ],
  },

  // --------------------------------------------------------------- Tintáculo
  {
    id: 'tentaculos',
    name: 'Tentáculos',
    description: 'Ataca 4 vezes. 30% de chance de reduzir o ataque por 2 turnos.',
    cooldown: 0,
    targeting: 'enemy',
    actions: [
      { kind: 'damage', target: 'selected', multiplier: 0.95, hits: 4 },
      { kind: 'effect', target: 'hit', effect: 'atkDown', turns: 2, chance: 30 },
    ],
  },
  {
    id: 'nuvem_de_tinta',
    name: 'Nuvem de Tinta',
    description: 'Atinge todos os inimigos. 75% de chance de reduzir o ataque por 2 turnos.',
    cooldown: 3,
    targeting: 'none',
    actions: [
      { kind: 'damage', target: 'allEnemies', multiplier: 1.6 },
      { kind: 'effect', target: 'hit', effect: 'atkDown', turns: 2, chance: 75 },
    ],
  },
  {
    id: 'abraco_esmagador',
    name: 'Abraço Esmagador',
    description: 'Golpe devastador. 40% de chance de atordoar por 1 turno.',
    cooldown: 4,
    targeting: 'enemy',
    actions: [
      { kind: 'damage', target: 'selected', multiplier: 4.8 },
      { kind: 'effect', target: 'hit', effect: 'stun', turns: 1, chance: 40 },
    ],
  },

  // --------------------------------------------------------------- Lumíngulo
  {
    id: 'isca_luminosa',
    name: 'Isca Luminosa',
    description: 'Atrai e morde o alvo, reduzindo a barra de ataque dele em 15%.',
    cooldown: 0,
    targeting: 'enemy',
    actions: [
      { kind: 'damage', target: 'selected', multiplier: 3.3 },
      { kind: 'attackBar', target: 'hit', amount: -15 },
    ],
  },
  {
    id: 'mandibula_do_abismo',
    name: 'Mandíbula do Abismo',
    description: 'Uma mordida colossal.',
    cooldown: 3,
    targeting: 'enemy',
    actions: [{ kind: 'damage', target: 'selected', multiplier: 5.2 }],
  },
  {
    id: 'escuridao_total',
    name: 'Escuridão Total',
    description: 'Atinge todos os inimigos. 60% de chance de reduzir a defesa por 2 turnos.',
    cooldown: 5,
    targeting: 'none',
    actions: [
      { kind: 'damage', target: 'allEnemies', multiplier: 2.6 },
      { kind: 'effect', target: 'hit', effect: 'defDown', turns: 2, chance: 60 },
    ],
  },
];

export const SKILLS: Record<string, SkillDef> = Object.fromEntries(list.map((s) => [s.id, s]));
