import { MIN_RESIST, POISON_DAMAGE, REGEN_HEAL, EFFECT_INFO, addEffect, effectiveStat, hasEffect } from './effects';
import { MATCHUP_RULES, getMatchup, type Matchup } from './elements';
import { Rng } from './rng';
import type { ActionTarget, EffectType, MonsterDef, Side, SkillAction, SkillDef, Unit } from './types';

/** Eventos emitidos pelo motor. A renderização só precisa deles para animar. */
export type BattleEvent =
  | { type: 'turnStart'; unit: string }
  | { type: 'turnSkipped'; unit: string; reason: 'stun' }
  | { type: 'skillUsed'; unit: string; skill: string; target?: string }
  | {
      type: 'damage';
      source: string | null;
      target: string;
      amount: number;
      crit: boolean;
      glancing: boolean;
      matchup: Matchup | null;
      cause: 'skill' | 'poison';
    }
  | { type: 'heal'; target: string; amount: number }
  | { type: 'effectApplied'; target: string; effect: EffectType; turns: number }
  | { type: 'effectResisted'; target: string; effect: EffectType }
  | { type: 'effectExpired'; target: string; effect: EffectType }
  | { type: 'cleansed'; target: string; removed: EffectType[] }
  | { type: 'attackBarChanged'; target: string; amount: number }
  | { type: 'death'; target: string }
  | { type: 'battleEnd'; winner: Side };

export interface BattleOptions {
  seed?: number;
  skills: Record<string, SkillDef>;
  /** Multiplicador de VIDA e ATAQUE dos inimigos (dificuldade). Padrão 1. */
  enemyPower?: number;
}

/** Tamanho da barra de ataque. */
export const ATTACK_BAR_MAX = 100;

export function createUnit(def: MonsterDef, side: Side, slot: number, power = 1): Unit {
  const stats = { ...def.baseStats };
  stats.hp = Math.round(stats.hp * power);
  stats.atk = Math.round(stats.atk * power);
  return {
    uid: `${side}-${slot}-${def.id}`,
    def,
    side,
    slot,
    maxHp: stats.hp,
    hp: stats.hp,
    stats,
    attackBar: 0,
    cooldowns: {},
    effects: [],
    alive: true,
  };
}

/**
 * Motor de combate por turnos com barra de ataque (ATB).
 *
 * Fluxo de uso:
 *   1. `nextTurn()` avança o tempo até alguém encher a barra.
 *   2. Se `activeUnit` existir, chame `act(skillId, targetUid)`.
 *   3. Repita até `winner` deixar de ser null.
 */
export class Battle {
  readonly units: Unit[];
  readonly skills: Record<string, SkillDef>;
  readonly rng: Rng;
  /** Contador global de turnos (cada ação de um monstro = 1 turno). */
  turn = 0;
  activeUnit: Unit | null = null;
  winner: Side | null = null;

  constructor(playerTeam: MonsterDef[], enemyTeam: MonsterDef[], options: BattleOptions) {
    this.skills = options.skills;
    this.rng = new Rng(options.seed);
    this.units = [
      ...playerTeam.map((d, i) => createUnit(d, 'player', i)),
      ...enemyTeam.map((d, i) => createUnit(d, 'enemy', i, options.enemyPower ?? 1)),
    ];
  }

  // ---------------------------------------------------------------- consultas

  getUnit(uid: string): Unit {
    const u = this.units.find((x) => x.uid === uid);
    if (!u) throw new Error(`Unidade desconhecida: ${uid}`);
    return u;
  }

  living(side?: Side): Unit[] {
    return this.units.filter((u) => u.alive && (side === undefined || u.side === side));
  }

  alliesOf(unit: Unit): Unit[] {
    return this.living(unit.side);
  }

  enemiesOf(unit: Unit): Unit[] {
    return this.living(unit.side === 'player' ? 'enemy' : 'player');
  }

  getSkill(id: string): SkillDef {
    const s = this.skills[id];
    if (!s) throw new Error(`Habilidade desconhecida: ${id}`);
    return s;
  }

  cooldownOf(unit: Unit, skillId: string): number {
    return unit.cooldowns[skillId] ?? 0;
  }

  canUse(unit: Unit, skillId: string): boolean {
    return unit.def.skills.includes(skillId) && this.cooldownOf(unit, skillId) <= 0;
  }

  validTargets(unit: Unit, skill: SkillDef): Unit[] {
    switch (skill.targeting) {
      case 'enemy':
        return this.enemiesOf(unit);
      case 'ally':
        return this.alliesOf(unit);
      case 'none':
        return [];
    }
  }

  /**
   * Prevê a ordem dos próximos turnos, considerando a velocidade atual.
   * Não altera o estado da batalha.
   */
  predictTurnOrder(count: number): Unit[] {
    const alive = this.living();
    if (alive.length === 0) return [];
    const bars = new Map(alive.map((u) => [u.uid, this.activeUnit === u ? 0 : u.attackBar]));
    const order: Unit[] = [];
    if (this.activeUnit) order.push(this.activeUnit);
    while (order.length < count) {
      const next = this.advanceBars(alive, bars);
      order.push(next);
      bars.set(next.uid, 0);
    }
    return order;
  }

  // ------------------------------------------------------------------- fluxo

  /**
   * Avança a barra de ataque até o próximo monstro agir e processa o início do
   * turno dele (veneno, regeneração, atordoamento).
   * Se o monstro perder o turno, `activeUnit` fica null: chame de novo.
   */
  nextTurn(): BattleEvent[] {
    if (this.winner) return [];
    if (this.activeUnit) throw new Error('Ainda há um turno em andamento.');
    const events: BattleEvent[] = [];
    const alive = this.living();
    const bars = new Map(alive.map((u) => [u.uid, u.attackBar]));
    const unit = this.advanceBars(alive, bars);
    for (const u of alive) u.attackBar = bars.get(u.uid)!;

    this.turn++;
    unit.attackBar = 0;
    events.push({ type: 'turnStart', unit: unit.uid });

    // Efeitos de início de turno.
    for (const eff of [...unit.effects]) {
      if (!unit.alive) break;
      if (eff.type === 'poison') {
        const amount = Math.round(unit.maxHp * POISON_DAMAGE);
        this.applyDamage(null, unit, amount, false, false, null, 'poison', events);
      } else if (eff.type === 'regen') {
        this.applyHeal(unit, Math.round(unit.maxHp * REGEN_HEAL), events);
      }
    }

    if (!unit.alive) {
      this.checkWinner(events);
      return events;
    }

    if (hasEffect(unit, 'stun')) {
      events.push({ type: 'turnSkipped', unit: unit.uid, reason: 'stun' });
      this.endTurn(unit, events);
      return events;
    }

    this.activeUnit = unit;
    return events;
  }

  /** Executa a habilidade do monstro ativo e encerra o turno dele. */
  act(skillId: string, targetUid?: string): BattleEvent[] {
    const actor = this.activeUnit;
    if (!actor) throw new Error('Nenhum monstro está agindo agora.');
    if (!this.canUse(actor, skillId)) throw new Error(`Habilidade indisponível: ${skillId}`);
    const skill = this.getSkill(skillId);

    let selected: Unit | undefined;
    if (skill.targeting !== 'none') {
      const valid = this.validTargets(actor, skill);
      selected = valid.find((u) => u.uid === targetUid) ?? valid[0];
      if (!selected) throw new Error('Nenhum alvo válido.');
    }

    const events: BattleEvent[] = [{ type: 'skillUsed', unit: actor.uid, skill: skillId, target: selected?.uid }];
    if (skill.cooldown > 0) actor.cooldowns[skillId] = skill.cooldown;

    let lastHit: Unit[] = [];
    for (const action of skill.actions) {
      if (this.winner) break;
      lastHit = this.runAction(actor, action, selected, lastHit, events);
    }

    this.activeUnit = null;
    this.checkWinner(events);
    if (actor.alive) this.endTurn(actor, events);
    return events;
  }

  // ---------------------------------------------------------------- internos

  /** Avança o tempo de forma contínua até a primeira barra encher. */
  private advanceBars(alive: Unit[], bars: Map<string, number>): Unit {
    let best: Unit | null = null;
    let bestTime = Infinity;
    for (const u of alive) {
      const spd = Math.max(1, effectiveStat(u, 'spd'));
      const time = Math.max(0, ATTACK_BAR_MAX - bars.get(u.uid)!) / spd;
      if (time < bestTime || (time === bestTime && best && this.tieBreak(u, best))) {
        best = u;
        bestTime = time;
      }
    }
    for (const u of alive) {
      const spd = Math.max(1, effectiveStat(u, 'spd'));
      bars.set(u.uid, Math.min(ATTACK_BAR_MAX, bars.get(u.uid)! + spd * bestTime));
    }
    bars.set(best!.uid, ATTACK_BAR_MAX);
    return best!;
  }

  /** Empate: maior velocidade, depois o jogador, depois a posição. */
  private tieBreak(a: Unit, b: Unit): boolean {
    const sa = effectiveStat(a, 'spd');
    const sb = effectiveStat(b, 'spd');
    if (sa !== sb) return sa > sb;
    if (a.side !== b.side) return a.side === 'player';
    return a.slot < b.slot;
  }

  private resolveTargets(actor: Unit, target: ActionTarget | 'hit', selected: Unit | undefined, lastHit: Unit[]): Unit[] {
    switch (target) {
      case 'hit':
        return lastHit.filter((u) => u.alive);
      case 'selected':
        return selected && selected.alive ? [selected] : [];
      case 'self':
        return actor.alive ? [actor] : [];
      case 'allEnemies':
        return this.enemiesOf(actor);
      case 'allAllies':
        return this.alliesOf(actor);
      case 'lowestHpAlly': {
        const allies = this.alliesOf(actor);
        allies.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
        return allies.slice(0, 1);
      }
    }
  }

  private runAction(
    actor: Unit,
    action: SkillAction,
    selected: Unit | undefined,
    lastHit: Unit[],
    events: BattleEvent[],
  ): Unit[] {
    const targets = this.resolveTargets(actor, action.target, selected, lastHit);
    switch (action.kind) {
      case 'damage': {
        const hits = action.hits ?? 1;
        const hitUnits: Unit[] = [];
        for (const t of targets) {
          for (let i = 0; i < hits && t.alive; i++) this.dealSkillDamage(actor, t, action.multiplier, action.scaling ?? 'atk', events);
          hitUnits.push(t);
        }
        return hitUnits;
      }
      case 'heal':
        for (const t of targets) this.applyHeal(t, Math.round(t.maxHp * action.percentMaxHp), events);
        return lastHit;
      case 'effect':
        for (const t of targets) this.tryApplyEffect(actor, t, action.effect, action.turns, action.chance, events);
        return lastHit;
      case 'attackBar':
        for (const t of targets) {
          const before = t.attackBar;
          t.attackBar = Math.max(0, Math.min(ATTACK_BAR_MAX, t.attackBar + action.amount));
          if (t.attackBar !== before) events.push({ type: 'attackBarChanged', target: t.uid, amount: t.attackBar - before });
        }
        return lastHit;
      case 'cleanse':
        for (const t of targets) {
          const removed = t.effects.filter((e) => !EFFECT_INFO[e.type].buff).map((e) => e.type);
          if (removed.length) {
            t.effects = t.effects.filter((e) => EFFECT_INFO[e.type].buff);
            events.push({ type: 'cleansed', target: t.uid, removed });
          }
        }
        return lastHit;
    }
  }

  private dealSkillDamage(
    actor: Unit,
    target: Unit,
    multiplier: number,
    scaling: 'atk' | 'def' | 'hp',
    events: BattleEvent[],
  ): void {
    const matchup = getMatchup(actor.def.element, target.def.element);
    const rules = MATCHUP_RULES[matchup];
    const base = (scaling === 'hp' ? actor.maxHp : effectiveStat(actor, scaling)) * multiplier;
    const def = effectiveStat(target, 'def');
    let dmg = base * (1000 / (1000 + 3 * def)) * rules.damage;

    const glancing = this.rng.chance(rules.glancingChance);
    const crit = !glancing && this.rng.chance(effectiveStat(actor, 'critRate') + rules.bonusCrit);
    if (glancing) dmg *= 0.7;
    if (crit) dmg *= 1 + effectiveStat(actor, 'critDmg') / 100;
    dmg *= 0.95 + this.rng.next() * 0.1;

    this.applyDamage(actor, target, Math.max(1, Math.round(dmg)), crit, glancing, matchup, 'skill', events);
  }

  private applyDamage(
    source: Unit | null,
    target: Unit,
    amount: number,
    crit: boolean,
    glancing: boolean,
    matchup: Matchup | null,
    cause: 'skill' | 'poison',
    events: BattleEvent[],
  ): void {
    const dealt = Math.min(target.hp, amount);
    target.hp -= dealt;
    events.push({ type: 'damage', source: source?.uid ?? null, target: target.uid, amount: dealt, crit, glancing, matchup, cause });
    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      target.effects = [];
      target.attackBar = 0;
      events.push({ type: 'death', target: target.uid });
    }
  }

  private applyHeal(target: Unit, amount: number, events: BattleEvent[]): void {
    if (!target.alive) return;
    const healed = Math.min(target.maxHp - target.hp, amount);
    target.hp += healed;
    events.push({ type: 'heal', target: target.uid, amount: healed });
  }

  private tryApplyEffect(
    source: Unit,
    target: Unit,
    effect: EffectType,
    turns: number,
    chance: number,
    events: BattleEvent[],
  ): void {
    if (!target.alive || !this.rng.chance(chance)) return;
    const harmful = !EFFECT_INFO[effect].buff;
    if (harmful && target.side !== source.side) {
      const resist = Math.max(MIN_RESIST, effectiveStat(target, 'res') - effectiveStat(source, 'acc'));
      if (this.rng.chance(resist)) {
        events.push({ type: 'effectResisted', target: target.uid, effect });
        return;
      }
    }
    addEffect(target, effect, turns, source.uid, this.turn);
    events.push({ type: 'effectApplied', target: target.uid, effect, turns });
  }

  /** Fim de turno: desconta recargas e duração dos efeitos. */
  private endTurn(unit: Unit, events: BattleEvent[]): void {
    for (const id of Object.keys(unit.cooldowns)) {
      unit.cooldowns[id] = Math.max(0, unit.cooldowns[id] - 1);
    }
    const remaining = [];
    for (const eff of unit.effects) {
      if (eff.appliedTurn !== this.turn) eff.turns--;
      if (eff.turns > 0) remaining.push(eff);
      else events.push({ type: 'effectExpired', target: unit.uid, effect: eff.type });
    }
    unit.effects = remaining;
  }

  private checkWinner(events: BattleEvent[]): void {
    if (this.winner) return;
    if (this.living('enemy').length === 0) this.winner = 'player';
    else if (this.living('player').length === 0) this.winner = 'enemy';
    if (this.winner) {
      this.activeUnit = null;
      events.push({ type: 'battleEnd', winner: this.winner });
    }
  }
}
