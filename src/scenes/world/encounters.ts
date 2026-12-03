/** Começo de batalha a partir do mapa: transição de "rasgo" e troca de cena. */
import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../../constants';
import { Data } from '../../core/DataRegistry';
import type { BattleInit } from '../BattleScene';
import type { MapEnemy } from './EnemyController';

const STRIPES = 9;

export function startEncounter(
  scene: Phaser.Scene,
  enemy: MapEnemy,
  opening: BattleInit['opening'],
): void {
  const init: BattleInit = {
    enemies: Array.from({ length: enemy.count }, () => ({ id: enemy.def.id, level: enemy.level })),
    opening,
    winFlag: enemy.once,
    mapEnemyKey: enemy.key,
  };
  const ms = Data.battle().timing.transitionMs;
  const h = Math.ceil(GAME_HEIGHT / STRIPES);
  scene.cameras.main.shake(ms * 0.5, 0.004);
  // Faixas pretas entrando alternadas pela esquerda e pela direita.
  for (let i = 0; i < STRIPES; i++) {
    const fromLeft = i % 2 === 0;
    const bar = scene.add
      .rectangle(fromLeft ? -GAME_WIDTH : GAME_WIDTH, i * h, GAME_WIDTH, h, 0x0b0d14)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(2_000_000);
    scene.tweens.add({
      targets: bar,
      x: 0,
      duration: ms,
      ease: 'Cubic.easeIn',
      delay: i * (ms / STRIPES / 3),
    });
  }
  scene.time.delayedCall(ms * 1.35, () => scene.scene.start(SCENE_KEYS.battle, init));
}
