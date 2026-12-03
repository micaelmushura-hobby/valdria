/**
 * Partes visuais da ficha (cabeçalho, derivados, equipamento/Ecos/Artes).
 * Só monta DOM a partir de valores prontos; a lógica fica em CharacterSheet.ts.
 */
import { Data } from '../core/DataRegistry';
import { t } from '../core/i18n';
import type { ClassDef } from '../schemas/classes';
import type { CharacterData } from '../schemas/save';
import { xpProgress } from '../systems/leveling/xp';
import { DERIVED_KEYS, type DerivedStats } from '../systems/stats/derived';
import { el } from './dom';
import { className, formatLevel, formatNumber } from './format';

const ARROW_GLYPHS: Record<string, string> = { L: '←', R: '→', U: '↑', D: '↓' };
const EQUIP_SLOTS = ['weapon', 'outfit', 'accessory1', 'accessory2', 'amulet'] as const;

export function formatDerived(key: keyof DerivedStats, value: number): string {
  switch (key) {
    case 'crit':
    case 'evasion':
    case 'accuracy':
      return `${formatNumber(value, 1)}%`;
    case 'impetusGainMult':
      return `×${formatNumber(value, 2)}`;
    default:
      return formatNumber(value, Number.isInteger(value) ? 0 : 1);
  }
}

export function renderHeader(
  char: CharacterData,
  cls: ClassDef,
  derived: DerivedStats,
): HTMLElement {
  const prog = Data.progression();
  const header = el('div', 'sheet-header');

  const portrait = el('div', 'portrait', cls.name.m.charAt(0));
  portrait.style.setProperty('--class-color', cls.color);

  const info = el('div', 'sheet-info');
  const xp = xpProgress(prog, char.level, char.bondLevel, char.xp);
  const xpBar = el('div', 'bar xp-bar');
  const xpFill = el('div', 'bar-fill');
  xpFill.style.width = `${xp.ratio * 100}%`;
  xpBar.append(xpFill);
  info.append(
    el('div', 'sheet-name', char.name),
    el(
      'div',
      'sheet-class',
      `${className(cls, char.gender)} · ${formatLevel(char.level, char.bondLevel, prog.maxLevel)}`,
    ),
    xpBar,
    el(
      'div',
      'sheet-xp',
      t(xp.isBond ? 'sheet.xpBond' : 'sheet.xp', {
        current: formatNumber(Math.floor(xp.current)),
        needed: formatNumber(xp.needed),
      }),
    ),
  );

  const vitals = el('div', 'sheet-vitals');
  vitals.append(
    el('div', 'vital', `${t('sheet.hp')} ${formatNumber(char.hp)}/${formatNumber(derived.hpMax)}`),
    el('div', 'vital', `${t('sheet.pe')} ${formatNumber(char.pe)}/${formatNumber(derived.peMax)}`),
  );
  header.append(portrait, info, vitals);
  return header;
}

/** Tabela de derivados; mostra "→ novo valor" quando a prévia muda algo. */
export function renderDerived(current: DerivedStats, preview: DerivedStats): HTMLElement {
  const box = el('div', 'sheet-col');
  box.append(el('h3', 'sheet-col-title', t('sheet.derivedTitle')));
  const table = el('table', 'derived-table');
  for (const key of DERIVED_KEYS) {
    const tr = el('tr');
    const value = el('td', 'num', formatDerived(key, current[key]));
    const changed = preview[key] !== current[key];
    const next = el('td', 'num preview', changed ? `→ ${formatDerived(key, preview[key])}` : '');
    tr.append(el('th', undefined, t(`derived.${key}`)), value, next);
    tr.classList.toggle('changed', changed);
    table.append(tr);
  }
  box.append(table);
  return box;
}

export function renderGear(char: CharacterData): HTMLElement {
  const box = el('div', 'sheet-col sheet-gear');
  box.append(el('h3', 'sheet-col-title', t('sheet.equipTitle')));
  const equip = el('ul', 'gear-list');
  for (const slot of EQUIP_SLOTS) {
    const li = el('li');
    li.append(
      el('span', 'gear-slot', t(`equip.${slot}`)),
      el('span', 'gear-item', t('sheet.none')),
    );
    equip.append(li);
  }
  box.append(equip);

  box.append(el('h3', 'sheet-col-title', t('sheet.ecosTitle')));
  const ecos = el('ul', 'gear-list');
  char.ecoSlots.forEach((eco, i) => {
    const li = el('li');
    li.append(
      el('span', 'gear-slot', String(i + 1)),
      el('span', 'gear-item', eco ?? t('sheet.emptySlot')),
    );
    ecos.append(li);
  });
  box.append(ecos);

  box.append(el('h3', 'sheet-col-title', t('sheet.artsTitle')));
  const arts = el('ul', 'gear-list');
  for (const id of char.arts) {
    const art = Data.all.arts.arts.find((a) => a.id === id);
    if (!art) continue;
    const li = el('li');
    li.append(
      el('span', 'gear-item', art.name),
      el('span', 'arrows', art.sequence.map((s) => ARROW_GLYPHS[s] ?? s).join('')),
    );
    arts.append(li);
  }
  if (char.arts.length === 0) arts.append(el('li', 'gear-item', t('sheet.none')));
  box.append(arts);
  return box;
}
