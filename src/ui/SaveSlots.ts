/** Escolha de slot para salvar ou carregar (3 manuais + autosave). */
import { Data } from '../core/DataRegistry';
import { t } from '../core/i18n';
import type { SlotId, SlotInfo } from '../core/save/SaveManager';
import { el, mountOverlay } from './dom';
import { pushFocus } from './focus';
import { className, formatLevel, formatPlayTime, formatSavedAt } from './format';
import { createMenuList, type MenuItem } from './MenuList';

export interface SaveSlotsOptions {
  mode: 'save' | 'load';
  slots: readonly SlotInfo[];
  onPick: (slot: SlotId) => void;
  onClose: () => void;
}

function slotLabel(slot: SlotId): string {
  return slot === 'auto' ? t('save.autoSlot') : t('save.slot', { n: slot.replace('slot', '') });
}

function slotDetail(info: SlotInfo): string {
  if (info.status === 'empty') return t('save.empty');
  if (info.status === 'corrupted') return t(`save.error.${info.error}`);
  const s = info.summary;
  let cls = s.classId;
  try {
    cls = className(Data.classById(s.classId), s.gender);
  } catch {
    // classe removida dos dados: mostra o id
  }
  return t('save.summary', {
    name: s.name,
    cls,
    level: formatLevel(s.level, s.bondLevel, Data.progression().maxLevel),
    time: formatPlayTime(s.playTimeSec),
    date: formatSavedAt(info.savedAt),
  });
}

export function buildSlotItems(mode: 'save' | 'load', slots: readonly SlotInfo[]): MenuItem[] {
  return (
    slots
      // O autosave não aceita gravação manual.
      .filter((info) => mode === 'load' || info.slot !== 'auto')
      .map((info) => ({
        id: info.slot,
        label: slotLabel(info.slot),
        detail: slotDetail(info),
        enabled: mode === 'save' || info.status === 'ok',
      }))
  );
}

export function openSaveSlots(opts: SaveSlotsOptions): () => void {
  const root = el('div', 'overlay-backdrop');
  const panel = el('div', 'panel slots-panel');
  const title = el(
    'h2',
    'panel-title',
    t(opts.mode === 'save' ? 'save.titleSave' : 'save.titleLoad'),
  );
  const menu = createMenuList(buildSlotItems(opts.mode, opts.slots), (id) =>
    opts.onPick(id as SlotId),
  );
  const back = el('button', 'btn', t('common.back'));
  back.type = 'button';
  back.addEventListener('pointerup', () => opts.onClose());
  panel.append(title, menu.element, back);
  root.append(panel);

  const unmount = mountOverlay(root);
  const release = pushFocus((e) => {
    if (e.action === 'cancel') opts.onClose();
    else menu.handle(e);
  });
  return () => {
    release();
    unmount();
  };
}
