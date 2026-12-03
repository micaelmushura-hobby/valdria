/**
 * Dados do mundo explorável (Marco 2): ajustes de movimento e relógio
 * (world.json), regiões (regions.json) e NPCs (npcs.json).
 */
import { z } from 'zod';
import { idSchema } from './common';

const positive = z.number().positive();
const nonNegative = z.number().min(0);
const fraction = z.number().min(0).max(1);
const minuteOfDay = z.number().int().min(0).max(1439);
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'cor no formato #rrggbb');

export const tintKeySchema = z.strictObject({
  minute: minuteOfDay,
  color: hexColor,
  alpha: fraction,
});
export type TintKey = z.infer<typeof tintKeySchema>;

export const worldFileSchema = z.strictObject({
  version: z.number().int().positive(),
  movement: z.strictObject({
    walkTilesPerSec: positive,
    runTilesPerSec: positive,
    npcTilesPerSec: positive,
    /** Toque: segurar o d-pad por mais que isso faz correr. */
    touchRunHoldMs: nonNegative,
    /** Toque curto numa direção só vira o personagem. */
    turnOnlyMs: nonNegative,
  }),
  dialogue: z.strictObject({ charsPerSecond: positive }),
  dayNight: z.strictObject({
    /** Janela de "noite" para NPCs e condições de diálogo (pode cruzar a meia-noite). */
    nightStart: minuteOfDay,
    nightEnd: minuteOfDay,
    /** Quadros-chave da cor da luz ao longo do dia, em ordem de minuto. */
    tint: z
      .array(tintKeySchema)
      .min(1)
      .refine((k) => k.every((v, i) => i === 0 || v.minute > (k[i - 1]?.minute ?? -1)), {
        message: 'quadros-chave precisam estar em ordem crescente de minuto',
      }),
    /** Em interiores o escurecimento é multiplicado por isso. */
    indoorStrength: fraction,
  }),
  rest: z.strictObject({ wakeMinute: minuteOfDay, eveningMinute: minuteOfDay }),
  npcWander: z.strictObject({
    pauseMinMs: nonNegative,
    pauseMaxMs: nonNegative,
    radius: z.number().int().min(0),
  }),
  transitions: z.strictObject({ fadeMs: nonNegative }),
  desbotar: z.strictObject({
    /** Saturação que sobra numa região desbotada (0 = cinza total). */
    fadedSaturation: fraction,
    tweenMs: nonNegative,
  }),
});
export type WorldFile = z.infer<typeof worldFileSchema>;

export const regionSchema = z.strictObject({
  id: idSchema,
  /** Mapas desta região (arquivos em public/assets/maps). */
  maps: z.array(idSchema).min(1),
  /** Se a região começa desbotada. */
  fadedAtStart: z.boolean(),
});
export const regionsFileSchema = z.strictObject({
  version: z.number().int().positive(),
  regions: z.array(regionSchema).min(1),
});
export type RegionDef = z.infer<typeof regionSchema>;
export type RegionsFile = z.infer<typeof regionsFileSchema>;

export const npcScheduleSchema = z.enum(['always', 'day', 'night']);
export type NpcSchedule = z.infer<typeof npcScheduleSchema>;

export const npcSchema = z.strictObject({
  id: idSchema,
  name: z.string().min(1),
  color: hexColor,
  /** Diálogo (id em src/data/dialogues/*.json). */
  dialogue: idSchema,
  schedule: npcScheduleSchema,
  behavior: z.enum(['idle', 'wander']),
  /** Vira para o jogador ao conversar. */
  turnToPlayer: z.boolean(),
  /** Só aparece com esta flag ligada (ex.: depois de um evento). */
  requiresFlag: z.string().min(1).optional(),
});
export const npcsFileSchema = z.strictObject({
  version: z.number().int().positive(),
  npcs: z.array(npcSchema).min(1),
});
export type NpcDef = z.infer<typeof npcSchema>;
export type NpcsFile = z.infer<typeof npcsFileSchema>;
