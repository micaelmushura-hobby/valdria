import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../constants';
import { BUNDLED_FILES, Data, DataValidationError, initData } from '../core/DataRegistry';
import { events } from '../core/EventBus';
import { initI18n, t, type I18nDict } from '../core/i18n';
import { formatIssues } from '../schemas';
import { mountUiLayer } from '../ui/dom';

/** Carrega o mínimo: valida dados (em dev), liga o i18n e a camada de overlays. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.boot });
  }

  create(): void {
    const warnMissing = import.meta.env.DEV
      ? (key: string) => console.warn(`[i18n] chave ausente: ${key}`)
      : undefined;

    try {
      const data = initData();
      initI18n(data.i18n, warnMissing);
    } catch (err) {
      // Ainda tenta mostrar a mensagem traduzida com o dicionário bruto.
      initI18n(BUNDLED_FILES['i18n/pt-BR.json'] as I18nDict);
      if (err instanceof DataValidationError) {
        console.error(`[dados] ${err.message}\n${formatIssues(err.issues)}`);
      } else {
        console.error(err);
      }
      this.add
        .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, t('boot.dataError'), {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#ff8a8a',
          align: 'center',
          wordWrap: { width: GAME_WIDTH - 40 },
        })
        .setOrigin(0.5);
      return;
    }

    mountUiLayer(this.game.canvas, document.getElementById('ui') as HTMLElement);
    events.emit('data:loaded', {
      classes: Data.all.classes.classes.length,
      arts: Data.all.arts.arts.length,
    });
    this.scene.start(SCENE_KEYS.preload);
  }
}
