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

/** Ordem dos quadros das texturas de personagem no mapa (um por direção). */
export const WALKER_FRAMES = ['down', 'up', 'left', 'right'] as const;

export type PlaceholderSpec =
  | { kind: 'character'; key: string; width: number; height: number; color: string; letter: string }
  | { kind: 'walker'; key: string; width: number; height: number; color: string; letter: string }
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
  npc: (npcId: string) => `ph-npc-${npcId}`,
  enemyOf: (enemyId: string) => `ph-enemy-${enemyId}`,
  mapEnemy: (enemyId: string) => `ph-mapenemy-${enemyId}`,
  battleChar: (classId: string) => `ph-battle-${classId}`,
  enemy: 'ph-enemy',
  tile: (type: string) => `ph-tile-${type}`,
};

export function placeholderSpecs(classes: readonly CharacterLike[]): PlaceholderSpec[] {
  const specs: PlaceholderSpec[] = [];
  for (const c of classes) {
    const letter = c.name.m.charAt(0).toUpperCase();
    specs.push({
      kind: 'walker',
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

/** Inicial de um NPC, sem o tratamento ("Dona Celeste" → "C"). */
export function npcLetter(name: string): string {
  return name
    .replace(/^(Dona|Seu)\s+/, '')
    .charAt(0)
    .toUpperCase();
}

/** Texturas dos NPCs: cor própria + inicial do nome. */
export function npcSpecs(
  npcs: readonly { id: string; name: string; color: string }[],
): PlaceholderSpec[] {
  return npcs.map((n) => ({
    kind: 'walker',
    key: textureKeys.npc(n.id),
    ...CHAR_SIZE,
    color: n.color,
    letter: npcLetter(n.name),
  }));
}

/** Cinza com a mesma luminosidade (inimigo desbotado no mapa). */
export function grayOf(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const l = Math.round(0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255));
  const h = l.toString(16).padStart(2, '0');
  return `#${h}${h}${h}`;
}

/** Inimigos: círculo colorido na batalha e personagem 16×16 (cinza se desbotado) no mapa. */
export function enemySpecs(
  list: readonly { id: string; name: string; color: string; size: number; faded: boolean }[],
): PlaceholderSpec[] {
  return list.flatMap((e): PlaceholderSpec[] => [
    { kind: 'enemy', key: textureKeys.enemyOf(e.id), size: e.size, color: e.color },
    {
      kind: 'walker',
      key: textureKeys.mapEnemy(e.id),
      width: 16,
      height: 16,
      color: e.faded ? grayOf(e.color) : e.color,
      letter: e.name.charAt(0).toUpperCase(),
    },
  ]);
}

/** Um quadro de personagem olhando para `facing` (olhos indicam a direção). */
function drawWalkerFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  spec: Extract<PlaceholderSpec, { kind: 'walker' }>,
  facing: (typeof WALKER_FRAMES)[number],
): void {
  const { width: w, height: h } = spec;
  ctx.fillStyle = spec.color;
  ctx.fillRect(ox + 1, 0, w - 2, h - 1);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(ox + 1, h - 4, w - 2, 3);
  ctx.strokeStyle = '#1b1b1b';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox + 1.5, 0.5, w - 3, h - 2);
  // Rosto: olhos para baixo/lados; de costas, só o "cabelo".
  ctx.fillStyle = '#1b1b1b';
  if (facing === 'up') ctx.fillRect(ox + 3, 2, w - 6, 5);
  else if (facing === 'down') {
    ctx.fillRect(ox + 5, 5, 2, 2);
    ctx.fillRect(ox + w - 7, 5, 2, 2);
  } else ctx.fillRect(facing === 'left' ? ox + 3 : ox + w - 5, 5, 2, 2);
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.letter, ox + w / 2, h / 2 + 3);
}

function draw(ctx: CanvasRenderingContext2D, spec: PlaceholderSpec): void {
  ctx.imageSmoothingEnabled = false;
  if (spec.kind === 'walker') {
    WALKER_FRAMES.forEach((f, i) => drawWalkerFrame(ctx, i * spec.width, spec, f));
  } else if (spec.kind === 'character') {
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
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(s * 0.3), Math.round(s * 0.38), 4, 4);
    ctx.fillRect(Math.round(s * 0.58), Math.round(s * 0.38), 4, 4);
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(Math.round(s * 0.3) + 1, Math.round(s * 0.38) + 1, 2, 2);
    ctx.fillRect(Math.round(s * 0.58) + 1, Math.round(s * 0.38) + 1, 2, 2);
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
    const frames = spec.kind === 'walker' ? WALKER_FRAMES.length : 1;
    const w = spec.kind === 'character' || spec.kind === 'walker' ? spec.width : spec.size;
    const h = spec.kind === 'character' || spec.kind === 'walker' ? spec.height : spec.size;
    const tex = textures.createCanvas(spec.key, w * frames, h);
    if (!tex) continue;
    draw(tex.getContext(), spec);
    if (spec.kind === 'walker') WALKER_FRAMES.forEach((f, i) => tex.add(f, 0, i * w, 0, w, h));
    tex.refresh();
  }
}
