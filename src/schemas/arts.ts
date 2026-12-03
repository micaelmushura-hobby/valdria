import { z } from 'zod';
import { chanceSchema, elementSchema, idSchema } from './common';

/** Setas no JSON: L=←, R=→, U=↑, D=↓. */
export const ARROW_CODES = ['L', 'R', 'U', 'D'] as const;
export const arrowSchema = z.enum(ARROW_CODES);
export type ArrowCode = z.infer<typeof arrowSchema>;

const turns = z.number().int().positive();

/** Efeitos conhecidos das Artes. Um tipo novo precisa ser declarado aqui. */
export const artEffectSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('guard_break'), chance: chanceSchema }),
  z.strictObject({ type: z.literal('stun'), chance: chanceSchema, duration: turns }),
  z.strictObject({ type: z.literal('status'), status: idSchema, chance: chanceSchema }),
  z.strictObject({ type: z.literal('delay_turn'), chance: chanceSchema }),
  z.strictObject({ type: z.literal('crit_bonus'), value: z.number() }),
  z.strictObject({ type: z.literal('never_miss') }),
  z.strictObject({ type: z.literal('hits_all') }),
  z.strictObject({ type: z.literal('self_buff'), status: idSchema, duration: turns }),
  z.strictObject({ type: z.literal('party_buff'), status: idSchema, duration: turns }),
  z.strictObject({ type: z.literal('heal_self_pct'), value: chanceSchema }),
  z.strictObject({ type: z.literal('heal_party_pct'), value: chanceSchema }),
  z.strictObject({ type: z.literal('light_charge'), value: z.number().int().positive() }),
  z.strictObject({ type: z.literal('reveal_weakness') }),
  z.strictObject({ type: z.literal('cosmetic'), line: idSchema }),
]);
export type ArtEffect = z.infer<typeof artEffectSchema>;

export const artSchema = z
  .strictObject({
    id: idSchema,
    classId: idSchema,
    name: z.string().min(1),
    sequence: z.array(arrowSchema).min(1).max(12),
    learnLevel: z.number().int().min(1),
    mult: z.number().min(0),
    element: elementSchema.optional(),
    effects: z.array(artEffectSchema),
    flavor: z.string().min(1).optional(),
    supreme: z.boolean().optional(),
    requiresImpetus: z.number().int().positive().optional(),
    unlock: z.strictObject({ level: z.number().int().min(1), companionQuest: idSchema }).optional(),
    easterEgg: z.boolean().optional(),
    hidden: z.boolean().optional(),
  })
  .refine((a) => !a.supreme || (a.requiresImpetus !== undefined && a.unlock !== undefined), {
    message: 'Arte Suprema precisa de requiresImpetus e unlock',
    path: ['supreme'],
  });

export const artsFileSchema = z.strictObject({
  version: z.number().int().positive(),
  notes: z.string().optional(),
  arts: z.array(artSchema).min(1),
});

export type ArtDef = z.infer<typeof artSchema>;
export type ArtsFile = z.infer<typeof artsFileSchema>;
