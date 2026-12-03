import { z } from 'zod';
import type { I18nDict } from '../core/i18n';
import { genderedNameSchema } from './common';

/** Dicionário aninhado: folhas são texto ou { m, f } (variantes de gênero). */
export const i18nDictSchema: z.ZodType<I18nDict> = z.lazy(() =>
  z.record(z.string(), z.union([z.string(), genderedNameSchema, i18nDictSchema])),
);
