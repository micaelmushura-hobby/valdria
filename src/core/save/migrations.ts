/**
 * Migrações de save (docs/06 §7). Para mudar o formato:
 *   1. suba SAVE_VERSION em src/schemas/save.ts;
 *   2. registre aqui `migrations[versaoAntiga] = (dados) => dadosNaVersaoSeguinte`;
 *   3. escreva um teste com um save antigo de verdade.
 */

export type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

/** Chave = versão de origem. Vazio enquanto só existe a versão 1. */
export const migrations: Readonly<Record<number, Migration>> = {};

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
