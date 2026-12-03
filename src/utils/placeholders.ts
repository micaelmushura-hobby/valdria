/**
 * Placeholders gerados por código enquanto não há arte (docs/08 §4):
 * - personagens: retângulo com a cor da classe + inicial;
 * - inimigo: círculo cinza com olhos brancos;
 * - tiles: cores lisas por tipo.
 * A parte pura (specs) é testável; a parte Phaser só desenha.
 */
import type Phaser from 'phaser';

export interface CharacterLike {
  id: string;
  name: { m: string };
  color: string;
}

export type PlaceholderSpec =
  | { kind: 'character'; key: string; width: number; height: number; color: string; letter: string }
  | { kind: 'enemy'; key: string; size: number; color: string }
  | { kind: 'tile'; key: string; size: number; color: string };

/** Cores provisórias dos tiles (só visual, não é balanceamento). */
export const TILE_COLORS: Readonly<Record<string, string>> = {
  grama: '#4f8a3c',
  areia: '#e3c88a',
  agua: '#2f6fa3',
  parede: '#6b5a4a',
  chao: '#a58c6b',
};

export const CHAR_SIZE = { width: 16, height: 24 } as const;
export const BATTLE_SIZE = 48;
export const TILE_SIZE = 16;
export const ENEMY_COLOR = '#8a8a8a';

export const textureKeys = {
  mapChar: (classId: string) => `ph-char-${classId}`,
  battleChar: (classId: string) => `ph-battle-${classId}`,
  enemy: 'ph-enemy',
  tile: (type: string) => `ph-tile-${type}`,
};

export function placeholderSpecs(classes: readonly CharacterLike[]): PlaceholderSpec[] {
  const specs: PlaceholderSpec[] = [];
  for (const c of classes) {
    const letter = c.name.m.charAt(0).toUpperCase();
    specs.push({
      kind: 'character',
      key: textureKeys.mapChar(c.id),
      ...CHAR_SIZE,
      color: c.color,
      letter,
    });
    specs.push({
      kind: 'character',
      key: textureKeys.battleChar(c.id),
      width: BATTLE_SIZE,
      height: BATTLE_SIZE,
      color: c.color,
      letter,
    });
  }
  specs.push({ kind: 'enemy', key: textureKeys.enemy, size: 32, color: ENEMY_COLOR });
  for (const [type, color] of Object.entries(TILE_COLORS)) {
    specs.push({ kind: 'tile', key: textureKeys.tile(type), size: TILE_SIZE, color });
  }
  return specs;
}

function draw(ctx: CanvasRenderingContext2D, spec: PlaceholderSpec): void {
  ctx.imageSmoothingEnabled = false;
  if (spec.kind === 'character') {
    const { width: w, height: h } = spec;
    ctx.fillStyle = spec.color;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, h - Math.max(2, Math.round(h / 8)), w, Math.max(2, Math.round(h / 8)));
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    ctx.fillStyle = '#1b1b1b';
    ctx.font = `bold ${Math.round(Math.min(w, h) * 0.7)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.letter, w / 2, h / 2);
  } else if (spec.kind === 'enemy') {
    const s = spec.size;
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s / 2 - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(s * 0.3), Math.round(s * 0.38), 4, 4);
    ctx.fillRect(Math.round(s * 0.58), Math.round(s * 0.38), 4, 4);
  } else {
    ctx.fillStyle = spec.color;
    ctx.fillRect(0, 0, spec.size, spec.size);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, spec.size - 1, spec.size, 1);
    ctx.fillRect(spec.size - 1, 0, 1, spec.size);
  }
}

/** Cria (uma vez) as texturas de placeholder no TextureManager do Phaser. */
export function generatePlaceholderTextures(
  textures: Phaser.Textures.TextureManager,
  specs: readonly PlaceholderSpec[],
): void {
  for (const spec of specs) {
    if (textures.exists(spec.key)) continue;
    const w = spec.kind === 'character' ? spec.width : spec.size;
    const h = spec.kind === 'character' ? spec.height : spec.size;
    const tex = textures.createCanvas(spec.key, w, h);
    if (!tex) continue;
    draw(tex.getContext(), spec);
    tex.refresh();
  }
}
