import { z } from 'zod';

export const STAT_KEYS = ['FOR', 'RES', 'DES', 'VEL', 'FOC', 'ESP'] as const;
export type StatKey = (typeof STAT_KEYS)[number];

/** Os 6 atributos primários, todos obrigatórios. */
export const statsSchema = z.strictObject({
  FOR: z.number(),
  RES: z.number(),
  DES: z.number(),
  VEL: z.number(),
  FOC: z.number(),
  ESP: z.number(),
});
export type Stats = z.infer<typeof statsSchema>;

/** Elementos (docs/04 §5). Ids sem acento. */
export const ELEMENTS = ['mare', 'brasa', 'vento', 'raiz', 'luz', 'cinza'] as const;
export const elementSchema = z.enum(ELEMENTS);
export type Element = z.infer<typeof elementSchema>;

/** Ids: minúsculas, números e _ (ex.: "saco_de_sal"). */
export const idSchema = z.string().regex(/^[a-z][a-z0-9_]*$/, 'id deve ser snake_case minúsculo');

export const genderedNameSchema = z.strictObject({ m: z.string().min(1), f: z.string().min(1) });

export const chanceSchema = z.number().min(0).max(1);
