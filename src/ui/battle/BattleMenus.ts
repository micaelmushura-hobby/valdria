/** Menu de comando da batalha e escolha de alvo (listas com teclado e toque). */
import { el } from '../dom';
import { pushFocus } from '../focus';
import { createMenuList, type MenuItem } from '../MenuList';

export function openBattleMenu(
  parent: HTMLElement,
  title: string,
  items: readonly MenuItem[],
  onPick: (id: string) => void,
  onBack?: () => void,
): () => void {
  const root = el('div', 'panel battle-menu');
  const menu = createMenuList(items, (id) => onPick(id));
  root.append(el('div', 'battle-menu-title', title), menu.element);
  parent.append(root);
  const release = pushFocus((e) => {
    if (e.action === 'cancel' && onBack) onBack();
    else menu.handle(e);
  });
  return () => {
    release();
    root.remove();
  };
}
