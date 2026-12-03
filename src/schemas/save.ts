/**
 * Formato do save (docs/06 §5 e §7) e do "meta" (desbloqueios entre saves, §6).
 * O save guarda só o que já existe no jogo; campos novos entram por migração
 * (src/core/save/migrations.ts), subindo SAVE_VERSION.
 */
import { z } from 'zod';
import { idSchema, statsSchema } from './common';

export const SAVE_VERSION = 3;
export const META_VERSION = 1;
export const SAVE_FORMAT = 'valdria-save';

export const genderSchema = z.enum(['m', 'f']);
export const facingSchema = z.enum(['up', 'down', 'left', 'right']);

const int0 = z.number().int().min(0);

export const characterSchema = z.strictObject({
  id: idSchema,
  name: z.string().min(1).max(24),
  gender: genderSchema,
  classId: idSchema,
  level: z.number().int().min(1),
  /** XP acumulado dentro do LV atual (ou do NL atual, após o LV máximo). */
  xp: z.number().min(0),
  /** Nível de Laço (NL). */
  bondLevel: int0,
  /** Atributos base + crescimento acumulado (pode ter fração). */
  baseStats: statsSchema,
  /** Pontos livres já gastos. */
  allocated: statsSchema,
  freePoints: int0,
  hp: z.number().min(0),
  pe: z.number().min(0),
  equipment: z.record(z.string(), z.string()),
  ecoSlots: z.array(z.string().nullable()),
  arts: z.array(idSchema),
});
export type CharacterData = z.infer<typeof characterSchema>;

export const newGameFileSchema = z.strictObject({
  version: z.number().int().positive(),
  protagonistId: idSchema,
  defaultNames: z.strictObject({ m: z.string().min(1), f: z.string().min(1) }),
  nameMaxLength: z.number().int().min(1).max(24),
  startLevel: z.number().int().min(1),
  startLocation: z.strictObject({
    regionId: idSchema,
    mapId: idSchema,
    /** Tile (não pixel). Posição inválida cai no spawn "default" do mapa. */
    x: z.number().int(),
    y: z.number().int(),
    facing: facingSchema,
  }),
  startClock: z.strictObject({
    day: z.number().int().min(1),
    minute: z.number().int().min(0).max(1439),
  }),
  startConchas: int0,
});
export type NewGameFile = z.infer<typeof newGameFileSchema>;

export const gameStateSchema = z
  .strictObject({
    version: z.number().int().positive(),
    createdAt: z.string(),
    playTimeSec: z.number().min(0),
    seedRoot: z.number().int().min(0),
    clock: z.strictObject({
      day: z.number().int().min(1),
      minute: z.number().int().min(0).max(1439),
    }),
    location: newGameFileSchema.shape.startLocation,
    /** Último descanso (cama/fogueira): para onde a derrota leva. */
    lastRest: newGameFileSchema.shape.startLocation,
    party: z.strictObject({
      active: z.array(idSchema).min(1).max(3),
      reserve: z.array(idSchema),
    }),
    characters: z.record(z.string(), characterSchema),
    inventory: z.strictObject({ conchas: int0, fragmentos: int0 }),
    flags: z.record(z.string(), z.union([z.boolean(), z.number(), z.string()])),
    regionsRestored: z.array(idSchema),
    stats: z.strictObject({ battlesWon: int0, artsDiscovered: z.array(idSchema) }),
  })
  .refine((s) => [...s.party.active, ...s.party.reserve].every((id) => id in s.characters), {
    message: 'party referencia personagem inexistente',
    path: ['party'],
  });
export type GameStateData = z.infer<typeof gameStateSchema>;

/** Envelope gravado no IndexedDB e no arquivo exportado. */
export const saveFileSchema = z.strictObject({
  format: z.literal(SAVE_FORMAT),
  savedAt: z.string(),
  /** Validado só depois das migrações. */
  state: z.looseObject({ version: z.number().int().positive() }),
});
export type SaveFile = { format: typeof SAVE_FORMAT; savedAt: string; state: GameStateData };

export const metaSchema = z.strictObject({
  version: z.number().int().positive(),
  unlockedClasses: z.array(idSchema),
  achievements: z.array(idSchema),
  towerBest: int0,
});
export type MetaData = z.infer<typeof metaSchema>;

export function emptyMeta(): MetaData {
  return { version: META_VERSION, unlockedClasses: [], achievements: [], towerBest: 0 };
}
