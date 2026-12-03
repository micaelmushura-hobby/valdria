import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { PreloadScene } from './scenes/PreloadScene';
import { TitleScene } from './scenes/TitleScene';
import { CharacterCreateScene } from './scenes/CharacterCreateScene';
import { WorldScene } from './scenes/WorldScene';
import { BattleScene } from './scenes/BattleScene';
import { GAME_HEIGHT, GAME_WIDTH } from './constants';

export function createGameConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#0b0d14',
    // pixelArt liga antialias=false e roundPixels=true.
    pixelArt: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
    fps: { target: 60 },
    input: { activePointers: 3 },
    disableContextMenu: true,
    banner: false,
    scene: [BootScene, PreloadScene, TitleScene, CharacterCreateScene, WorldScene, BattleScene],
  };
}
