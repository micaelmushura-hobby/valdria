import { describe, expect, it } from 'vitest';
import classesJson from '../../src/data/classes.json';
import npcsJson from '../../src/data/npcs.json';
import { TILE_COLORS, npcSpecs, placeholderSpecs, textureKeys } from '../../src/utils/placeholders';

describe('placeholders', () => {
  const specs = placeholderSpecs(classesJson.classes);

  it('gera um personagem de mapa (16×24) e de batalha por classe, com a inicial', () => {
    for (const cls of classesJson.classes) {
      const map = specs.find((s) => s.key === textureKeys.mapChar(cls.id));
      expect(map).toMatchObject({ kind: 'walker', width: 16, height: 24, color: cls.color });
      expect(specs.find((s) => s.key === textureKeys.battleChar(cls.id))).toBeDefined();
    }
    const letters = specs.flatMap((s) => (s.kind === 'character' ? [s.letter] : []));
    expect(new Set(letters)).toEqual(new Set(['B', 'C', 'T', 'F']));
  });

  it('gera inimigo e um tile 16×16 por tipo', () => {
    expect(specs.some((s) => s.kind === 'enemy')).toBe(true);
    const tiles = specs.filter((s) => s.kind === 'tile');
    expect(tiles.map((s) => s.key).sort()).toEqual(
      Object.keys(TILE_COLORS)
        .map((type) => textureKeys.tile(type))
        .sort(),
    );
  });

  it('chaves de textura são únicas', () => {
    const keys = specs.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('gera um personagem de mapa por NPC, sem "Dona"/"Seu" na inicial', () => {
    const npcs = npcSpecs(npcsJson.npcs);
    expect(npcs).toHaveLength(npcsJson.npcs.length);
    const celeste = npcs.find((s) => s.key === textureKeys.npc('celeste'));
    expect(celeste).toMatchObject({ kind: 'walker', letter: 'C' });
    expect(npcs.find((s) => s.key === textureKeys.npc('amaro'))).toMatchObject({ letter: 'A' });
  });
});
