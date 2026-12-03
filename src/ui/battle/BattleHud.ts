/** HUD da batalha: ordem dos turnos (topo) e PV/PE/Ímpeto da party (rodapé). */
import { t } from '../../core/i18n';
import type { CombatantView } from '../../systems/battle/types';
import { el, mountOverlay } from '../dom';

export interface HudMember {
  id: string;
  name: string;
  color: string;
  hpMax: number;
  peMax: number;
  impetusMax: number;
}

export interface BattleHud {
  root: HTMLElement;
  /** Área onde entram menu de comandos e barra de setas. */
  commandArea: HTMLElement;
  update(views: readonly CombatantView[], statusName: (id: string) => string): void;
  setOrder(list: readonly { id: string; name: string; color: string; side: string }[]): void;
  setActive(id: string | undefined): void;
  destroy(): void;
}

function bar(className: string): { root: HTMLElement; fill: HTMLElement } {
  const root = el('div', `bbar ${className}`);
  const fill = el('div', 'bbar-fill');
  root.append(fill);
  return { root, fill };
}

export function mountBattleHud(members: readonly HudMember[]): BattleHud {
  const root = el('div', 'battle-hud');
  const order = el('div', 'battle-order');
  const bottom = el('div', 'battle-bottom');
  const partyPanel = el('div', 'panel battle-party');
  const commandArea = el('div', 'battle-commands');
  bottom.append(partyPanel, commandArea);
  root.append(order, bottom);

  const rows = new Map<
    string,
    {
      row: HTMLElement;
      hp: ReturnType<typeof bar>;
      hpText: HTMLElement;
      pe: HTMLElement;
      imp: ReturnType<typeof bar>;
      st: HTMLElement;
      m: HudMember;
    }
  >();
  for (const m of members) {
    const row = el('div', 'bparty-row');
    const name = el('div', 'bparty-name', m.name);
    name.style.borderLeftColor = m.color;
    const hp = bar('bbar-hp');
    const hpText = el('span', 'bparty-num');
    const pe = el('span', 'bparty-num bparty-pe');
    const imp = bar('bbar-imp');
    imp.root.title = t('battle.impetus');
    const st = el('div', 'bparty-status');
    const line = el('div', 'bparty-line');
    line.append(el('span', 'bparty-label', t('sheet.hp')), hp.root, hpText, pe);
    const line2 = el('div', 'bparty-line');
    line2.append(el('span', 'bparty-label', t('battle.impetusShort')), imp.root, st);
    row.append(name, line, line2);
    partyPanel.append(row);
    rows.set(m.id, { row, hp, hpText, pe, imp, st, m });
  }
  const unmount = mountOverlay(root);

  return {
    root,
    commandArea,
    update(views, statusName) {
      for (const v of views) {
        const r = rows.get(v.id);
        if (!r) continue;
        r.hp.fill.style.width = `${Math.max(0, (v.hp / r.m.hpMax) * 100)}%`;
        r.hp.root.classList.toggle('low', v.hp / r.m.hpMax < 0.3);
        r.hpText.textContent = `${Math.ceil(v.hp)}/${r.m.hpMax}`;
        r.pe.textContent = `${t('sheet.pe')} ${Math.floor(v.pe)}`;
        r.imp.fill.style.width = `${(v.impetus / r.m.impetusMax) * 100}%`;
        r.imp.root.classList.toggle('full', v.impetus >= r.m.impetusMax);
        r.st.textContent = v.statuses.map(statusName).join(' · ');
        r.row.classList.toggle('out', v.out);
      }
    },
    setOrder(list) {
      order.replaceChildren(
        ...list.map((c) => {
          const chip = el('span', `order-chip ${c.side}`, c.name.charAt(0).toUpperCase());
          chip.style.background = c.color;
          chip.title = c.name;
          chip.dataset.id = c.id;
          return chip;
        }),
      );
    },
    setActive(id) {
      for (const [mid, r] of rows) r.row.classList.toggle('active', mid === id);
    },
    destroy: unmount,
  };
}
