import type { Battle } from './battle';
import { getMatchup } from './elements';
import type { SkillDef, Unit } from './types';

export interface AiDecision {
  skillId: string;
  targetUid?: string;
}

/**
 * IA simples e previsível:
 * - cura se algum aliado estiver abaixo de 50% de vida;
 * - senão usa a habilidade disponível com maior recarga (normalmente a mais forte);
 * - prefere alvos com vantagem elemental e pouca vida.
 */
export function chooseAction(battle: Battle, unit: Unit): AiDecision {
  const available = unit.def.skills.filter((id) => battle.canUse(unit, id)).map((id) => battle.getSkill(id));

  const hurtAlly = battle.alliesOf(unit).some((a) => a.hp / a.maxHp < 0.5);
  const healing = available.filter(isHealing);
  const offensive = available.filter((s) => !isHealing(s));

  let skill: SkillDef;
  if (hurtAlly && healing.length) {
    skill = healing.sort((a, b) => b.cooldown - a.cooldown)[0];
  } else {
    const pool = offensive.length ? offensive : available;
    skill = [...pool].sort((a, b) => b.cooldown - a.cooldown)[0];
  }

  const targets = battle.validTargets(unit, skill);
  if (targets.length === 0) return { skillId: skill.id };

  if (skill.targeting === 'ally') {
    const t = [...targets].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    return { skillId: skill.id, targetUid: t.uid };
  }

  const scored = targets.map((t) => {
    const matchup = getMatchup(unit.def.element, t.def.element);
    let score = 1 - t.hp / t.maxHp;
    if (matchup === 'advantage') score += 0.6;
    if (matchup === 'disadvantage') score -= 0.4;
    score += battle.rng.next() * 0.2;
    return { t, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return { skillId: skill.id, targetUid: scored[0].t.uid };
}

function isHealing(skill: SkillDef): boolean {
  return skill.actions.some((a) => a.kind === 'heal' || (a.kind === 'effect' && a.effect === 'regen'));
}
