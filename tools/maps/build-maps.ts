/**
 * npm run maps — gera os mapas (JSON do Tiled) e o tileset placeholder (PNG)
 * em public/assets. Os arquivos gerados são versionados; o teste
 * tests/maps/maps.test.ts falha se ficarem desatualizados.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as casaAvo from './casa_avo';
import { encodePng } from './png';
import { paintTileset } from './tiles';
import * as vilaMare from './vila_mare';

export const MAP_MODULES = [vilaMare, casaAvo] as const;

export function buildAll(): { maps: Record<string, string>; tileset: Buffer } {
  const maps: Record<string, string> = {};
  for (const mod of MAP_MODULES) maps[mod.ID] = `${JSON.stringify(mod.build(), null, 1)}\n`;
  const { width, height, rgba } = paintTileset();
  return { maps, tileset: encodePng(width, height, rgba) };
}

export const ASSETS_DIR = fileURLToPath(new URL('../../public/assets/', import.meta.url));

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { maps, tileset } = buildAll();
  mkdirSync(`${ASSETS_DIR}maps`, { recursive: true });
  mkdirSync(`${ASSETS_DIR}tilesets`, { recursive: true });
  for (const [id, json] of Object.entries(maps)) {
    writeFileSync(`${ASSETS_DIR}maps/${id}.json`, json);
    console.log(`✓ public/assets/maps/${id}.json`);
  }
  writeFileSync(`${ASSETS_DIR}tilesets/placeholder.png`, tileset);
  console.log(`✓ public/assets/tilesets/placeholder.png (${tileset.length} bytes)`);
}
