/** Onde o jogador aparece ao entrar num mapa e como a câmera o acompanha. */
import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../../constants';
import type { GameStateData } from '../../schemas/save';
import { isFacing, type Facing } from '../../systems/world/grid';
import { findSpawn, isBlocked, type WorldMap } from '../../systems/world/map';

/** Spawn nomeado (porta) > posição salva, se livre > spawn "default". */
export function startPosition(
  map: WorldMap,
  loc: GameStateData['location'],
  spawnName?: string,
): { x: number; y: number; facing: Facing } {
  if (spawnName) {
    const s = findSpawn(map, spawnName);
    if (s) return s;
  }
  if (!isBlocked(map, loc.x, loc.y)) {
    return { x: loc.x, y: loc.y, facing: isFacing(loc.facing) ? loc.facing : 'down' };
  }
  const fallback = findSpawn(map, 'default');
  if (!fallback) throw new Error(`mapa ${map.id} sem spawn "default"`);
  return fallback;
}

export function setupCamera(
  cam: Phaser.Cameras.Scene2D.Camera,
  map: WorldMap,
  target: Phaser.GameObjects.Sprite,
): void {
  const w = map.width * map.tileSize;
  const h = map.height * map.tileSize;
  // Mapa menor que a tela fica centralizado.
  const bx = w < GAME_WIDTH ? -(GAME_WIDTH - w) / 2 : 0;
  const by = h < GAME_HEIGHT ? -(GAME_HEIGHT - h) / 2 : 0;
  cam.setBounds(bx, by, Math.max(w, GAME_WIDTH), Math.max(h, GAME_HEIGHT));
  cam.setBackgroundColor(map.indoor ? '#0b0d14' : '#2f6fa3');
  cam.startFollow(target, true);
  cam.setRoundPixels(true);
}
