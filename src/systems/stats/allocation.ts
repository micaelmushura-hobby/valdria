/**
 * Distribuição de pontos livres na ficha (docs/03 §3, "Ficha"):
 * o jogador monta uma distribuição pendente e só grava ao Confirmar.
 */
import type { ClassDef } from '../../schemas/classes';
import { STAT_KEYS, type StatKey, type Stats } from '../../schemas/common';
import type { ProgressionFile } from '../../schemas/progression';
import type { CharacterData } from '../../schemas/save';
import { characterStats, emptyStats, sumStats } from './derived';

/** Pontos ainda disponíveis considerando a distribuição pendente. */
export function remainingPoints(char: Pick<CharacterData, 'freePoints'>, pending: Stats): number {
  return char.freePoints - sumStats(pending);
}

export function addPendingPoint(
  char: Pick<CharacterData, 'freePoints'>,
  pending: Stats,
  stat: StatKey,
): Stats {
  if (remainingPoints(char, pending) <= 0) return pending;
  return { ...pending, [stat]: pending[stat] + 1 };
}

export function removePendingPoint(pending: Stats, stat: StatKey): Stats {
  if (pending[stat] <= 0) return pending;
  return { ...pending, [stat]: pending[stat] - 1 };
}

/**
 * Grava a distribuição. PV/PE atuais sobem junto com o máximo
 * (quem ganha RES não fica "ferido" de repente).
 */
export function commitAllocation(
  char: CharacterData,
  pending: Stats,
  cls: ClassDef,
  prog: ProgressionFile,
): CharacterData {
  const spent = sumStats(pending);
  if (spent === 0) return char;
  if (spent > char.freePoints || STAT_KEYS.some((k) => pending[k] < 0)) {
    throw new RangeError('Distribuição inválida');
  }
  const before = characterStats(char, cls, prog).derived;
  const allocated = { ...char.allocated };
  for (const k of STAT_KEYS) allocated[k] += pending[k];
  const next: CharacterData = { ...char, allocated, freePoints: char.freePoints - spent };
  const after = characterStats(next, cls, prog).derived;
  return {
    ...next,
    hp: Math.min(after.hpMax, char.hp + Math.max(0, after.hpMax - before.hpMax)),
    pe: Math.min(after.peMax, char.pe + Math.max(0, after.peMax - before.peMax)),
  };
}

/** Devolve todos os pontos gastos (item "Pena do Recomeço", Marco 4). */
export function resetAllocation(
  char: CharacterData,
  cls: ClassDef,
  prog: ProgressionFile,
): CharacterData {
  const refunded = sumStats(char.allocated);
  const next: CharacterData = {
    ...char,
    allocated: emptyStats(),
    freePoints: char.freePoints + refunded,
  };
  const after = characterStats(next, cls, prog).derived;
  return { ...next, hp: Math.min(next.hp, after.hpMax), pe: Math.min(next.pe, after.peMax) };
}
