/** Descansar na cama ou na fogueira: recupera a party, passa o tempo e salva. */
import Phaser from 'phaser';
import { Data } from '../../core/DataRegistry';
import { GameState } from '../../core/GameState';
import { t } from '../../core/i18n';
import { getSaveManager } from '../../core/save/SaveManager';
import { restoreCharacter } from '../../systems/character/rest';
import { advanceTo } from '../../systems/time/clock';
import { openChoiceMenu } from '../../ui/ChoiceMenu';
import { showToast } from '../../ui/Toast';
import { openSaveFlow, type Opener } from './menuActions';

export function restParty(): void {
  const s = GameState.get();
  for (const id of [...s.party.active, ...s.party.reserve]) {
    GameState.updateCharacter(id, (c) =>
      restoreCharacter(c, Data.classById(c.classId), Data.progression()),
    );
  }
}

export function openRestMenu(
  scene: Phaser.Scene,
  opts: { open: Opener; onDone: () => void },
): void {
  // Tocar num ponto de descanso já o marca como o lugar de volta após derrota.
  GameState.setLastRest(GameState.get().location);
  const items = [
    { id: 'morning', label: t('rest.morning') },
    { id: 'evening', label: t('rest.evening') },
    { id: 'save', label: t('rest.save') },
    { id: 'cancel', label: t('rest.cancel') },
  ];
  opts.open((close) =>
    openChoiceMenu(t('rest.title'), items, (id) => {
      close();
      if (id === 'save') return openSaveFlow(opts.open, opts.onDone);
      if (id !== 'morning' && id !== 'evening') return opts.onDone();
      sleep(scene, id, opts.onDone);
    }),
  );
}

function sleep(scene: Phaser.Scene, until: 'morning' | 'evening', onDone: () => void): void {
  const cfg = Data.world();
  const cam = scene.cameras.main;
  cam.fadeOut(cfg.transitions.fadeMs * 2);
  cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
    restParty();
    const target = until === 'morning' ? cfg.rest.wakeMinute : cfg.rest.eveningMinute;
    GameState.setClock(advanceTo(GameState.get().clock, target));
    void getSaveManager()
      .autosave(GameState.get())
      .catch((err: unknown) => console.error('[autosave]', err));
    onDone();
    cam.fadeIn(cfg.transitions.fadeMs * 2);
    showToast(t('rest.rested'));
  });
}
