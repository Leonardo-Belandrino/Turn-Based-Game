import type { MonsterDef } from '../core/types';

/** Bestiário inicial: criaturas originais das profundezas. */
const list: MonsterDef[] = [
  {
    id: 'serrafim',
    name: 'Serrafim',
    species: 'Tubarão-serra',
    element: 'mare',
    baseStats: { hp: 9800, atk: 880, def: 480, spd: 108, critRate: 30, critDmg: 80, res: 15, acc: 10 },
    skills: ['mordida_serrilhada', 'frenesi', 'corte_das_mares'],
    look: { shape: 'shark', primary: '#3d7fc4', secondary: '#cfe6ff' },
  },
  {
    id: 'medusia',
    name: 'Medúsia',
    species: 'Medusa luminosa',
    element: 'luz',
    baseStats: { hp: 10500, atk: 600, def: 560, spd: 112, critRate: 15, critDmg: 50, res: 30, acc: 0 },
    skills: ['ferroada_luminosa', 'veu_curativo', 'mare_serena'],
    look: { shape: 'jelly', primary: '#ffe9a8', secondary: '#ff9de2' },
  },
  {
    id: 'conchador',
    name: 'Conchador',
    species: 'Náutilo blindado',
    element: 'mare',
    baseStats: { hp: 12500, atk: 520, def: 760, spd: 96, critRate: 15, critDmg: 50, res: 40, acc: 15 },
    skills: ['concha_giratoria', 'carapaca_espiral', 'pressao_abissal'],
    look: { shape: 'nautilus', primary: '#e8c9a0', secondary: '#8a5a3c' },
  },
  {
    id: 'voltaguia',
    name: 'Voltaguia',
    species: 'Enguia elétrica',
    element: 'corrente',
    baseStats: { hp: 9000, atk: 760, def: 470, spd: 120, critRate: 25, critDmg: 60, res: 15, acc: 30 },
    skills: ['choque', 'descarga_em_cadeia', 'corrente_galvanica'],
    look: { shape: 'eel', primary: '#4fd1a5', secondary: '#f4ff7a' },
  },
  {
    id: 'fumarola',
    name: 'Fumarola',
    species: 'Caranguejo hidrotermal',
    element: 'magma',
    baseStats: { hp: 11000, atk: 800, def: 600, spd: 100, critRate: 20, critDmg: 60, res: 25, acc: 20 },
    skills: ['pinca_escaldante', 'jato_vulcanico', 'erupcao'],
    look: { shape: 'crab', primary: '#d9482b', secondary: '#ffb347' },
  },
  {
    id: 'planarraia',
    name: 'Planarraia',
    species: 'Arraia-planadora',
    element: 'corrente',
    baseStats: { hp: 9600, atk: 720, def: 520, spd: 115, critRate: 20, critDmg: 50, res: 20, acc: 35 },
    skills: ['golpe_de_cauda', 'ferrao_toxico', 'voo_rasante'],
    look: { shape: 'ray', primary: '#3fb39a', secondary: '#d6fff2' },
  },
  {
    id: 'tintaculo',
    name: 'Tintáculo',
    species: 'Polvo das sombras',
    element: 'abismo',
    baseStats: { hp: 10200, atk: 700, def: 560, spd: 105, critRate: 15, critDmg: 50, res: 25, acc: 40 },
    skills: ['tentaculos', 'nuvem_de_tinta', 'abraco_esmagador'],
    look: { shape: 'octopus', primary: '#6a3fa0', secondary: '#e0b3ff' },
  },
  {
    id: 'luminguelo',
    name: 'Lumínguelo',
    species: 'Peixe-lanterna abissal',
    element: 'abismo',
    baseStats: { hp: 9400, atk: 860, def: 480, spd: 104, critRate: 30, critDmg: 80, res: 15, acc: 10 },
    skills: ['isca_luminosa', 'mandibula_do_abismo', 'escuridao_total'],
    look: { shape: 'fish', primary: '#2b2f4a', secondary: '#9ff6ff' },
  },
];

export const MONSTERS: Record<string, MonsterDef> = Object.fromEntries(list.map((m) => [m.id, m]));

export const PLAYER_TEAM = ['serrafim', 'medusia', 'conchador', 'voltaguia'].map((id) => MONSTERS[id]);
export const ENEMY_TEAM = ['fumarola', 'planarraia', 'tintaculo', 'luminguelo'].map((id) => MONSTERS[id]);
