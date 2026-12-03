/**
 * Catálogo de tiles placeholder (16×16) e o desenho de cada um em pixels.
 * Fonte única do tileset: gera o PNG em public/assets/tilesets e as
 * propriedades (collides) gravadas no tileset dos mapas.
 * Quando houver arte de verdade, este arquivo é trocado por um tileset feito no Tiled.
 */
import { Rng } from '../../src/core/Rng';

export const TILE = 16;

export type TileName =
  | 'grass'
  | 'grass2'
  | 'flowers'
  | 'sand'
  | 'water'
  | 'path'
  | 'wall'
  | 'window'
  | 'door'
  | 'door_closed'
  | 'roof'
  | 'roof_blue'
  | 'tree'
  | 'fence'
  | 'pier'
  | 'rock'
  | 'lighthouse'
  | 'lighthouse_red'
  | 'campfire'
  | 'boat'
  | 'floor'
  | 'iwall'
  | 'bed'
  | 'table'
  | 'stove'
  | 'shelf'
  | 'rug'
  | 'mat';

export interface TileDef {
  name: TileName;
  collides: boolean;
}

/** Ordem = índice no tileset (gid = índice + 1). Só acrescentar no fim. */
export const TILES: readonly TileDef[] = [
  { name: 'grass', collides: false },
  { name: 'grass2', collides: false },
  { name: 'flowers', collides: false },
  { name: 'sand', collides: false },
  { name: 'water', collides: true },
  { name: 'path', collides: false },
  { name: 'wall', collides: true },
  { name: 'window', collides: true },
  { name: 'door', collides: false },
  { name: 'door_closed', collides: true },
  { name: 'roof', collides: true },
  { name: 'roof_blue', collides: true },
  { name: 'tree', collides: true },
  { name: 'fence', collides: true },
  { name: 'pier', collides: false },
  { name: 'rock', collides: true },
  { name: 'lighthouse', collides: true },
  { name: 'lighthouse_red', collides: true },
  { name: 'campfire', collides: true },
  { name: 'boat', collides: true },
  { name: 'floor', collides: false },
  { name: 'iwall', collides: true },
  { name: 'bed', collides: true },
  { name: 'table', collides: true },
  { name: 'stove', collides: true },
  { name: 'shelf', collides: true },
  { name: 'rug', collides: false },
  { name: 'mat', collides: false },
];

export const TILESET_COLUMNS = 8;

export function gidOf(name: TileName): number {
  const i = TILES.findIndex((t) => t.name === name);
  if (i < 0) throw new Error(`tile desconhecido: ${name}`);
  return i + 1;
}

type RGB = [number, number, number];

function hex(c: string): RGB {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Pequeno "pincel" sobre um buffer RGBA 16×16. */
class Canvas16 {
  readonly px = new Uint8ClampedArray(TILE * TILE * 4);
  constructor(private readonly rng: Rng) {}

  set(x: number, y: number, c: string | RGB): void {
    if (x < 0 || y < 0 || x >= TILE || y >= TILE) return;
    const [r, g, b] = typeof c === 'string' ? hex(c) : c;
    const i = (y * TILE + x) * 4;
    this.px[i] = r;
    this.px[i + 1] = g;
    this.px[i + 2] = b;
    this.px[i + 3] = 255;
  }

  rect(x: number, y: number, w: number, h: number, c: string): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c);
  }

  fill(c: string): void {
    this.rect(0, 0, TILE, TILE, c);
  }

  /** Pontilhado determinístico. */
  speckle(c: string, count: number): void {
    for (let k = 0; k < count; k++) this.set(this.rng.int(0, 15), this.rng.int(0, 15), c);
  }

  circle(cx: number, cy: number, r: number, c: string): void {
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++)
        if ((x - cx + 0.5) ** 2 + (y - cy + 0.5) ** 2 <= r * r) this.set(x, y, c);
  }
}

const GRASS = '#5a9a48';
const SAND = '#e3c88a';
const WATER = '#2f6fa3';
const FLOOR = '#9b7653';

function grass(c: Canvas16): void {
  c.fill(GRASS);
  c.speckle('#4e8a3e', 14);
  c.speckle('#6aac55', 8);
}

function water(c: Canvas16): void {
  c.fill(WATER);
  c.rect(2, 4, 5, 1, '#5b93c4');
  c.rect(9, 10, 5, 1, '#5b93c4');
}

function floor(c: Canvas16): void {
  c.fill(FLOOR);
  for (const y of [3, 7, 11, 15]) c.rect(0, y, 16, 1, '#86644a');
  c.set(5, 1, '#86644a');
  c.set(11, 5, '#86644a');
  c.set(3, 9, '#86644a');
  c.set(13, 13, '#86644a');
}

const PAINTERS: Record<TileName, (c: Canvas16) => void> = {
  grass,
  grass2(c) {
    grass(c);
    for (const [x, y] of [
      [3, 4],
      [10, 9],
      [6, 12],
    ] as const) {
      c.set(x, y, '#3f7a33');
      c.set(x + 1, y - 1, '#3f7a33');
      c.set(x + 2, y, '#3f7a33');
    }
  },
  flowers(c) {
    grass(c);
    for (const [x, y, col] of [
      [3, 3, '#f2e27a'],
      [11, 5, '#f29ac0'],
      [6, 11, '#ffffff'],
      [13, 13, '#f2e27a'],
    ] as const) {
      c.set(x, y, col);
      c.set(x + 1, y, col);
      c.set(x, y + 1, col);
      c.set(x + 1, y + 1, '#c9a24a');
    }
  },
  sand(c) {
    c.fill(SAND);
    c.speckle('#d4b676', 16);
    c.speckle('#f0dcab', 8);
  },
  water,
  path(c) {
    c.fill('#b08d5e');
    c.speckle('#9c7a4e', 18);
    c.speckle('#c4a272', 8);
  },
  wall(c) {
    c.fill('#e3d8c0');
    c.rect(0, 14, 16, 2, '#b8ab90');
    c.speckle('#d2c6ab', 10);
  },
  window(c) {
    PAINTERS.wall(c);
    c.rect(4, 3, 8, 8, '#5a4632');
    c.rect(5, 4, 6, 6, '#8ec3e6');
    c.rect(7, 4, 1, 6, '#5a4632');
  },
  door(c) {
    PAINTERS.wall(c);
    c.rect(3, 1, 10, 15, '#6b4426');
    c.rect(4, 2, 8, 14, '#8a5a33');
    c.set(10, 9, '#f2d16b');
  },
  door_closed(c) {
    PAINTERS.wall(c);
    c.rect(3, 1, 10, 15, '#4a2e1a');
    c.rect(4, 2, 8, 14, '#5e3b22');
    c.rect(4, 8, 8, 1, '#4a2e1a');
  },
  roof(c) {
    c.fill('#b5533c');
    for (const y of [3, 7, 11, 15]) c.rect(0, y, 16, 1, '#8f3d2b');
    for (const x of [4, 12]) c.rect(x, 0, 1, 3, '#8f3d2b');
    for (const x of [0, 8]) c.rect(x, 4, 1, 3, '#8f3d2b');
  },
  roof_blue(c) {
    c.fill('#4f6f9a');
    for (const y of [3, 7, 11, 15]) c.rect(0, y, 16, 1, '#3a5478');
  },
  tree(c) {
    grass(c);
    c.rect(7, 11, 2, 5, '#6b4426');
    c.circle(8, 7, 7, '#2f6b2a');
    c.circle(7, 6, 4, '#3d8435');
    c.set(5, 4, '#57a14a');
  },
  fence(c) {
    grass(c);
    c.rect(0, 6, 16, 2, '#8a5a33');
    c.rect(0, 10, 16, 2, '#8a5a33');
    c.rect(2, 4, 2, 10, '#6b4426');
    c.rect(12, 4, 2, 10, '#6b4426');
  },
  pier(c) {
    c.fill('#9c7146');
    for (const y of [3, 7, 11, 15]) c.rect(0, y, 16, 1, '#6e4c2c');
    c.rect(0, 0, 1, 16, '#6e4c2c');
    c.rect(15, 0, 1, 16, '#6e4c2c');
  },
  rock(c) {
    PAINTERS.sand(c);
    c.circle(8, 9, 6, '#7d7d7d');
    c.circle(7, 8, 4, '#9a9a9a');
    c.set(6, 6, '#b5b5b5');
  },
  lighthouse(c) {
    c.fill('#f2f2ea');
    c.rect(0, 0, 1, 16, '#c9c9bd');
    c.rect(15, 0, 1, 16, '#c9c9bd');
  },
  lighthouse_red(c) {
    c.fill('#c23b32');
    c.rect(0, 0, 1, 16, '#962c25');
    c.rect(15, 0, 1, 16, '#962c25');
  },
  campfire(c) {
    PAINTERS.sand(c);
    c.circle(8, 9, 6, '#6e6e6e');
    c.circle(8, 9, 4, '#3a2a1e');
    c.rect(6, 6, 4, 5, '#e8742c');
    c.rect(7, 4, 2, 4, '#f6c34a');
  },
  boat(c) {
    water(c);
    c.rect(1, 6, 14, 6, '#7a4a28');
    c.rect(2, 5, 12, 2, '#a4683a');
    c.rect(3, 12, 10, 1, '#5a361d');
  },
  floor,
  iwall(c) {
    c.fill('#8a6f55');
    c.rect(0, 12, 16, 4, '#6e5642');
    c.rect(0, 11, 16, 1, '#a68a6c');
  },
  bed(c) {
    floor(c);
    c.rect(1, 1, 14, 15, '#5a3b22');
    c.rect(2, 2, 12, 4, '#f4efe2');
    c.rect(2, 6, 12, 9, '#b84a3c');
    c.rect(2, 6, 12, 1, '#d46a5a');
  },
  table(c) {
    floor(c);
    c.rect(1, 3, 14, 9, '#6b4426');
    c.rect(2, 4, 12, 7, '#8a5a33');
    c.rect(5, 5, 3, 3, '#f4efe2');
  },
  stove(c) {
    c.fill('#4a4a4a');
    c.rect(1, 2, 14, 12, '#5e5e5e');
    c.rect(3, 8, 10, 5, '#2a2a2a');
    c.rect(5, 10, 6, 2, '#e8742c');
  },
  shelf(c) {
    c.fill('#6b4426');
    for (const y of [5, 10]) c.rect(1, y, 14, 1, '#4a2e1a');
    for (const [x, col] of [
      [2, '#c23b32'],
      [4, '#4f6f9a'],
      [7, '#e3c34f'],
      [10, '#5a9a48'],
    ] as const) {
      c.rect(x, 1, 2, 4, col);
      c.rect(x + 1, 6, 2, 4, col);
    }
  },
  rug(c) {
    floor(c);
    c.rect(1, 1, 14, 14, '#9a3b46');
    c.rect(3, 3, 10, 10, '#c25a5f');
    c.rect(6, 6, 4, 4, '#e8c27a');
  },
  mat(c) {
    floor(c);
    c.rect(2, 4, 12, 9, '#5e7a4a');
    c.rect(3, 5, 10, 7, '#7a9a5e');
  },
};

/** Pixels RGBA do tile (determinístico: mesma semente por nome). */
export function paintTile(name: TileName): Uint8ClampedArray {
  const canvas = new Canvas16(new Rng(`tile:${name}`));
  PAINTERS[name](canvas);
  return canvas.px;
}

/** Monta o tileset inteiro (RGBA) em grade de TILESET_COLUMNS colunas. */
export function paintTileset(): { width: number; height: number; rgba: Uint8ClampedArray } {
  const rows = Math.ceil(TILES.length / TILESET_COLUMNS);
  const width = TILESET_COLUMNS * TILE;
  const height = rows * TILE;
  const rgba = new Uint8ClampedArray(width * height * 4);
  TILES.forEach((t, i) => {
    const px = paintTile(t.name);
    const ox = (i % TILESET_COLUMNS) * TILE;
    const oy = Math.floor(i / TILESET_COLUMNS) * TILE;
    for (let y = 0; y < TILE; y++) {
      rgba.set(px.subarray(y * TILE * 4, (y + 1) * TILE * 4), ((oy + y) * width + ox) * 4);
    }
  });
  return { width, height, rgba };
}
