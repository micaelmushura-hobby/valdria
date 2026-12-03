/** Tela de resultado (vitória/derrota/fuga) e de LV UP. Confirmar ou tocar fecha. */
import { t } from '../../core/i18n';
import { el, mountOverlay } from '../dom';
import { pushFocus } from '../focus';

export interface ResultSection {
  title?: string;
  lines: string[];
  highlight?: boolean;
}

export function openResultScreen(
  heading: string,
  sections: readonly ResultSection[],
  onClose: () => void,
): () => void {
  const root = el('div', 'overlay-backdrop');
  const panel = el('div', 'panel result-panel');
  panel.append(el('h2', 'panel-title', heading));
  for (const s of sections) {
    const box = el('div', `result-section${s.highlight ? ' highlight' : ''}`);
    if (s.title) box.append(el('div', 'result-title', s.title));
    for (const line of s.lines) box.append(el('div', 'result-line', line));
    panel.append(box);
  }
  panel.append(el('div', 'result-hint', t('battle.continueHint')));
  root.append(panel);
  let done = false;
  const close = () => {
    if (done) return;
    done = true;
    release();
    unmount();
    onClose();
  };
  root.addEventListener('pointerup', (e) => {
    e.preventDefault();
    close();
  });
  const unmount = mountOverlay(root);
  const release = pushFocus((e) => {
    if (!e.repeat && (e.action === 'confirm' || e.action === 'cancel')) close();
  });
  return close;
}
