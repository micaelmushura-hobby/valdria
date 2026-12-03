import Phaser from 'phaser';
import { SCENE_KEYS } from '../constants';
import { events } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { t } from '../core/i18n';
import { SaveError, getSaveManager, type SlotId } from '../core/save/SaveManager';
import { pickTextFile } from '../ui/files';
import type { MenuItem } from '../ui/MenuList';
import { openSaveSlots } from '../ui/SaveSlots';
import { openTitleMenu } from '../ui/TitleMenu';
import { showToast } from '../ui/Toast';
import { drawBeachBackdrop } from './backdrop';

/** Tela de título: Novo jogo / Continuar / Importar save. */
export class TitleScene extends Phaser.Scene {
  private closeSlots: (() => void) | undefined;

  constructor() {
    super({ key: SCENE_KEYS.title });
  }

  create(): void {
    events.emit('scene:started', { key: SCENE_KEYS.title });
    drawBeachBackdrop(this, { showClasses: true });

    const items = (hasSave: boolean): MenuItem[] => [
      { id: 'new', label: t('title.newGame') },
      { id: 'continue', label: t('title.continue'), enabled: hasSave },
      { id: 'import', label: t('title.import') },
    ];
    const menu = openTitleMenu(items(false), (option) => this.onSelect(option), __APP_VERSION__);
    void getSaveManager()
      .hasAnySave()
      .then((has) => menu.setItems(items(has)))
      .catch((err: unknown) => console.error('[save] não foi possível listar os saves', err));

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.closeSlots?.();
      menu.destroy();
    });
  }

  private onSelect(option: string): void {
    events.emit('title:select', { option });
    if (option === 'new') this.scene.start(SCENE_KEYS.create);
    else if (option === 'continue') void this.openLoad();
    else if (option === 'import') void this.importSave();
  }

  private async openLoad(): Promise<void> {
    const slots = await getSaveManager().list();
    this.closeSlots = openSaveSlots({
      mode: 'load',
      slots,
      onPick: (slot) => void this.loadSlot(slot),
      onClose: () => {
        this.closeSlots?.();
        this.closeSlots = undefined;
      },
    });
  }

  private async loadSlot(slot: SlotId): Promise<void> {
    try {
      const state = await getSaveManager().load(slot);
      if (!state) return;
      this.startGame(state);
    } catch (err) {
      this.reportError(err);
    }
  }

  private async importSave(): Promise<void> {
    const text = await pickTextFile();
    if (text === null) return;
    try {
      this.startGame(getSaveManager().importJson(text));
      showToast(t('save.imported'));
    } catch (err) {
      this.reportError(err);
    }
  }

  private startGame(state: Parameters<typeof GameState.set>[0]): void {
    GameState.set(state);
    this.scene.start(SCENE_KEYS.world);
  }

  private reportError(err: unknown): void {
    console.error('[save]', err);
    showToast(t(`save.error.${err instanceof SaveError ? err.code : 'invalid'}`));
  }
}
