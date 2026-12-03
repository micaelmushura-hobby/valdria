/**
 * Lista vertical de opções reutilizável (título, menu principal, slots de save).
 * Teclado/controle: ↑ ↓ e confirmar. Toque/mouse: tocar na opção.
 */
import type { ActionEvent } from '../core/Input';
import { el } from './dom';

export interface MenuItem {
  id: string;
  label: string;
  /** Segunda linha menor (ex.: resumo do save). */
  detail?: string;
  enabled?: boolean;
}

export interface MenuList {
  element: HTMLUListElement;
  /** Trata uma ação; devolve true se foi usada. */
  handle(e: ActionEvent): boolean;
  setItems(items: readonly MenuItem[]): void;
  selectedId(): string | undefined;
}

export function createMenuList(
  items: readonly MenuItem[],
  onConfirm: (id: string) => void,
  className = '',
): MenuList {
  const list = el('ul', `menu-list ${className}`.trim());
  list.setAttribute('role', 'menu');
  let current: readonly MenuItem[] = [];
  let buttons: HTMLButtonElement[] = [];
  let index = -1;

  const enabled = (i: number) => current[i] !== undefined && current[i].enabled !== false;
  const select = (i: number) => {
    index = i;
    buttons.forEach((b, j) => b.classList.toggle('selected', j === index));
    buttons[index]?.scrollIntoView?.({ block: 'nearest' });
  };
  const move = (dir: 1 | -1) => {
    for (let step = 1; step <= current.length; step++) {
      const next = (index + dir * step + current.length) % current.length;
      if (enabled(next)) return select(next);
    }
  };
  const confirm = () => {
    const item = current[index];
    if (item && enabled(index)) onConfirm(item.id);
  };

  const setItems = (next: readonly MenuItem[]) => {
    const keepId = current[index]?.id;
    current = next;
    list.replaceChildren();
    buttons = next.map((item, i) => {
      const li = el('li');
      const btn = el('button', 'menu-option');
      btn.type = 'button';
      btn.tabIndex = -1;
      btn.setAttribute('role', 'menuitem');
      btn.dataset.id = item.id;
      btn.disabled = item.enabled === false;
      btn.append(el('span', 'menu-label', item.label));
      if (item.detail) btn.append(el('span', 'menu-detail', item.detail));
      // pointerup cobre mouse e toque sem o atraso do "click" em alguns celulares.
      btn.addEventListener('pointerup', (e) => {
        e.preventDefault();
        if (!enabled(i)) return;
        select(i);
        confirm();
      });
      btn.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse' && enabled(i)) select(i);
      });
      li.appendChild(btn);
      list.appendChild(li);
      return btn;
    });
    const kept = next.findIndex((it) => it.id === keepId);
    select(kept >= 0 && enabled(kept) ? kept : next.findIndex((_, i) => enabled(i)));
  };
  setItems(items);

  return {
    element: list,
    setItems,
    selectedId: () => current[index]?.id,
    handle({ action }) {
      if (action === 'up') move(-1);
      else if (action === 'down') move(1);
      else if (action === 'confirm') confirm();
      else return false;
      return true;
    },
  };
}
