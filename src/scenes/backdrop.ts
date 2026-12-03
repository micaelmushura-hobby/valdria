/** Fundo de praia ao entardecer (placeholder) usado no título e na criação. */
import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../constants';
import { Data } from '../core/DataRegistry';
import { TILE_SIZE, textureKeys } from '../utils/placeholders';

const HORIZON_Y = 168;
const SAND_Y = 222;

export function drawBeachBackdrop(scene: Phaser.Scene, options: { showClasses: boolean }): void {
  const g = scene.add.graphics();

  // Céu de fim de tarde em faixas (estilo 16-bit, sem gradiente suave).
  const sky = [0x2b2d5c, 0x45386e, 0x6e4476, 0xa65473, 0xd8735f, 0xf0a15a];
  const bandH = Math.ceil(HORIZON_Y / sky.length);
  sky.forEach((color, i) => g.fillStyle(color).fillRect(0, i * bandH, GAME_WIDTH, bandH));

  // Sol se pondo no horizonte.
  g.fillStyle(0xffd27a).fillCircle(GAME_WIDTH * 0.72, HORIZON_Y, 22);

  // Mar em faixas.
  const sea = [0x2f5f8f, 0x2a557f, 0x244b72, 0x1f4166];
  const seaH = Math.ceil((SAND_Y - HORIZON_Y) / sea.length);
  sea.forEach((color, i) => g.fillStyle(color).fillRect(0, HORIZON_Y + i * seaH, GAME_WIDTH, seaH));

  // Reflexo do sol tremulando na água.
  for (let i = 0; i < 6; i++) {
    const line = scene.add
      .rectangle(GAME_WIDTH * 0.72, HORIZON_Y + 4 + i * 7, 26 - i * 3, 1, 0xffd27a, 0.8)
      .setOrigin(0.5, 0);
    scene.tweens.add({
      targets: line,
      scaleX: { from: 0.6, to: 1.15 },
      alpha: { from: 0.4, to: 0.9 },
      duration: 900 + i * 130,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  // Areia com o tile placeholder.
  scene.add
    .tileSprite(0, SAND_Y, GAME_WIDTH, GAME_HEIGHT - SAND_Y, textureKeys.tile('areia'))
    .setOrigin(0);

  if (!options.showClasses) return;
  // As 3 classes iniciais na praia (a secreta nunca aparece aqui).
  const classes = Data.classes();
  const spacing = TILE_SIZE * 2;
  const startX = GAME_WIDTH / 2 - ((classes.length - 1) * spacing) / 2;
  classes.forEach((cls, i) => {
    const sprite = scene.add
      .image(startX + i * spacing, SAND_Y + 14, textureKeys.mapChar(cls.id))
      .setOrigin(0.5, 1);
    scene.tweens.add({
      targets: sprite,
      y: sprite.y - 1,
      duration: 600,
      delay: i * 200,
      yoyo: true,
      repeat: -1,
      ease: 'Stepped',
    });
  });
}
