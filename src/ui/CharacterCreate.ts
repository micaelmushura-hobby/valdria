/**
 * Criação de personagem: nome, aparência (Ele/Ela) e classe, com o resumo da
 * classe e seus atributos ao lado.
 *
 * Teclado/controle: ↑ ↓ trocam de linha; ← → trocam a opção da linha;
 * confirmar avança; cancelar volta ao título.
 */
import { t } from '../core/i18n';
import type { ActionEvent } from '../core/Input';
import type { ClassDef } from '../schemas/classes';
import { STAT_KEYS } from '../schemas/common';
import type { NewGameFile } from '../schemas/save';
import { sanitizeName, type Gender } from '../systems/character/create';
import { el, mountOverlay } from './dom';
import { pushFocus } from './focus';
import { className } from './format';

export interface CharacterCreateResult {
  name: string;
  gender: Gender;
  classId: string;
}

export interface CharacterCreateOptions {
  classes: readonly ClassDef[];
  newGame: NewGameFile;
  onConfirm: (result: CharacterCreateResult) => void;
  onCancel: () => void;
}

const ROWS = ['name', 'gender', 'class', 'actions'] as const;
const GENDERS: readonly Gender[] = ['m', 'f'];
/** Escala visual das barras de atributo (só desenho). */
const STAT_BAR_MAX = 10;

function button(label: string, extraClass = ''): HTMLButtonElement {
  const b = el('button', `btn ${extraClass}`.trim(), label);
  b.type = 'button';
  b.tabIndex = -1;
  return b;
}

export function openCharacterCreate(opts: CharacterCreateOptions): () => void {
  let row = 0;
  let gender: Gender = 'm';
  let classIndex = 0;
  let actionIndex = 1; // "Começar" selecionado por padrão

  const root = el('div', 'create-screen');
  const form = el('div', 'panel create-form');
  const detail = el('div', 'panel create-detail');
  root.append(form, detail);

  // Linha: nome
  const nameRow = el('div', 'create-row');
  const nameInput = el('input', 'name-input');
  nameInput.type = 'text';
  nameInput.maxLength = opts.newGame.nameMaxLength;
  nameInput.autocomplete = 'off';
  nameInput.spellcheck = false;
  nameInput.setAttribute('aria-label', t('create.name'));
  nameRow.append(el('span', 'create-label', t('create.name')), nameInput);

  // Linha: aparência
  const genderRow = el('div', 'create-row');
  const genderButtons = GENDERS.map((g) =>
    button(t(g === 'm' ? 'create.genderM' : 'create.genderF'), 'choice'),
  );
  const genderGroup = el('div', 'choice-group');
  genderGroup.append(...genderButtons);
  genderRow.append(el('span', 'create-label', t('create.appearance')), genderGroup);

  // Linha: classe
  const classRow = el('div', 'create-row');
  const classButtons = opts.classes.map(() => button('', 'choice'));
  const classGroup = el('div', 'choice-group');
  classGroup.append(...classButtons);
  classRow.append(el('span', 'create-label', t('create.class')), classGroup);

  // Linha: ações
  const actionsRow = el('div', 'create-row create-actions');
  const backBtn = button(t('common.back'));
  const startBtn = button(t('create.start'), 'btn-primary');
  actionsRow.append(backBtn, startBtn);

  form.append(el('h2', 'panel-title', t('create.title')), nameRow, genderRow, classRow, actionsRow);
  const rowEls = [nameRow, genderRow, classRow, actionsRow];

  const renderDetail = () => {
    const cls = opts.classes[classIndex];
    if (!cls) return;
    detail.style.setProperty('--class-color', cls.color);
    const stats = el('table', 'stat-table');
    for (const k of STAT_KEYS) {
      const tr = el('tr');
      const bar = el('div', 'stat-bar');
      bar.style.width = `${Math.min(100, (cls.baseStats[k] / STAT_BAR_MAX) * 100)}%`;
      const barCell = el('td', 'stat-bar-cell');
      barCell.append(bar);
      tr.append(
        el('th', undefined, t(`stats.${k}.short`)),
        el('td', 'stat-value', String(cls.baseStats[k])),
        barCell,
      );
      tr.title = t(`stats.${k}.name`);
      stats.append(tr);
    }
    detail.replaceChildren(
      el('h3', 'class-name', className(cls, gender)),
      el('p', 'class-tagline', cls.tagline),
      el('p', 'class-desc', cls.description),
      stats,
      el(
        'p',
        'class-ability',
        `${t('create.passive')}: ${cls.passive.name} — ${cls.passive.description}`,
      ),
      el(
        'p',
        'class-ability',
        `${t('create.classAction')}: ${cls.classAction.name} — ${cls.classAction.description}`,
      ),
    );
  };

  const render = () => {
    rowEls.forEach((r, i) => r.classList.toggle('row-active', i === row));
    genderButtons.forEach((b, i) => b.classList.toggle('selected', GENDERS[i] === gender));
    classButtons.forEach((b, i) => {
      const cls = opts.classes[i];
      if (cls) b.textContent = className(cls, gender);
      b.classList.toggle('selected', i === classIndex);
    });
    [backBtn, startBtn].forEach((b, i) =>
      b.classList.toggle('selected', row === 3 && i === actionIndex),
    );
    nameInput.placeholder = opts.newGame.defaultNames[gender];
    renderDetail();
  };

  const confirm = () =>
    opts.onConfirm({
      name: sanitizeName(nameInput.value, gender, opts.newGame),
      gender,
      classId: opts.classes[classIndex]?.id ?? '',
    });

  const setRow = (next: number, focusInput: boolean) => {
    row = Math.max(0, Math.min(ROWS.length - 1, next));
    if (row === 0 && focusInput) nameInput.focus();
    else if (row !== 0) nameInput.blur();
    render();
  };

  const cycle = (dir: 1 | -1) => {
    if (ROWS[row] === 'gender') gender = gender === 'm' ? 'f' : 'm';
    else if (ROWS[row] === 'class') {
      classIndex = (classIndex + dir + opts.classes.length) % opts.classes.length;
    } else if (ROWS[row] === 'actions') actionIndex = actionIndex === 0 ? 1 : 0;
    render();
  };

  const onAction = (e: ActionEvent) => {
    const typing = document.activeElement === nameInput;
    switch (e.action) {
      case 'up':
        return setRow(row - 1, e.source === 'keyboard');
      case 'down':
        return setRow(row + 1, false);
      case 'left':
        return cycle(-1);
      case 'right':
        return cycle(1);
      case 'confirm':
        if (ROWS[row] !== 'actions') return setRow(row + 1, false);
        return actionIndex === 1 ? confirm() : opts.onCancel();
      case 'cancel':
        if (typing) return setRow(1, false);
        return opts.onCancel();
      default:
    }
  };

  // Toque / mouse
  nameInput.addEventListener('focus', () => {
    row = 0;
    render();
  });
  genderButtons.forEach((b, i) =>
    b.addEventListener('pointerup', () => {
      gender = GENDERS[i] ?? 'm';
      setRow(1, false);
    }),
  );
  classButtons.forEach((b, i) =>
    b.addEventListener('pointerup', () => {
      classIndex = i;
      setRow(2, false);
    }),
  );
  backBtn.addEventListener('pointerup', () => opts.onCancel());
  startBtn.addEventListener('pointerup', () => confirm());

  render();
  const unmount = mountOverlay(root);
  const release = pushFocus(onAction);
  return () => {
    release();
    unmount();
  };
}
