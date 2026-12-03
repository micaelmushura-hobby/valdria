/** Pequeno menu de escolha (ex.: descansar), com título e "cancelar" via Esc/B. */
import { el, mountOverlay } from './dom';
import { pushFocus } from './focus';
import { createMenuList, type MenuItem } from './MenuList';

export function openChoiceMenu(
  title: string,
  items: readonly MenuItem[],
  onPick: (id: string | null) => void,
): () => void {
  const root = el('div', 'overlay-backdrop');
  const panel = el('div', 'panel choice-menu');
  let done = false;
  const finish = (id: string | null) => {
    if (done) return;
    done = true;
    release();
    unmount();
    onPick(id);
  };
  const menu = createMenuList(items, (id) => finish(id));
  panel.append(el('h2', 'panel-title', title), menu.element);
  root.append(panel);
  root.addEventListener('pointerup', (e) => {
    if (e.target === root) finish(null);
  });
  const unmount = mountOverlay(root);
  const release = pushFocus((e) => {
    if (e.action === 'cancel' || e.action === 'menu') finish(null);
    else menu.handle(e);
  });
  return () => finish(null);
}
