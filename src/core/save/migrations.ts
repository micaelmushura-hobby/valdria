/**
 * Migrações de save (docs/06 §7). Para mudar o formato:
 *   1. suba SAVE_VERSION em src/schemas/save.ts;
 *   2. registre aqui `migrations[versaoAntiga] = (dados) => dadosNaVersaoSeguinte`;
 *   3. escreva um teste com um save antigo de verdade.
 */

export type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

/** Mapa usado por saves v1, que ainda não tinham mapa explorável. */
export const V1_DEFAULT_MAP = 'casa_avo';

/** Chave = versão de origem. */
export const migrations: Readonly<Record<number, Migration>> = {
  /**
   * v1 → v2 (Marco 2): `location` ganha `mapId` e x/y passam a ser tiles.
   * A posição antiga (0,0) não serve: a cena cai no spawn "default" do mapa.
   */
  1: (data) => {
    const loc = (data.location ?? {}) as Record<string, unknown>;
    return {
      ...data,
      location: { ...loc, mapId: V1_DEFAULT_MAP, x: -1, y: -1 },
    };
  },
  /**
   * v2 → v3 (Marco 3): `lastRest`, para onde a derrota leva. Saves antigos
   * apontam para a casa da avó (spawn "default").
   */
  2: (data) => {
    const loc = (data.location ?? {}) as Record<string, unknown>;
    return {
      ...data,
      lastRest: {
        regionId: loc.regionId ?? 'vila_mare',
        mapId: V1_DEFAULT_MAP,
        x: -1,
        y: -1,
        facing: 'down',
      },
    };
  },
};

export class SaveVersionError extends Error {
  constructor(
    readonly code: 'tooNew' | 'noMigration',
    readonly from: number,
    readonly to: number,
  ) {
    super(
      code === 'tooNew'
        ? `Save da versão ${from}, mais nova que a do jogo (${to})`
        : `Sem migração da versão ${from}`,
    );
    this.name = 'SaveVersionError';
  }
}

/** Aplica as migrações em sequência até `target`. Não altera o objeto original. */
export function migrate(
  data: Record<string, unknown> & { version: number },
  target: number,
  table: Readonly<Record<number, Migration>> = migrations,
): Record<string, unknown> & { version: number } {
  if (data.version > target) throw new SaveVersionError('tooNew', data.version, target);
  let current: Record<string, unknown> = structuredClone(data);
  let version = data.version;
  while (version < target) {
    const step = table[version];
    if (!step) throw new SaveVersionError('noMigration', version, target);
    current = step(current);
    version += 1;
    current.version = version;
  }
  return current as Record<string, unknown> & { version: number };
}
