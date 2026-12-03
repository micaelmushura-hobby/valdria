/** HUD do mundo: lugar, dia/hora e botão ☰ do menu. */
import { t } from '../core/i18n';
import { el, mountOverlay } from './dom';

export interface Hud {
  setPlace(text: string): void;
  setClock(day: number, time: string): void;
  destroy(): void;
}

export function mountHud(onMenu: () => void): Hud {
  const root = el('div', 'hud');
  const info = el('div', 'hud-info panel');
  const place = el('span', 'hud-place');
  const clock = el('span', 'hud-clock');
  info.append(place, clock);
  const menuBtn = el('button', 'btn hud-menu', '☰');
  menuBtn.type = 'button';
  menuBtn.setAttribute('aria-label', t('menu.heading'));
  menuBtn.addEventListener('pointerup', (e) => {
    e.preventDefault();
    onMenu();
  });
  root.append(info, menuBtn);
  const unmount = mountOverlay(root);
  return {
    setPlace: (text) => (place.textContent = text),
    setClock: (day, time) => (clock.textContent = t('world.clock', { day, time })),
    destroy: unmount,
  };
}
