import { z } from 'zod';

const positive = z.number().positive();
const nonNegative = z.number().min(0);
const fraction = z.number().min(0).max(1);
const range = z
  .tuple([positive, positive])
  .refine(([min, max]) => min <= max, { message: 'intervalo [min, max] invertido' });

export const progressionFileSchema = z.strictObject({
  version: z.number().int().positive(),
  xpCurve: z.strictObject({ formula: z.string(), a: positive, p: positive, b: nonNegative }),
  maxLevel: z.number().int().min(2),
  freePointsPerLevel: z.number().int().min(0),
  bondLevels: z.strictObject({
    xpBase: positive,
    xpGrowth: z.number().min(1),
    freePointsPerBond: z.number().int().min(0),
    statMultPerBond: nonNegative,
    statMultMax: nonNegative,
  }),
  enemyXp: z.strictObject({
    formula: z.string(),
    k: positive,
    p: positive,
    typeMult: z.strictObject({ common: positive, elite: positive, boss: positive }),
    lowLevelPenalty: z.strictObject({
      startDiff: z.number().int().min(0),
      perLevel: fraction,
      minMult: fraction,
    }),
  }),
  reserveXpShare: fraction,
  derived: z.strictObject({
    hp: z.strictObject({ base: nonNegative, perRES: nonNegative }),
    pe: z.strictObject({ base: nonNegative, perFOC: nonNegative, perLevel: nonNegative }),
    atk: z.strictObject({ perFOR: nonNegative }),
    def: z.strictObject({ perRES: nonNegative }),
    ecoAtk: z.strictObject({ perFOC: nonNegative }),
    ecoDef: z.strictObject({ perESP: nonNegative }),
    crit: z.strictObject({ base: nonNegative, perDES: nonNegative, max: z.number().max(100) }),
    evasion: z.strictObject({ base: nonNegative, perVEL: nonNegative, max: z.number().max(100) }),
    accuracy: z.strictObject({ base: nonNegative, perDES: nonNegative, max: z.number().max(100) }),
    commands: z
      .strictObject({
        base: z.number().int().min(1),
        levelsPerCommand: z.number().int().positive(),
        desPerCommand: z.number().int().positive(),
        max: z.number().int().positive(),
        min: z.number().int().positive(),
      })
      .refine((c) => c.min <= c.base && c.base <= c.max, {
        message: 'commands: precisa de min <= base <= max',
      }),
    impetusGainMult: z.strictObject({ base: nonNegative, perESP: nonNegative }),
  }),
  impetus: z.strictObject({
    max: positive,
    onDealDamage: nonNegative,
    onTakeDamage: nonNegative,
    onConcentrate: nonNegative,
  }),
  battle: z.strictObject({
    critMult: z.number().min(1),
    physVariance: range,
    ecoVariance: range,
    speedVariance: range,
    concentrateDamageReduction: fraction,
    fleeBase: fraction,
    fleePerVelDiff: nonNegative,
    fleeMin: fraction,
    fleeMax: fraction,
    defeatConchasLoss: fraction,
    chainBonus: nonNegative,
  }),
  arrows: z.strictObject({
    left: z.strictObject({ mult: positive }),
    right: z.strictObject({ mult: positive }),
    up: z.strictObject({ mult: positive }),
    down: z.strictObject({ mult: positive }),
  }),
  lootRarityChances: z
    .strictObject({
      comum: fraction,
      incomum: fraction,
      raro: fraction,
      epico: fraction,
      memoravel: fraction,
    })
    .refine((r) => Math.abs(Object.values(r).reduce((s, v) => s + v, 0) - 1) < 1e-6, {
      message: 'as chances de raridade devem somar 1',
    }),
  clock: z.strictObject({ realMinutesPerGameDay: positive }),
});

export type ProgressionFile = z.infer<typeof progressionFileSchema>;
