/**
 * Caixa de diálogo: retrato (cor + inicial), nome, texto com efeito de
 * digitação e escolhas. Confirmar/tocar completa o texto ou avança.
 */
import type { DialogueView } from '../systems/dialogue/runner';
import { el, mountOverlay } from './dom';
import { pushFocus } from './focus';
import { createMenuList, type MenuList } from './MenuList';

export interface Speaker {
  name: string;
  color: string;
  letter: string;
}

export interface DialogueBoxOptions {
  charsPerSecond: number;
  /** Primeira tela do diálogo. */
  first: DialogueView;
  speaker(id: string): Speaker | undefined;
  /** Chamado ao avançar; devolve a próxima tela. */
  advance(choice?: number): DialogueView;
  onEnd(): void;
}

export function openDialogueBox(opts: DialogueBoxOptions): () => void {
  const root = el('div', 'dialogue');
  const portrait = el('div', 'dialogue-portrait');
  const body = el('div', 'dialogue-body');
  const name = el('div', 'dialogue-name');
  const text = el('div', 'dialogue-text');
  const more = el('div', 'dialogue-more', '▼');
  body.append(name, text);
  root.append(portrait, body, more);

  let view = opts.first;
  let full = '';
  let shown = 0;
  let typing = false;
  let timer = 0;
  let menu: MenuList | undefined;
  let closed = false;

  const finishTyping = () => {
    typing = false;
    window.clearInterval(timer);
    text.textContent = full;
    if (view.kind === 'choice') showChoices(view.options);
    else more.hidden = false;
  };

  const showChoices = (options: string[]) => {
    menu = createMenuList(
      options.map((label, i) => ({ id: String(i), label })),
      (id) => go(Number(id)),
      'dialogue-choices',
    );
    body.append(menu.element);
  };

  const render = () => {
    if (view.kind === 'end') return close();
    const sp = opts.speaker(view.speaker);
    root.classList.toggle('narrator', !sp);
    portrait.hidden = !sp;
    name.hidden = !sp;
    if (sp) {
      portrait.textContent = sp.letter;
      portrait.style.background = sp.color;
      name.textContent = sp.name;
    }
    menu?.element.remove();
    menu = undefined;
    more.hidden = true;
    full = view.text;
    shown = 0;
    text.textContent = '';
    typing = true;
    const step = Math.max(1, Math.round(1000 / opts.charsPerSecond));
    window.clearInterval(timer);
    timer = window.setInterval(() => {
      shown += 1;
      text.textContent = full.slice(0, shown);
      if (shown >= full.length) finishTyping();
    }, step);
  };

  const go = (choice?: number) => {
    view = opts.advance(choice);
    render();
  };

  const confirm = () => {
    if (typing) finishTyping();
    else if (view.kind === 'line') go();
  };

  root.addEventListener('pointerup', (e) => {
    if (menu?.element.contains(e.target as Node)) return;
    e.preventDefault();
    confirm();
  });

  const unmount = mountOverlay(root);
  const release = pushFocus((e) => {
    if (e.repeat) return;
    if (menu && !typing) {
      menu.handle(e);
      return;
    }
    if (e.action === 'confirm' || e.action === 'cancel') confirm();
  });

  function close(): void {
    if (closed) return;
    closed = true;
    window.clearInterval(timer);
    release();
    unmount();
    opts.onEnd();
  }

  render();
  return close;
}
