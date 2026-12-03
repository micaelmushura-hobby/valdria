import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../constants';
import { Data } from '../core/DataRegistry';
import { events } from '../core/EventBus';
import { GameState, buildNewGameState, randomSeed } from '../core/GameState';
import { t } from '../core/i18n';
import { getSaveManager } from '../core/save/SaveManager';
import { availableClasses, createCharacter } from '../systems/character/create';
import { openCharacterCreate, type CharacterCreateResult } from '../ui/CharacterCreate';
import { showToast } from '../ui/Toast';
import { drawBeachBackdrop } from './backdrop';

/** Nome, aparência e classe. O Faroleiro só aparece se desbloqueado no meta. */
export class CharacterCreateScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.create });
  }

  create(): void {
    events.emit('scene:started', { key: SCENE_KEYS.create });
    drawBeachBackdrop(this, { showClasses: false });
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0b0d14, 0.45).setOrigin(0);

    let close: (() => void) | undefined;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => close?.());

    void getSaveManager()
      .loadMeta()
      .catch(() => ({ unlockedClasses: [] as string[] }))
      .then((meta) => {
        if (!this.scene.isActive()) return;
        close = openCharacterCreate({
          classes: availableClasses(Data.classes({ includeSecret: true }), meta.unlockedClasses),
          newGame: Data.newGame(),
          onConfirm: (result) => void this.startNewGame(result),
          onCancel: () => this.scene.start(SCENE_KEYS.title),
        });
      });
  }

  private async startNewGame(result: CharacterCreateResult): Promise<void> {
    const newGame = Data.newGame();
    const protagonist = createCharacter(
      {
        id: newGame.protagonistId,
        name: result.name,
        gender: result.gender,
        classDef: Data.classById(result.classId),
        level: newGame.startLevel,
      },
      Data.all.arts.arts,
      Data.progression(),
    );
    GameState.set(
      buildNewGameState({ protagonist, newGame, seedRoot: randomSeed(), now: new Date() }),
    );
    // Autosave ao entrar na região (docs/06 §7).
    try {
      await getSaveManager().autosave(GameState.get());
    } catch (err) {
      console.error('[save] autosave falhou', err);
      showToast(t('save.error.writeFailed'));
    }
    this.scene.start(SCENE_KEYS.world);
  }
}
