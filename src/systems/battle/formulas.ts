/** Fórmulas do combate (docs/04 §5 e §1). Puras; o sorteio vem de fora. */
import type { Rng } from '../../core/Rng';
import type { ArrowCode } from '../../schemas/arts';
import type { Element } from '../../schemas/common';
import type { ProgressionFile } from '../../schemas/progression';

export const ARROW_KEY: Readonly<Record<ArrowCode, 'left' | 'right' | 'up' | 'down'>> = {
  L: 'left',
  R: 'right',
  U: 'up',
  D: 'down',
};

export function arrowMult(prog: ProgressionFile, arrow: ArrowCode): number {
  return prog.arrows[ARROW_KEY[arrow]].mult;
}

export type Effectiveness = 'weak' | 'resist' | 'immune' | undefined;

export function elementMult(
  element: Element | undefined,
  target: { weak: readonly Element[]; resist: readonly Element[]; immune: readonly Element[] },
): { mult: number; effective: Effectiveness } {
  if (!element) return { mult: 1, effective: undefined };
  if (target.immune.includes(element)) return { mult: 0, effective: 'immune' };
  if (target.weak.includes(element)) return { mult: 1.5, effective: 'weak' };
  if (target.resist.includes(element)) return { mult: 0.5, effective: 'resist' };
  return { mult: 1, effective: undefined };
}

/** Mitigação por defesa: 100 / (100 + DEF). */
export function mitigate(base: number, def: number): number {
  return base * (100 / (100 + Math.max(0, def)));
}

export interface PhysicalInput {
  atk: number;
  /** Multiplicadores somados do golpe (seta × Arte × bônus). */
  mult: number;
  def: number;
  crit: boolean;
  elementMult: number;
  /** Concentrar, Abrigo etc. */
  takenMult: number;
}

export function physicalDamage(i: PhysicalInput, prog: ProgressionFile, rng: Rng): number {
  if (i.elementMult === 0) return 0;
  const [vmin, vmax] = prog.battle.physVariance;
  const raw =
    mitigate(i.atk * i.mult, i.def) *
    rng.range(vmin, vmax) *
    (i.crit ? prog.battle.critMult : 1) *
    i.elementMult *
    i.takenMult;
  return Math.max(1, Math.round(raw));
}

/** Chance de acertar (0–1): precisão − esquiva do alvo, em pontos percentuais. */
export function hitChance(accuracy: number, evasion: number): number {
  return Math.min(1, Math.max(0.05, (accuracy - evasion) / 100));
}

/** Chance de um status pegar: base × 100 / (100 + ESP). */
export function statusChance(base: number, esp: number): number {
  return base * (100 / (100 + Math.max(0, esp)));
}

export function fleeChance(prog: ProgressionFile, partyVel: number, enemyVel: number): number {
  const b = prog.battle;
  const c = b.fleeBase + (partyVel - enemyVel) * b.fleePerVelDiff;
  return Math.min(b.fleeMax, Math.max(b.fleeMin, c));
}

/** Ímpeto ganho por causar (`dealt`) ou receber dano. */
export function impetusGain(
  prog: ProgressionFile,
  kind: 'deal' | 'take',
  damage: number,
  hpMax: number,
  gainMult: number,
): number {
  const k = kind === 'deal' ? prog.impetus.onDealDamage : prog.impetus.onTakeDamage;
  return (damage / Math.max(1, hpMax)) * k * gainMult;
}

/** XP de um inimigo para um personagem de LV `charLevel` (docs/03 §3). */
export function enemyXp(
  prog: ProgressionFile,
  enemyLevel: number,
  tier: 'common' | 'elite' | 'boss',
  charLevel: number,
): number {
  const e = prog.enemyXp;
  const base = Math.floor(e.k * enemyLevel ** e.p * e.typeMult[tier]);
  const diff = charLevel - enemyLevel;
  const pen = e.lowLevelPenalty;
  const mult =
    diff > pen.startDiff ? Math.max(pen.minMult, 1 - pen.perLevel * (diff - pen.startDiff)) : 1;
  return Math.floor(base * mult);
}
