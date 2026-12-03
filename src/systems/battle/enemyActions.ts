/** Execução das ações dos inimigos. */
import type { EnemyAction } from '../../schemas/battle';
import { isOut } from './combatants';
import { strike } from './hit';
import type { ActionContext } from './partyActions';
import type { Combatant } from './types';

export function executeEnemyAction(
  ctx: ActionContext,
  actor: Combatant,
  action: EnemyAction,
): void {
  const { battle } = ctx;
  const targets = battle.party.filter((c) => !isOut(c));
  if (action.type === 'concentrate') return; // já valeu no começo da rodada
  ctx.emit({ type: 'enemyMove', actor: actor.id, name: action.name });
  if (action.type === 'flee') {
    actor.fled = true;
    ctx.emit({ type: 'flee', actor: actor.id, success: true });
    return;
  }
  if (targets.length === 0) return;
  const target = battle.rng.pick(targets);
  if (action.type === 'status') {
    const who = action.target === 'self' ? actor : target;
    ctx.applyStatus(who, action.status, action.chance, { resistible: action.target !== 'self' });
    return;
  }
  for (let i = 0; i < action.hits && !isOut(target); i++) {
    const hit = strike(ctx, actor, target, { mult: action.power, element: action.element });
    if (hit && action.status) {
      ctx.applyStatus(target, action.status, action.statusChance ?? 1, { resistible: true });
    }
  }
}
