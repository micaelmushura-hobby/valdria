/**
 * Ganho de XP e subida de LV/NL (docs/03 §3). Puro: devolve um novo personagem.
 * A cada LV: crescimento da classe (com fração), +pontos livres, PV/PE cheios.
 * Depois do LV máximo, o XP vai para os Níveis de Laço.
 */
import type { ClassDef } from '../../schemas/classes';
import { STAT_KEYS, type Stats } from '../../schemas/common';
import type { ProgressionFile } from '../../schemas/progression';
import type { CharacterData } from '../../schemas/save';
import { characterStats } from '../stats/derived';
import { bondXpToNext, xpToNext } from './xp';

export interface LevelUpReport {
  character: CharacterData;
  levelsGained: number;
  bondLevelsGained: number;
  freePointsGained: number;
  /** Atributos exibidos antes e depois (inteiros). */
  statsBefore: Stats;
  statsAfter: Stats;
}

/** Soma sem acumular erro de ponto flutuante (0,3 × 10 = 3). */
function addGrowth(base: Stats, growth: Stats): Stats {
  const out = { ...base };
  for (const k of STAT_KEYS) out[k] = Math.round((base[k] + growth[k]) * 1e6) / 1e6;
  return out;
}

export function gainXp(
  char: CharacterData,
  amount: number,
  cls: ClassDef,
  prog: ProgressionFile,
): LevelUpReport {
  if (!Number.isFinite(amount) || amount < 0) throw new RangeError(`XP inválido: ${amount}`);
  const statsBefore = characterStats(char, cls, prog).stats;

  let { level, bondLevel, xp, baseStats, freePoints } = char;
  xp += amount;
  let levelsGained = 0;
  let bondLevelsGained = 0;
  let freePointsGained = 0;

  for (;;) {
    if (level < prog.maxLevel) {
      const need = xpToNext(prog.xpCurve, level);
      if (xp < need) break;
      xp -= need;
      level += 1;
      levelsGained += 1;
      baseStats = addGrowth(baseStats, cls.growth);
      freePoints += prog.freePointsPerLevel;
      freePointsGained += prog.freePointsPerLevel;
    } else {
      const need = bondXpToNext(prog.bondLevels, bondLevel);
      if (xp < need) break;
      xp -= need;
      bondLevel += 1;
      bondLevelsGained += 1;
      freePoints += prog.bondLevels.freePointsPerBond;
      freePointsGained += prog.bondLevels.freePointsPerBond;
    }
  }

  let next: CharacterData = { ...char, level, bondLevel, xp, baseStats, freePoints };
  const after = characterStats(next, cls, prog);
  if (levelsGained + bondLevelsGained > 0) {
    // PV e PE restaurados totalmente ao subir.
    next = { ...next, hp: after.derived.hpMax, pe: after.derived.peMax };
  }
  return {
    character: next,
    levelsGained,
    bondLevelsGained,
    freePointsGained,
    statsBefore,
    statsAfter: after.stats,
  };
}
