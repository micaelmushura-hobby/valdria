/**
 * WorldScene PROVISÓRIA (Marco 1): mostra o personagem e dá acesso ao menu
 * (Ficha, Salvar, Exportar). O mapa explorável chega no Marco 2.
 */
import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../constants';
import { Data } from '../core/DataRegistry';
import { events } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { t } from '../core/i18n';
import { getSaveManager } from '../core/save/SaveManager';
import { gainXp } from '../systems/leveling/levelUp';
import { openCharacterSheet } from '../ui/CharacterSheet';
import { el, mountOverlay } from '../ui/dom';
import { downloadText, saveFileName } from '../ui/files';
import { pushFocus } from '../ui/focus';
import { formatLevel } from '../ui/format';
import { openMainMenu, type MainMenuOption } from '../ui/MainMenu';
import { openSaveSlots } from '../ui/SaveSlots';
import { showToast } from '../ui/Toast';
import { textureKeys } from '../utils/placeholders';

/** XP do botão de debug (só existe em dev). */
const DEBUG_XP = 1000;

export class WorldScene extends Phaser.Scene {
  /** Overlays abertos, do mais antigo ao mais novo. */
  private closers: (() => void)[] = [];
  private hudInfo: HTMLElement | undefined;

  constructor() {
    super({ key: SCENE_KEYS.world });
  }

  create(): void {
    events.emit('scene:started', { key: SCENE_KEYS.world });
    this.drawPlaceholderMap();
    this.mountHud();

    const releaseBase = pushFocus((e) => {
      if (e.action === 'menu') this.openMenu();
    });
    const offChar = events.on('character:changed', () => this.refreshHud());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      while (this.closers.length) this.closers.pop()?.();
      offChar();
      releaseBase();
    });
  }

  override update(_time: number, delta: number): void {
    GameState.addPlayTime(delta / 1000);
  }

  private drawPlaceholderMap(): void {
    this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, textureKeys.tile('grama')).setOrigin(0);
    this.add
      .tileSprite(0, GAME_HEIGHT - 48, GAME_WIDTH, 48, textureKeys.tile('areia'))
      .setOrigin(0);
    const leader = GameState.leader();
    const sprite = this.add
      .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, textureKeys.mapChar(leader.classId))
      .setScale(2);
    this.tweens.add({
      targets: sprite,
      y: sprite.y - 2,
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Stepped',
    });
  }

  private mountHud(): void {
    const hud = el('div', 'hud');
    this.hudInfo = el('div', 'hud-info panel');
    const menuBtn = el('button', 'btn hud-menu', '☰');
    menuBtn.type = 'button';
    menuBtn.setAttribute('aria-label', t('menu.heading'));
    menuBtn.addEventListener('pointerup', () => this.openMenu());
    const note = el('div', 'hud-note', t('world.placeholder'));
    hud.append(this.hudInfo, menuBtn, note);
    this.closers.unshift(mountOverlay(hud));
    this.refreshHud();
  }

  private refreshHud(): void {
    if (!this.hudInfo) return;
    const c = GameState.leader();
    const region = t(`regions.${GameState.get().location.regionId}`);
    this.hudInfo.textContent = `${region} · ${c.name} ${formatLevel(c.level, c.bondLevel, Data.progression().maxLevel)}`;
  }

  /** Abre um overlay e registra como fechá-lo. */
  private open(opener: (close: () => void) => () => void): void {
    let closeFn: () => void = () => undefined;
    const close = () => {
      closeFn();
      this.closers = this.closers.filter((c) => c !== close);
    };
    this.closers.push(close);
    closeFn = opener(close);
  }

  private openMenu(): void {
    this.open((close) => openMainMenu((option) => this.onMenu(option, close)));
  }

  private onMenu(option: MainMenuOption, closeMenu: () => void): void {
    const state = () => GameState.get();
    switch (option) {
      case 'sheet':
        return this.open((close) =>
          openCharacterSheet({ characterId: GameState.leader().id, onClose: close }),
        );
      case 'save':
        void getSaveManager()
          .list()
          .then((slots) =>
            this.open((close) =>
              openSaveSlots({
                mode: 'save',
                slots,
                onClose: close,
                onPick: (slot) => {
                  void getSaveManager()
                    .save(slot, state())
                    .then(() => {
                      close();
                      showToast(t('save.saved', { slot: slot.replace('slot', '') }));
                    })
                    .catch((err: unknown) => {
                      console.error('[save]', err);
                      showToast(t('save.error.writeFailed'));
                    });
                },
              }),
            ),
          );
        return;
      case 'export': {
        const leader = GameState.leader();
        downloadText(
          saveFileName(leader.name, leader.level, new Date()),
          getSaveManager().exportJson(state()),
        );
        return showToast(t('save.exported'));
      }
      case 'title':
        GameState.clear();
        this.scene.start(SCENE_KEYS.title);
        return;
      case 'debugXp':
        return this.debugXp();
      case 'close':
        return closeMenu();
    }
  }

  private debugXp(): void {
    const leader = GameState.leader();
    const report = gainXp(leader, DEBUG_XP, Data.classById(leader.classId), Data.progression());
    GameState.updateCharacter(leader.id, () => report.character);
    const c = report.character;
    if (report.levelsGained + report.bondLevelsGained > 0) {
      showToast(
        t('sheet.levelUp', {
          name: c.name,
          level: formatLevel(c.level, c.bondLevel, Data.progression().maxLevel),
          points: report.freePointsGained,
        }),
      );
    } else showToast(t('sheet.xpGained', { xp: DEBUG_XP }));
  }
}
