/**
 * Menu principal dentro do jogo (C/Tab, Start ou botão ☰):
 * Ficha, Salvar, Exportar save, Voltar ao título — e atalhos de debug só em dev.
 */
import { t } from '../core/i18n';
import { el, mountOverlay } from './dom';
import { pushFocus } from './focus';
import { createMenuList, type MenuItem } from './MenuList';

export type MainMenuOption =
  'sheet' | 'save' | 'export' | 'title' | 'debugXp' | 'debugTime' | 'debugFade' | 'close';

export function mainMenuItems(dev: boolean): MenuItem[] {
  const items: MenuItem[] = [
    { id: 'sheet', label: t('menu.sheet') },
    { id: 'save', label: t('menu.save') },
    { id: 'export', label: t('menu.export') },
    { id: 'title', label: t('menu.title') },
  ];
  if (dev) {
    items.push(
      { id: 'debugXp', label: t('menu.debugXp') },
      { id: 'debugTime', label: t('menu.debugTime') },
      { id: 'debugFade', label: t('menu.debugFade') },
    );
  }
  items.push({ id: 'close', label: t('common.close') });
  return items;
}

export function openMainMenu(onPick: (option: MainMenuOption) => void): () => void {
  const root = el('div', 'overlay-backdrop overlay-right');
  const panel = el('div', 'panel main-menu');
  const menu = createMenuList(mainMenuItems(import.meta.env.DEV), (id) =>
    onPick(id as MainMenuOption),
  );
  panel.append(el('h2', 'panel-title', t('menu.heading')), menu.element);
  root.append(panel);
  // Tocar fora do painel fecha.
  root.addEventListener('pointerup', (e) => {
    if (e.target === root) onPick('close');
  });

  const unmount = mountOverlay(root);
  const release = pushFocus((e) => {
    if (e.action === 'cancel' || e.action === 'menu') onPick('close');
    else menu.handle(e);
  });
  return () => {
    release();
    unmount();
  };
}
