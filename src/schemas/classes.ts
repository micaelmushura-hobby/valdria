import { z } from 'zod';
import { genderedNameSchema, idSchema, statsSchema, chanceSchema } from './common';

const abilitySchema = z.strictObject({
  id: idSchema,
  name: z.string().min(1),
  description: z.string().min(1),
  params: z.record(z.string(), z.number()),
});

export const ARROW_TRAIT_TRIGGERS = [
  'up',
  'down',
  'left',
  'right',
  'any_last',
  'ends_up_up',
] as const;

export const classSchema = z
  .strictObject({
    id: idSchema,
    name: genderedNameSchema,
    tagline: z.string().min(1),
    description: z.string().min(1),
    secret: z.boolean(),
    unlockFlag: idSchema.optional(),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'cor deve ser #RRGGBB'),
    baseStats: statsSchema,
    growth: statsSchema,
    hpPerLevel: z.number().positive(),
    commandBonus: z.number().int(),
    critBonus: z.number().min(0),
    ecoSlots: z.number().int().min(1),
    passive: abilitySchema,
    classAction: abilitySchema,
    arrowTrait: z.strictObject({
      arrow: z.enum(ARROW_TRAIT_TRIGGERS),
      effect: idSchema,
      chance: chanceSchema,
    }),
    weaponTypes: z.array(idSchema).min(1),
  })
  .refine((c) => !c.secret || c.unlockFlag !== undefined, {
    message: 'classe secreta precisa de unlockFlag',
    path: ['unlockFlag'],
  });

export const classesFileSchema = z.strictObject({
  version: z.number().int().positive(),
  classes: z.array(classSchema).min(1),
});

export type ClassDef = z.infer<typeof classSchema>;
export type ClassesFile = z.infer<typeof classesFileSchema>;
