import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../constants';
import { Data } from '../core/DataRegistry';
import { t } from '../core/i18n';
import {
  enemySpecs,
  generatePlaceholderTextures,
  npcSpecs,
  placeholderSpecs,
} from '../utils/placeholders';

/** Barra de carregamento + geração dos placeholders. */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.preload });
  }

  preload(): void {
    const barW = 160;
    const barH = 6;
    const x = (GAME_WIDTH - barW) / 2;
    const y = GAME_HEIGHT / 2;

    this.add
      .text(GAME_WIDTH / 2, y - 12, t('boot.loading'), {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#f5ecd7',
      })
      .setOrigin(0.5);
    this.add.rectangle(x, y, barW, barH).setOrigin(0).setStrokeStyle(1, 0xf5ecd7);
    const fill = this.add.rectangle(x + 1, y + 1, 0, barH - 2, 0xf2b544).setOrigin(0);

    this.load.on(Phaser.Loader.Events.PROGRESS, (p: number) => {
      fill.width = (barW - 2) * p;
    });

    // Assets do título entram aqui quando existirem (ex.: this.load.atlas(...)).
  }

  create(): void {
    generatePlaceholderTextures(
      this.textures,
      placeholderSpecs(Data.classes({ includeSecret: true })),
    );
    generatePlaceholderTextures(this.textures, npcSpecs(Data.all.npcs.npcs));
    generatePlaceholderTextures(this.textures, enemySpecs(Data.all.enemies.enemies));
    this.scene.start(SCENE_KEYS.title);
  }
}
