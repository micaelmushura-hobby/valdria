/**
 * Ações do menu principal no mundo (Ficha, Salvar, Exportar, Título) e o
 * fluxo de salvar, reaproveitado pelo descanso.
 */
import { Data } from '../../core/DataRegistry';
import { GameState } from '../../core/GameState';
import { t } from '../../core/i18n';
import { getSaveManager } from '../../core/save/SaveManager';
import { gainXp } from '../../systems/leveling/levelUp';
import { advanceClock } from '../../systems/time/clock';
import { openCharacterSheet } from '../../ui/CharacterSheet';
import { downloadText, saveFileName } from '../../ui/files';
import { formatLevel } from '../../ui/format';
import type { MainMenuOption } from '../../ui/MainMenu';
import { openSaveSlots } from '../../ui/SaveSlots';
import { showToast } from '../../ui/Toast';

/** Abre um overlay; recebe `close` e devolve a função que o desmonta. */
export type Opener = (open: (close: () => void) => () => void) => void;

/** XP do atalho de debug (só existe em dev). */
export const DEBUG_XP = 1000;

export function openSaveFlow(open: Opener, onDone?: () => void): void {
  void getSaveManager()
    .list()
    .then((slots) =>
      open((close) =>
        openSaveSlots({
          mode: 'save',
          slots,
          onClose: () => {
            close();
            onDone?.();
          },
          onPick: (slot) => {
            void getSaveManager()
              .save(slot, GameState.get())
              .then(() => {
                close();
                onDone?.();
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
}

export function openSheet(open: Opener): void {
  open((close) => openCharacterSheet({ characterId: GameState.leader().id, onClose: close }));
}

export function exportSave(): void {
  const leader = GameState.leader();
  downloadText(
    saveFileName(leader.name, leader.level, new Date()),
    getSaveManager().exportJson(GameState.get()),
  );
  showToast(t('save.exported'));
}

export function debugXp(): void {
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

/** Atalho de debug: horas puladas. */
export const DEBUG_HOURS = 3;

export interface MenuContext {
  open: Opener;
  closeMenu: () => void;
  toTitle: () => void;
  onClockJump: () => void;
  toggleFade: () => void;
}

export function handleMenuOption(option: MainMenuOption, ctx: MenuContext): void {
  switch (option) {
    case 'sheet':
      return openSheet(ctx.open);
    case 'save':
      return openSaveFlow(ctx.open);
    case 'export':
      return exportSave();
    case 'title':
      GameState.clear();
      return ctx.toTitle();
    case 'debugXp':
      return debugXp();
    case 'debugTime':
      GameState.setClock(advanceClock(GameState.get().clock, DEBUG_HOURS * 60));
      return ctx.onClockJump();
    case 'debugFade':
      return ctx.toggleFade();
    case 'close':
      return ctx.closeMenu();
  }
}
