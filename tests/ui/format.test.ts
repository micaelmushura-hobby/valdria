import { describe, expect, it } from 'vitest';
import { saveFileName } from '../../src/ui/files';
import { formatLevel, formatPlayTime } from '../../src/ui/format';
import { buildSlotItems } from '../../src/ui/SaveSlots';
import { mainMenuItems } from '../../src/ui/MainMenu';
import { initData } from '../../src/core/DataRegistry';
import { initI18n } from '../../src/core/i18n';

describe('formatação', () => {
  it('tempo de jogo', () => {
    expect(formatPlayTime(0)).toBe('0:00');
    expect(formatPlayTime(754.9)).toBe('12:34');
    expect(formatPlayTime(3600 + 5 * 60 + 9)).toBe('1:05:09');
  });

  it('LV e NL (docs/03: "LV 99 ✦ NL 37")', () => {
    expect(formatLevel(12, 0, 99)).toBe('LV 12');
    expect(formatLevel(99, 0, 99)).toBe('LV 99');
    expect(formatLevel(99, 37, 99)).toBe('LV 99 ✦ NL 37');
  });

  it('nome do arquivo de save sem acentos', () => {
    expect(saveFileName('Cauã Ribeiro', 7, new Date('2026-12-03T10:00:00Z'))).toBe(
      'valdria-caua-ribeiro-lv7-2026-12-03.json',
    );
    expect(saveFileName('!!!', 1, new Date('2026-12-03T10:00:00Z'))).toBe(
      'valdria-save-lv1-2026-12-03.json',
    );
  });
});

describe('itens de menu', () => {
  const data = initData({ validate: true });
  initI18n(data.i18n);

  it('"+1000 XP" só existe em modo dev', () => {
    expect(mainMenuItems(false).map((i) => i.id)).not.toContain('debugXp');
    expect(mainMenuItems(true).map((i) => i.id)).toContain('debugXp');
  });

  it('autosave só aparece para carregar, e slots vazios não carregam', () => {
    const slots = [
      { slot: 'auto' as const, status: 'empty' as const },
      { slot: 'slot1' as const, status: 'empty' as const },
    ];
    expect(buildSlotItems('save', slots).map((i) => i.id)).toEqual(['slot1']);
    const load = buildSlotItems('load', slots);
    expect(load.map((i) => i.id)).toEqual(['auto', 'slot1']);
    expect(load.every((i) => i.enabled === false)).toBe(true);
  });
});
