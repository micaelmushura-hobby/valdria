/**
 * Atributos finais e derivados (docs/03 §2). Função pura: recebe personagem,
 * classe e constantes; não guarda estado.
 */
import type { ClassDef } from '../../schemas/classes';
import { STAT_KEYS, type StatKey, type Stats } from '../../schemas/common';
import type { ProgressionFile } from '../../schemas/progression';
import type { CharacterData } from '../../schemas/save';
import { bondStatMult } from '../leveling/xp';
import { commandsPerTurn } from './commands';

/** Bônus de equipamento (Marco 4). Por enquanto tudo zero. */
export interface EquipmentBonus {
  atk: number;
  def: number;
  foc: number;
  esp: number;
}
export const NO_EQUIPMENT: EquipmentBonus = { atk: 0, def: 0, foc: 0, esp: 0 };

export interface DerivedStats {
  hpMax: number;
  peMax: number;
  atk: number;
  def: number;
  ecoAtk: number;
  ecoDef: number;
  /** Percentuais (0–100). */
  crit: number;
  evasion: number;
  accuracy: number;
  commands: number;
  impetusGainMult: number;
}

export const DERIVED_KEYS = [
  'hpMax',
  'peMax',
  'atk',
  'def',
  'ecoAtk',
  'ecoDef',
  'crit',
  'evasion',
  'accuracy',
  'commands',
  'impetusGainMult',
] as const satisfies readonly (keyof DerivedStats)[];

type StatSource = Pick<CharacterData, 'baseStats' | 'allocated' | 'bondLevel'>;

/** Atributos primários exibidos na ficha: floor((base + gastos + extra) × mult. do NL). */
export function primaryStats(
  char: StatSource,
  prog: Pick<ProgressionFile, 'bondLevels'>,
  extra?: Partial<Stats>,
): Stats {
  const mult = bondStatMult(prog.bondLevels, char.bondLevel);
  const out = {} as Stats;
  for (const k of STAT_KEYS) {
    const raw = char.baseStats[k] + char.allocated[k] + (extra?.[k] ?? 0);
    // Arredonda antes do floor para 0,3 × 10 não virar 2,9999…
    out[k] = Math.floor(Math.round(raw * mult * 1e6) / 1e6);
  }
  return out;
}

export function derivedStats(
  stats: Stats,
  level: number,
  cls: Pick<ClassDef, 'hpPerLevel' | 'critBonus' | 'commandBonus'>,
  prog: Pick<ProgressionFile, 'derived'>,
  equip: EquipmentBonus = NO_EQUIPMENT,
): DerivedStats {
  const d = prog.derived;
  return {
    hpMax: Math.floor(d.hp.base + stats.RES * d.hp.perRES + level * cls.hpPerLevel),
    peMax: Math.floor(d.pe.base + stats.FOC * d.pe.perFOC + level * d.pe.perLevel),
    atk: stats.FOR * d.atk.perFOR + equip.atk,
    def: stats.RES * d.def.perRES + equip.def,
    ecoAtk: stats.FOC * d.ecoAtk.perFOC + equip.foc,
    ecoDef: stats.ESP * d.ecoDef.perESP + equip.esp,
    crit: Math.min(d.crit.max, d.crit.base + stats.DES * d.crit.perDES + cls.critBonus),
    evasion: Math.min(d.evasion.max, d.evasion.base + stats.VEL * d.evasion.perVEL),
    accuracy: Math.min(d.accuracy.max, d.accuracy.base + stats.DES * d.accuracy.perDES),
    commands: commandsPerTurn(d.commands, level, stats.DES, cls.commandBonus),
    impetusGainMult: d.impetusGainMult.base + stats.ESP * d.impetusGainMult.perESP,
  };
}

/** Atalho: primários + derivados de um personagem. */
export function characterStats(
  char: CharacterData,
  cls: ClassDef,
  prog: ProgressionFile,
  extra?: Partial<Stats>,
): { stats: Stats; derived: DerivedStats } {
  const stats = primaryStats(char, prog, extra);
  return { stats, derived: derivedStats(stats, char.level, cls, prog) };
}

export function emptyStats(): Stats {
  return { FOR: 0, RES: 0, DES: 0, VEL: 0, FOC: 0, ESP: 0 };
}

export function sumStats(s: Stats): number {
  return STAT_KEYS.reduce((acc, k) => acc + s[k], 0);
}

export type { StatKey, Stats };
