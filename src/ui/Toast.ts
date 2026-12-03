/** Aviso curto no rodapé ("Jogo salvo.", "LV 4!"). */
import { el, getUiLayer } from './dom';

let current: HTMLElement | undefined;
let timer = 0;

export function showToast(text: string, ms = 2500): void {
  current?.remove();
  window.clearTimeout(timer);
  const node = el('div', 'toast', text);
  node.setAttribute('role', 'status');
  getUiLayer().appendChild(node);
  current = node;
  timer = window.setTimeout(() => node.remove(), ms);
}
