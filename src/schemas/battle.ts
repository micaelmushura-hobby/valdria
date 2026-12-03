/**
 * Dados do combate (Marco 3): inimigos (enemies.json), status (statuses.json)
 * e ajustes de ritmo/apresentação da batalha (battle.json).
 */
import { z } from 'zod';
import { chanceSchema, elementSchema, idSchema } from './common';

const positive = z.number().positive();
const nonNegative = z.number().min(0);
const turns = z.number().int().positive();
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'cor no formato #rrggbb');

export const statusSchema = z.strictObject({
  id: idSchema,
  name: z.string().min(1),
  /** Duração padrão em rodadas. */
  duration: turns,
  buff: z.boolean().optional(),
  /** Dano por rodada, fração do PV máx. */
  dotPct: chanceSchema.optional(),
  /** Não ganha Ímpeto. */
  noImpetus: z.boolean().optional(),
  /** Muda o número de comandos (setas) por turno. */
  commandDelta: z.number().int().optional(),
  /** Chance de perder a vez. */
  skipChance: chanceSchema.optional(),
  velMult: positive.optional(),
  defMult: positive.optional(),
  atkMult: positive.optional(),
  damageTakenMult: nonNegative.optional(),
  evasionAdd: z.number().optional(),
  /** Enquanto ativo, o alvo fica fraco a este elemento. */
  addWeakness: elementSchema.optional(),
  /** Quantas vezes acumula (padrão 1: reaplicar só renova a duração). */
  maxStacks: z.number().int().min(1).optional(),
});
export type StatusDef = z.infer<typeof statusSchema>;

export const statusesFileSchema = z.strictObject({
  version: z.number().int().positive(),
  statuses: z.array(statusSchema).min(1),
});
export type StatusesFile = z.infer<typeof statusesFileSchema>;

const conditionSchema = z.strictObject({
  /** Só se o PV próprio estiver abaixo desta fração. */
  hpBelow: chanceSchema.optional(),
  /** Só se o PV próprio estiver acima desta fração. */
  hpAbove: chanceSchema.optional(),
});

const actionBase = {
  id: idSchema,
  name: z.string().min(1),
  weight: positive,
  when: conditionSchema.optional(),
};

export const enemyActionSchema = z.discriminatedUnion('type', [
  z.strictObject({
    ...actionBase,
    type: z.literal('strike'),
    /** Multiplicador de cada golpe. */
    power: positive,
    hits: z.number().int().min(1).max(8),
    element: elementSchema.optional(),
    /** Status aplicado no alvo a cada golpe que acerta. */
    status: idSchema.optional(),
    statusChance: chanceSchema.optional(),
  }),
  z.strictObject({
    ...actionBase,
    type: z.literal('status'),
    status: idSchema,
    chance: chanceSchema,
    target: z.enum(['enemy', 'self']),
  }),
  z.strictObject({ ...actionBase, type: z.literal('concentrate') }),
  z.strictObject({ ...actionBase, type: z.literal('flee') }),
]);
export type EnemyAction = z.infer<typeof enemyActionSchema>;

const enemyStatsSchema = z.strictObject({
  hp: positive,
  atk: positive,
  def: nonNegative,
  ecoDef: nonNegative,
  vel: positive,
  esp: nonNegative,
  accuracy: nonNegative,
  evasion: nonNegative,
  crit: nonNegative,
});
export type EnemyStats = z.infer<typeof enemyStatsSchema>;

export const enemySchema = z.strictObject({
  id: idSchema,
  name: z.string().min(1),
  tier: z.enum(['common', 'elite', 'boss']),
  color: hexColor,
  /** Lado do placeholder (px) na batalha. */
  size: z.number().int().min(16).max(96),
  /** Desbotado: aparece cinza e "volta a cor" ao ser vencido. */
  faded: z.boolean(),
  /** Atributos no LV 1 e quanto sobem por LV. */
  stats: enemyStatsSchema,
  growth: enemyStatsSchema.partial(),
  element: elementSchema.optional(),
  weak: z.array(elementSchema),
  resist: z.array(elementSchema),
  immune: z.array(elementSchema),
  ai: z.enum(['agressivo', 'defensivo', 'suporte', 'covarde', 'chefe']),
  actions: z.array(enemyActionSchema).min(1),
  conchas: z.tuple([z.number().int().min(0), z.number().int().min(0)]),
  /** Dá para fugir desta luta? */
  fleeable: z.boolean(),
  /** Visão (tiles) e velocidade (tiles/s) no mapa. */
  sight: z.number().int().min(0),
  mapSpeed: positive,
  /** Frase ao recuperar a cor (opcional). */
  restoredLine: z.string().min(1).optional(),
});
export type EnemyDef = z.infer<typeof enemySchema>;

export const enemiesFileSchema = z.strictObject({
  version: z.number().int().positive(),
  enemies: z.array(enemySchema).min(1),
});
export type EnemiesFile = z.infer<typeof enemiesFileSchema>;

export const battleFileSchema = z.strictObject({
  version: z.number().int().positive(),
  /** Velocidades de batalha disponíveis (1×, 2×, 3×). */
  speeds: z.array(positive).min(1),
  timing: z.strictObject({
    transitionMs: nonNegative,
    arrowMs: nonNegative,
    artBannerMs: nonNegative,
    eventMs: nonNegative,
    damageNumberMs: nonNegative,
    restoreMs: nonNegative,
  }),
  /** Distância (tiles) que o inimigo persegue antes de desistir. */
  chaseLeash: z.number().int().min(1),
  /** Depois de uma luta, os inimigos do mapa não atacam por este tempo. */
  postBattleGraceMs: nonNegative,
});
export type BattleFile = z.infer<typeof battleFileSchema>;
