/**
 * Ficha do personagem (docs/03 §3 "Ficha"): atributos com "+", Desfazer,
 * Confirmar (só grava ao confirmar) e prévia dos derivados em tempo real.
 *
 * Teclado/controle: ↑ ↓ escolhem o atributo; → ou confirmar = +1; ← = -1;
 * na linha de botões, ← → escolhem e confirmar aciona; cancelar fecha.
 */
import { Data } from '../core/DataRegistry';
import { GameState } from '../core/GameState';
import { t } from '../core/i18n';
import type { ActionEvent } from '../core/Input';
import { STAT_KEYS, type StatKey, type Stats } from '../schemas/common';
import {
  addPendingPoint,
  commitAllocation,
  remainingPoints,
  removePendingPoint,
} from '../systems/stats/allocation';
import { characterStats, emptyStats } from '../systems/stats/derived';
import { el, mountOverlay } from './dom';
import { pushFocus } from './focus';
import { renderDerived, renderGear, renderHeader } from './sheetView';

const BUTTONS = ['undo', 'confirm', 'close'] as const;
type SheetButton = (typeof BUTTONS)[number];

export interface CharacterSheetOptions {
  characterId: string;
  onClose: () => void;
  /** Chamado depois de gravar a distribuição. */
  onCommit?: () => void;
}

export function openCharacterSheet(opts: CharacterSheetOptions): () => void {
  let pending: Stats = emptyStats();
  /** 0..5 = atributos; 6 = linha de botões. */
  let row = 0;
  let buttonIndex = 1;
  /** Atributo sob o mouse/foco para a prévia de +1. */
  let hoverStat: StatKey | null = null;

  const root = el('div', 'overlay-backdrop');
  const panel = el('div', 'panel sheet');
  root.append(panel);

  const char = () => GameState.character(opts.characterId);
  const cls = () => Data.classById(char().classId);

  const previewExtra = (): Stats => {
    if (!hoverStat || remainingPoints(char(), pending) <= 0) return pending;
    return { ...pending, [hoverStat]: pending[hoverStat] + 1 };
  };

  const act = (button: SheetButton) => {
    if (button === 'undo') pending = emptyStats();
    else if (button === 'confirm') {
      const c = char();
      GameState.updateCharacter(c.id, (cur) =>
        commitAllocation(cur, pending, cls(), Data.progression()),
      );
      pending = emptyStats();
      opts.onCommit?.();
    } else return opts.onClose();
    render();
  };

  const add = (k: StatKey) => {
    pending = addPendingPoint(char(), pending, k);
    render();
  };
  const remove = (k: StatKey) => {
    pending = removePendingPoint(pending, k);
    render();
  };

  function renderStats(stats: Stats, preview: Stats): HTMLElement {
    const box = el('div', 'sheet-col');
    const free = remainingPoints(char(), pending);
    box.append(el('h3', 'sheet-col-title', t('sheet.statsTitle')));
    const table = el('table', 'stats-table');
    STAT_KEYS.forEach((k, i) => {
      const tr = el('tr', i === row ? 'row-active' : undefined);
      tr.title = t(`stats.${k}.name`);
      const plus = el('button', 'btn btn-plus', '+');
      plus.type = 'button';
      plus.tabIndex = -1;
      plus.disabled = free <= 0;
      plus.setAttribute('aria-label', t('sheet.addPoint', { stat: t(`stats.${k}.name`) }));
      plus.addEventListener('pointerup', (e) => {
        e.preventDefault();
        row = i;
        hoverStat = k;
        add(k);
      });
      // Prévia ao passar o mouse; só redesenha se mudar (o redesenho troca o botão).
      plus.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse' && hoverStat !== k) {
          hoverStat = k;
          render();
        }
      });
      const plusCell = el('td');
      plusCell.append(plus);
      tr.append(
        el('th', undefined, t(`stats.${k}.short`)),
        el('td', 'stat-name', t(`stats.${k}.name`)),
        el('td', 'num', String(stats[k])),
        el('td', 'num preview', preview[k] !== stats[k] ? `→ ${preview[k]}` : ''),
        el('td', 'num pending', pending[k] > 0 ? `+${pending[k]}` : ''),
        plusCell,
      );
      table.append(tr);
    });
    box.append(table, el('div', 'free-points', t('sheet.freePoints', { n: free })));
    return box;
  }

  function renderButtons(): HTMLElement {
    const bar = el('div', 'sheet-buttons');
    const hasPending = STAT_KEYS.some((k) => pending[k] > 0);
    BUTTONS.forEach((b, i) => {
      const btn = el('button', `btn${b === 'confirm' ? ' btn-primary' : ''}`, t(`sheet.${b}`));
      btn.type = 'button';
      btn.tabIndex = -1;
      btn.dataset.id = b;
      btn.disabled = b !== 'close' && !hasPending;
      btn.classList.toggle('selected', row === STAT_KEYS.length && i === buttonIndex);
      btn.addEventListener('pointerup', (e) => {
        e.preventDefault();
        if (!btn.disabled) act(b);
      });
      bar.append(btn);
    });
    return bar;
  }

  function render(): void {
    const c = char();
    const prog = Data.progression();
    const current = characterStats(c, cls(), prog);
    const preview = characterStats(c, cls(), prog, previewExtra());
    const body = el('div', 'sheet-body');
    body.append(
      renderStats(current.stats, preview.stats),
      renderDerived(current.derived, preview.derived),
      renderGear(c),
    );
    panel.replaceChildren(renderHeader(c, cls(), current.derived), body, renderButtons());
  }

  const onAction = (e: ActionEvent) => {
    const onButtons = row === STAT_KEYS.length;
    const stat = STAT_KEYS[row];
    switch (e.action) {
      case 'up':
      case 'down':
        row = Math.max(0, Math.min(STAT_KEYS.length, row + (e.action === 'up' ? -1 : 1)));
        hoverStat = STAT_KEYS[row] ?? null;
        return render();
      case 'right':
        if (onButtons) {
          buttonIndex = (buttonIndex + 1) % BUTTONS.length;
          return render();
        }
        return stat && add(stat);
      case 'left':
        if (onButtons) {
          buttonIndex = (buttonIndex - 1 + BUTTONS.length) % BUTTONS.length;
          return render();
        }
        return stat && remove(stat);
      case 'confirm':
        if (onButtons) {
          const b = BUTTONS[buttonIndex];
          const disabled = b !== 'close' && STAT_KEYS.every((k) => pending[k] === 0);
          return b && !disabled && act(b);
        }
        return stat && add(stat);
      case 'cancel':
      case 'menu':
        return opts.onClose();
      default:
    }
  };

  hoverStat = STAT_KEYS[0];
  render();
  const unmount = mountOverlay(root);
  const release = pushFocus(onAction);
  return () => {
    release();
    unmount();
  };
}
