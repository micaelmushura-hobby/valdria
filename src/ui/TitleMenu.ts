/**
 * Menu da tela de título (overlay HTML). Navega com as ações do Input
 * (teclado/controle) e com toque/clique direto nos botões.
 */
import { t } from '../core/i18n';
import { el, mountOverlay } from './dom';
import { pushFocus } from './focus';
import { createMenuList, type MenuItem } from './MenuList';

export interface TitleMenuHandle {
  setItems(items: readonly MenuItem[]): void;
  showMessage(text: string): void;
  destroy(): void;
}

export function openTitleMenu(
  items: readonly MenuItem[],
  onSelect: (id: string) => void,
  version: string,
): TitleMenuHandle {
  const root = el('div', 'title-screen');
  const heading = el('h1', 'title-logo');
  heading.append(
    el('span', 'title-name', t('game.name')),
    el('span', 'title-sub', t('game.subtitle')),
  );

  const menu = createMenuList(items, onSelect, 'title-menu panel');
  const message = el('p', 'title-message');
  message.setAttribute('aria-live', 'polite');

  const footer = el('div', 'title-footer');
  footer.append(
    el('span', 'title-notice', t('title.saveNotice')),
    el('span', 'title-version', t('title.version', { version })),
  );
  const hint = el('p', 'title-hint', t('title.hintKeyboard'));

  root.append(heading, menu.element, message, hint, footer);
  const unmount = mountOverlay(root);
  const releaseFocus = pushFocus((e) => menu.handle(e));

  let messageTimer = 0;
  return {
    setItems: (next) => menu.setItems(next),
    showMessage(text: string) {
      message.textContent = text;
      message.classList.add('visible');
      window.clearTimeout(messageTimer);
      messageTimer = window.setTimeout(() => message.classList.remove('visible'), 3000);
    },
    destroy() {
      window.clearTimeout(messageTimer);
      releaseFocus();
      unmount();
    },
  };
}
