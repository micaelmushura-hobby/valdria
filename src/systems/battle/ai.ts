/** IA dos inimigos: sorteio por peso entre as ações cujas condições valem. */
import type { Rng } from '../../core/Rng';
import type { EnemyAction } from '../../schemas/battle';
import type { Combatant } from './types';

export function availableActions(enemy: Combatant): EnemyAction[] {
  const hp = enemy.hp / Math.max(1, enemy.hpMax);
  return (enemy.actions ?? []).filter((a) => {
    if (a.when?.hpBelow !== undefined && !(hp < a.when.hpBelow)) return false;
    if (a.when?.hpAbove !== undefined && !(hp > a.when.hpAbove)) return false;
    return true;
  });
}

export function chooseEnemyAction(enemy: Combatant, rng: Rng): EnemyAction {
  const options = availableActions(enemy);
  if (options.length === 0) throw new Error(`inimigo ${enemy.id} sem ação disponível`);
  return rng.weighted(options);
}
