/** Coleta os comandos da party para uma rodada (menu → setas → alvo). */
import { t } from '../../core/i18n';
import type { ArrowCode } from '../../schemas/arts';
import type { Battle } from '../../systems/battle/Battle';
import { isOut } from '../../systems/battle/combatants';
import { artsContextOf, slotsFor } from '../../systems/battle/partyActions';
import type { Combatant, PartyCommand } from '../../systems/battle/types';
import { openArtsInput } from '../../ui/battle/ArtsInputBar';
import { openBattleMenu } from '../../ui/battle/BattleMenus';
import type { MenuItem } from '../../ui/MenuList';

export type Commands = Record<string, PartyCommand>;

export interface CommandUi {
  area: HTMLElement;
  speedLabel(): string;
  cycleSpeed(): void;
  setActive(id: string | undefined): void;
  /** Guardado para fechar o que estiver aberto se a cena acabar. */
  track(close: () => void): void;
}

type Answer = PartyCommand | 'back' | 'repeat';

export async function collectCommands(
  battle: Battle,
  ui: CommandUi,
  last?: Commands,
): Promise<Commands> {
  const members = battle.awaitingCommands();
  const out: Commands = {};
  let i = 0;
  while (i < members.length) {
    const m = members[i] as Combatant;
    ui.setActive(m.id);
    const repeatable =
      i === 0 && last !== undefined && members.every((x) => last[x.id] !== undefined);
    const answer = await askOne(battle, ui, m, i > 0, repeatable);
    if (answer === 'back') {
      i = Math.max(0, i - 1);
      continue;
    }
    if (answer === 'repeat' && last) return retarget(battle, last);
    out[m.id] = answer as PartyCommand;
    i += 1;
  }
  ui.setActive(undefined);
  return out;
}

/** "Repetir": se o alvo antigo caiu, mira o primeiro inimigo de pé. */
function retarget(battle: Battle, last: Commands): Commands {
  const alive = battle.enemies.filter((e) => !isOut(e));
  const out: Commands = {};
  for (const [id, cmd] of Object.entries(last)) {
    if (cmd.type !== 'arts') out[id] = cmd;
    else {
      const ok = alive.some((e) => e.id === cmd.targetId);
      out[id] = { ...cmd, targetId: ok ? cmd.targetId : (alive[0]?.id ?? cmd.targetId) };
    }
  }
  return out;
}

function askOne(
  battle: Battle,
  ui: CommandUi,
  m: Combatant,
  canBack: boolean,
  repeatable: boolean,
): Promise<Answer> {
  return new Promise((resolve) => {
    const menuItems = (): MenuItem[] => [
      ...(repeatable ? [{ id: 'repeat', label: t('battle.repeat') }] : []),
      { id: 'arts', label: t('battle.arts') },
      { id: 'ecos', label: t('battle.ecos'), enabled: false },
      { id: 'concentrate', label: t('battle.concentrate') },
      { id: 'item', label: t('battle.item'), enabled: false },
      { id: 'flee', label: t('battle.flee') },
      { id: 'speed', label: ui.speedLabel() },
    ];
    let close: () => void = () => undefined;
    const openMenu = () => {
      close = openBattleMenu(
        ui.area,
        m.name,
        menuItems(),
        (id) => {
          if (id === 'speed') {
            ui.cycleSpeed();
            close();
            return openMenu();
          }
          close();
          if (id === 'repeat') return resolve('repeat');
          if (id === 'concentrate') return resolve({ type: 'concentrate' });
          if (id === 'flee') return resolve({ type: 'flee' });
          if (id === 'arts') return openArts();
        },
        canBack ? () => (close(), resolve('back')) : undefined,
      );
      ui.track(() => close());
    };
    const openArts = () => {
      const ctx = artsContextOf(battle, m);
      const known = ctx.classArts.filter(
        (a) => ctx.known.has(a.id) && (!a.supreme || ctx.impetusFull),
      );
      close = openArtsInput(ui.area, {
        slots: slotsFor(battle, m),
        known,
        impetusFull: ctx.impetusFull,
        onBack: () => (close(), openMenu()),
        onGo: (arrows) => {
          if (arrows.length === 0) return;
          close();
          chooseTarget(arrows);
        },
      });
      ui.track(() => close());
    };
    const chooseTarget = (arrows: ArrowCode[]) => {
      const alive = battle.enemies.filter((e) => !isOut(e));
      if (alive.length <= 1) return resolve({ type: 'arts', arrows, targetId: alive[0]?.id ?? '' });
      close = openBattleMenu(
        ui.area,
        t('battle.target'),
        alive.map((e) => ({
          id: e.id,
          label: e.name,
          detail: `${t('sheet.hp')} ${e.hp}/${e.hpMax}`,
        })),
        (id) => (close(), resolve({ type: 'arts', arrows, targetId: id })),
        () => (close(), openArts()),
      );
      ui.track(() => close());
    };
    openMenu();
  });
}
