/**
 * Curva de XP e Níveis de Laço (docs/03 §3). Constantes em progression.json.
 *   xpParaProximo(LV) = floor(a * LV^p + b * LV)
 *   xpParaProximoNL(NL) = floor(xpBase * xpGrowth^NL)   (NL 0 → 1 custa xpBase)
 */
import type { ProgressionFile } from '../../schemas/progression';

type Curve = ProgressionFile['xpCurve'];
type Bond = ProgressionFile['bondLevels'];

/** XP necessário para ir do LV `level` ao LV `level + 1`. */
export function xpToNext(curve: Curve, level: number): number {
  return Math.floor(curve.a * level ** curve.p + curve.b * level);
}

/** XP total acumulado para chegar ao LV `level` partindo do LV 1. */
export function totalXpForLevel(curve: Curve, level: number): number {
  let total = 0;
  for (let lv = 1; lv < level; lv++) total += xpToNext(curve, lv);
  return total;
}

/** XP necessário para ir do NL `bondLevel` ao NL `bondLevel + 1`. */
export function bondXpToNext(bond: Bond, bondLevel: number): number {
  return Math.floor(bond.xpBase * bond.xpGrowth ** bondLevel);
}

/** Multiplicador de atributos dado pelo NL (linear, com teto). */
export function bondStatMult(bond: Bond, bondLevel: number): number {
  return 1 + Math.min(bond.statMultMax, bondLevel * bond.statMultPerBond);
}

/** Quanto falta no nível/NL atual: útil para a barra de XP da ficha. */
export function xpProgress(
  prog: Pick<ProgressionFile, 'xpCurve' | 'bondLevels' | 'maxLevel'>,
  level: number,
  bondLevel: number,
  xp: number,
): { current: number; needed: number; ratio: number; isBond: boolean } {
  const isBond = level >= prog.maxLevel;
  const needed = isBond ? bondXpToNext(prog.bondLevels, bondLevel) : xpToNext(prog.xpCurve, level);
  return { current: xp, needed, ratio: Math.min(1, xp / needed), isBond };
}
