/** Um golpe (seta de Arte, seta solta ou golpe de inimigo) contra um alvo. */
import type { ArrowCode } from '../../schemas/arts';
import type { Element } from '../../schemas/common';
import type { ActionContext } from './partyActions';
import { elementMult, hitChance, physicalDamage } from './formulas';
import type { Combatant } from './types';

export interface HitSpec {
  mult: number;
  element?: Element;
  arrow?: ArrowCode;
  neverMiss?: boolean;
  critBonus?: number;
}

/** Rola acerto, crítico e dano; devolve true se acertou. */
export function strike(
  ctx: ActionContext,
  attacker: Combatant,
  target: Combatant,
  spec: HitSpec,
): boolean {
  const { battle } = ctx;
  const { eff, rng } = battle;
  const prog = battle.rules.prog;
  const hits = spec.neverMiss || rng.chance(hitChance(attacker.accuracy, eff.evasion(target)));
  if (!hits) {
    ctx.emit({
      type: 'strike',
      actor: attacker.id,
      target: target.id,
      arrow: spec.arrow,
      damage: 0,
      miss: true,
      crit: false,
    });
    return false;
  }
  const crit = rng.chance(Math.min(1, (attacker.crit + (spec.critBonus ?? 0)) / 100));
  const el = elementMult(spec.element, { ...target, weak: eff.weak(target) });
  const takenMult =
    eff.damageTakenMult(target) *
    (target.concentrating ? 1 - prog.battle.concentrateDamageReduction : 1);
  const damage = physicalDamage(
    {
      atk: eff.atk(attacker),
      mult: spec.mult,
      def: eff.def(target),
      crit,
      elementMult: el.mult,
      takenMult,
    },
    prog,
    rng,
  );
  ctx.damage(attacker, target, damage);
  ctx.emit({
    type: 'strike',
    actor: attacker.id,
    target: target.id,
    arrow: spec.arrow,
    damage,
    miss: false,
    crit,
    effective: el.effective,
  });
  if (target.hp === 0) ctx.emit({ type: 'defeated', target: target.id });
  return true;
}
