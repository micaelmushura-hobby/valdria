/**
 * Barra de setas (docs/04 §4): N espaços; cada seta preenche um. Apagar
 * remove a última; Ir confirma (não precisa preencher tudo). Funciona com
 * teclado/controle (via pilha de foco) e botões de toque.
 */
import { t } from '../../core/i18n';
import type { ArrowCode, ArtDef } from '../../schemas/arts';
import { ARROW_OF, parseSequence } from '../../systems/arts/parser';
import { el } from '../dom';
import { pushFocus } from '../focus';

export const ARROW_GLYPH: Readonly<Record<ArrowCode, string>> = { L: '←', R: '→', U: '↑', D: '↓' };

export interface ArtsInputOptions {
  slots: number;
  /** Artes conhecidas (para a prévia e a lista de referência). */
  known: readonly ArtDef[];
  impetusFull: boolean;
  onGo(arrows: ArrowCode[]): void;
  onBack(): void;
}

export function openArtsInput(parent: HTMLElement, opts: ArtsInputOptions): () => void {
  const root = el('div', 'panel arts-input');
  const slotsRow = el('div', 'arts-slots');
  const preview = el('div', 'arts-preview');
  const pad = el('div', 'arts-pad');
  const list = el('div', 'arts-known');
  const arrows: ArrowCode[] = [];

  const slotEls = Array.from({ length: opts.slots }, () => el('span', 'arts-slot'));
  slotsRow.append(...slotEls);
  if (opts.impetusFull) root.classList.add('impetus-full');

  for (const art of opts.known) {
    const item = el('div', `arts-known-item${art.supreme ? ' supreme' : ''}`);
    item.append(
      el('span', 'arts-known-name', art.name),
      el('span', 'arts-known-seq', art.sequence.map((a) => ARROW_GLYPH[a]).join('')),
    );
    list.append(item);
  }
  if (opts.known.length === 0) list.append(el('div', 'arts-known-item', t('battle.noArts')));

  const render = () => {
    slotEls.forEach((s, i) => {
      const a = arrows[i];
      s.textContent = a ? ARROW_GLYPH[a] : '';
      s.classList.toggle('filled', a !== undefined);
    });
    const usable = opts.known.filter((k) => !k.supreme || opts.impetusFull);
    const names = parseSequence(arrows, usable).flatMap((sg) =>
      sg.kind === 'art' ? [sg.art.name] : [],
    );
    preview.textContent = names.length ? names.join(' + ') : '';
  };

  const add = (a: ArrowCode) => {
    if (arrows.length >= opts.slots) return;
    arrows.push(a);
    render();
  };
  const erase = () => {
    if (arrows.length === 0) return opts.onBack();
    arrows.pop();
    render();
  };
  const go = () => opts.onGo([...arrows]);

  const button = (label: string, cls: string, fn: () => void) => {
    const b = el('button', `btn ${cls}`, label);
    b.type = 'button';
    b.addEventListener('pointerup', (e) => {
      e.preventDefault();
      fn();
    });
    return b;
  };
  for (const a of ['L', 'U', 'D', 'R'] as const)
    pad.append(button(ARROW_GLYPH[a], `arts-arrow arts-${a}`, () => add(a)));
  pad.append(button(t('battle.erase'), 'arts-erase', erase), button(t('battle.go'), 'arts-go', go));

  root.append(slotsRow, preview, pad, list);
  parent.append(root);
  render();

  const release = pushFocus((e) => {
    if (e.action in ARROW_OF) add(ARROW_OF[e.action as keyof typeof ARROW_OF]);
    else if (e.action === 'confirm' && !e.repeat) go();
    else if (e.action === 'cancel') erase();
  });
  return () => {
    release();
    root.remove();
  };
}
