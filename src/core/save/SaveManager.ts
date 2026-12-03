/**
 * Saves (docs/06 §6–7): 3 slots manuais + 1 autosave, versão com migrações,
 * exportar/importar como arquivo .json, e o "meta" (desbloqueios entre saves).
 */
import {
  SAVE_FORMAT,
  SAVE_VERSION,
  emptyMeta,
  gameStateSchema,
  metaSchema,
  saveFileSchema,
  type GameStateData,
  type MetaData,
  type SaveFile,
} from '../../schemas/save';
import { SaveVersionError, migrate, migrations, type Migration } from './migrations';
import { idbStore, type KeyValueStore } from './stores';

export const MANUAL_SLOTS = ['slot1', 'slot2', 'slot3'] as const;
export const AUTO_SLOT = 'auto';
export type SlotId = (typeof MANUAL_SLOTS)[number] | typeof AUTO_SLOT;
export const ALL_SLOTS: readonly SlotId[] = [AUTO_SLOT, ...MANUAL_SLOTS];

const META_KEY = 'meta';

export interface SlotSummary {
  name: string;
  gender: 'm' | 'f';
  classId: string;
  level: number;
  bondLevel: number;
  playTimeSec: number;
  regionId: string;
}

export type SlotInfo =
  | { slot: SlotId; status: 'empty' }
  | { slot: SlotId; status: 'ok'; savedAt: string; summary: SlotSummary }
  | { slot: SlotId; status: 'corrupted'; error: SaveErrorCode };

export type SaveErrorCode = 'notJson' | 'notASave' | 'tooNew' | 'invalid';

export class SaveError extends Error {
  constructor(
    readonly code: SaveErrorCode,
    detail?: string,
  ) {
    super(detail ? `${code}: ${detail}` : code);
    this.name = 'SaveError';
  }
}

export function summarize(state: GameStateData): SlotSummary {
  const leaderId = state.party.active[0] ?? '';
  const leader = state.characters[leaderId];
  return {
    name: leader?.name ?? '?',
    gender: leader?.gender ?? 'm',
    classId: leader?.classId ?? '',
    level: leader?.level ?? 1,
    bondLevel: leader?.bondLevel ?? 0,
    playTimeSec: state.playTimeSec,
    regionId: state.location.regionId,
  };
}

/** Valida um envelope cru, migra e valida o estado. Lança SaveError. */
export function parseSave(
  raw: unknown,
  table: Readonly<Record<number, Migration>> = migrations,
  target = SAVE_VERSION,
): SaveFile {
  const envelope = saveFileSchema.safeParse(raw);
  if (!envelope.success) throw new SaveError('notASave');
  let migrated: unknown;
  try {
    migrated = migrate(envelope.data.state, target, table);
  } catch (err) {
    if (err instanceof SaveVersionError && err.code === 'tooNew') throw new SaveError('tooNew');
    throw new SaveError('invalid', (err as Error).message);
  }
  const state = gameStateSchema.safeParse(migrated);
  if (!state.success) throw new SaveError('invalid', state.error.issues[0]?.message);
  return { format: SAVE_FORMAT, savedAt: envelope.data.savedAt, state: state.data };
}

export class SaveManager {
  constructor(
    private readonly saves: KeyValueStore,
    private readonly metaStore: KeyValueStore,
    private readonly now: () => Date = () => new Date(),
  ) {}

  private envelope(state: GameStateData): SaveFile {
    return { format: SAVE_FORMAT, savedAt: this.now().toISOString(), state };
  }

  async save(slot: SlotId, state: GameStateData): Promise<SaveFile> {
    // Nunca grava algo que não conseguiria carregar depois.
    const checked = gameStateSchema.parse(state);
    const file = this.envelope(checked);
    await this.saves.set(slot, file);
    return file;
  }

  autosave(state: GameStateData): Promise<SaveFile> {
    return this.save(AUTO_SLOT, state);
  }

  /** null se o slot estiver vazio. Lança SaveError se estiver corrompido. */
  async load(slot: SlotId): Promise<GameStateData | null> {
    const raw = await this.saves.get(slot);
    if (raw === undefined) return null;
    return parseSave(raw).state;
  }

  async list(): Promise<SlotInfo[]> {
    return Promise.all(
      ALL_SLOTS.map(async (slot): Promise<SlotInfo> => {
        const raw = await this.saves.get(slot);
        if (raw === undefined) return { slot, status: 'empty' };
        try {
          const file = parseSave(raw);
          return { slot, status: 'ok', savedAt: file.savedAt, summary: summarize(file.state) };
        } catch (err) {
          return { slot, status: 'corrupted', error: (err as SaveError).code ?? 'invalid' };
        }
      }),
    );
  }

  async hasAnySave(): Promise<boolean> {
    return (await this.list()).some((s) => s.status === 'ok');
  }

  delete(slot: SlotId): Promise<void> {
    return this.saves.del(slot);
  }

  /** Texto do arquivo .json para "Exportar save". */
  exportJson(state: GameStateData): string {
    return JSON.stringify(this.envelope(gameStateSchema.parse(state)), null, 2);
  }

  /** Lê o arquivo de "Importar save". Lança SaveError. */
  importJson(text: string): GameStateData {
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new SaveError('notJson');
    }
    return parseSave(raw).state;
  }

  async loadMeta(): Promise<MetaData> {
    const parsed = metaSchema.safeParse(await this.metaStore.get(META_KEY));
    return parsed.success ? parsed.data : emptyMeta();
  }

  async saveMeta(meta: MetaData): Promise<void> {
    await this.metaStore.set(META_KEY, metaSchema.parse(meta));
  }

  async unlockClass(classId: string): Promise<MetaData> {
    const meta = await this.loadMeta();
    if (meta.unlockedClasses.includes(classId)) return meta;
    const next = { ...meta, unlockedClasses: [...meta.unlockedClasses, classId] };
    await this.saveMeta(next);
    return next;
  }
}

let shared: SaveManager | undefined;

/** Instância do navegador (IndexedDB). */
export function getSaveManager(): SaveManager {
  shared ??= new SaveManager(idbStore('valdria-saves'), idbStore('valdria-meta'));
  return shared;
}
