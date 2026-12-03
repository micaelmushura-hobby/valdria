/**
 * Diálogos com escolhas, flags e condições (docs/06: dialogues/*.json).
 * Um diálogo é um grafo de nós; o primeiro a rodar é `start`.
 */
import { z } from 'zod';
import { genderedNameSchema, idSchema } from './common';

export const flagValueSchema = z.union([z.boolean(), z.number(), z.string()]);
export type FlagValue = z.infer<typeof flagValueSchema>;

/** Texto simples ou com variação pelo gênero do protagonista ({m, f}). */
export const dialogueTextSchema = z.union([z.string().min(1), genderedNameSchema]);
export type DialogueText = z.infer<typeof dialogueTextSchema>;

export type Condition =
  | { flag: string; eq?: FlagValue; ne?: FlagValue; gte?: number; lt?: number }
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition }
  | { time: 'day' | 'night' };

export const conditionSchema: z.ZodType<Condition> = z.lazy(() =>
  z.union([
    z
      .strictObject({
        flag: z.string().min(1),
        eq: flagValueSchema.optional(),
        ne: flagValueSchema.optional(),
        gte: z.number().optional(),
        lt: z.number().optional(),
      })
      .refine((c) => [c.eq, c.ne, c.gte, c.lt].filter((v) => v !== undefined).length <= 1, {
        message: 'use só um entre eq, ne, gte e lt',
      }),
    z.strictObject({ all: z.array(conditionSchema).min(1) }),
    z.strictObject({ any: z.array(conditionSchema).min(1) }),
    z.strictObject({ not: conditionSchema }),
    z.strictObject({ time: z.enum(['day', 'night']) }),
  ]),
);

const flagChangesSchema = z.record(z.string().min(1), flagValueSchema);

/** Quem fala: id de NPC, "player" ou "narrator" (sem nome). */
const speakerSchema = z.string().min(1);

const lineNodeSchema = z.strictObject({
  type: z.literal('line'),
  speaker: speakerSchema,
  text: dialogueTextSchema,
  set: flagChangesSchema.optional(),
  next: idSchema.optional(),
});
const choiceNodeSchema = z.strictObject({
  type: z.literal('choice'),
  speaker: speakerSchema,
  text: dialogueTextSchema,
  options: z
    .array(
      z.strictObject({
        text: dialogueTextSchema,
        set: flagChangesSchema.optional(),
        next: idSchema.optional(),
      }),
    )
    .min(2),
});
const branchNodeSchema = z.strictObject({
  type: z.literal('branch'),
  cases: z.array(z.strictObject({ if: conditionSchema, next: idSchema })).min(1),
  else: idSchema.optional(),
});

export const dialogueNodeSchema = z.discriminatedUnion('type', [
  lineNodeSchema,
  choiceNodeSchema,
  branchNodeSchema,
]);
export type DialogueNode = z.infer<typeof dialogueNodeSchema>;

export const dialogueSchema = z.strictObject({
  start: idSchema,
  nodes: z.record(idSchema, dialogueNodeSchema),
});
export type DialogueDef = z.infer<typeof dialogueSchema>;

export const dialoguesFileSchema = z.strictObject({
  version: z.number().int().positive(),
  dialogues: z.record(idSchema, dialogueSchema),
});
export type DialoguesFile = z.infer<typeof dialoguesFileSchema>;

/** Nós que apontam para ids inexistentes (para o crossCheck e testes). */
export function brokenLinks(def: DialogueDef): string[] {
  const exists = (id: string | undefined) => id === undefined || id in def.nodes;
  const broken: string[] = [];
  if (!(def.start in def.nodes)) broken.push(`start → ${def.start}`);
  for (const [id, node] of Object.entries(def.nodes)) {
    const targets =
      node.type === 'line'
        ? [node.next]
        : node.type === 'choice'
          ? node.options.map((o) => o.next)
          : [...node.cases.map((c) => c.next), node.else];
    for (const t of targets) if (!exists(t)) broken.push(`${id} → ${t}`);
  }
  return broken;
}
