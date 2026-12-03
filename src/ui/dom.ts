/**
 * Camada de overlays HTML por cima do canvas. A camada tem o tamanho lógico
 * do jogo (480×270) e é escalada para cobrir exatamente o canvas, então o CSS
 * dos overlays usa "pixels do jogo".
 */
import { GAME_HEIGHT, GAME_WIDTH } from '../constants';
import { t } from '../core/i18n';

let layer: HTMLElement | undefined;

export function getUiLayer(): HTMLElement {
  if (!layer) throw new Error('ui/dom: chame mountUiLayer() primeiro');
  return layer;
}

/** Posiciona a camada sobre o canvas e mantém sincronizada ao redimensionar. */
export function mountUiLayer(canvas: HTMLCanvasElement, root: HTMLElement): HTMLElement {
  layer = root;
  layer.style.width = `${GAME_WIDTH}px`;
  layer.style.height = `${GAME_HEIGHT}px`;

  const sync = () => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    const scale = rect.width / GAME_WIDTH;
    root.style.transform = `translate(${rect.left}px, ${rect.top}px) scale(${scale})`;
  };
  sync();
  new ResizeObserver(sync).observe(canvas);
  window.addEventListener('resize', sync);
  window.addEventListener('scroll', sync, { passive: true });

  const rotate = el('div', 'rotate-hint', t('ui.rotateDevice'));
  document.body.appendChild(rotate);
  return layer;
}

/** Atalho para criar um elemento com classe e texto. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Monta um overlay na camada e devolve a função que o remove. */
export function mountOverlay(node: HTMLElement): () => void {
  getUiLayer().appendChild(node);
  return () => node.remove();
}
