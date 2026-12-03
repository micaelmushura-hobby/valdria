/**
 * Controles de toque (só em telas de toque): d-pad à esquerda, A/B à direita.
 * Segurar o d-pad por `runHoldMs` faz correr (segura a ação "run").
 */
import { getInput, type Action } from '../core/Input';
import { el, mountOverlay } from './dom';

const DIRS: readonly { action: Action; label: string }[] = [
  { action: 'up', label: '▲' },
  { action: 'left', label: '◀' },
  { action: 'right', label: '▶' },
  { action: 'down', label: '▼' },
];

export function isTouchDevice(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
}

export function mountTouchControls(runHoldMs: number): () => void {
  const input = getInput();
  const root = el('div', 'touch-controls');
  const pad = el('div', 'touch-dpad');
  let runTimer = 0;
  let pressed = 0;

  const stopRun = () => {
    window.clearTimeout(runTimer);
    input.setHeld('run', 'touch-run', false);
  };

  for (const { action, label } of DIRS) {
    const btn = el('button', `touch-btn touch-${action}`, label);
    btn.type = 'button';
    const id = `touch:${action}`;
    const down = (e: PointerEvent) => {
      e.preventDefault();
      btn.setPointerCapture?.(e.pointerId);
      input.setHeld(action, id, true);
      input.trigger(action, 'touch');
      pressed += 1;
      if (pressed === 1) {
        window.clearTimeout(runTimer);
        runTimer = window.setTimeout(() => input.setHeld('run', 'touch-run', true), runHoldMs);
      }
    };
    const up = () => {
      if (!input.isDown(action)) return;
      input.setHeld(action, id, false);
      pressed = Math.max(0, pressed - 1);
      if (pressed === 0) stopRun();
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    pad.append(btn);
  }

  const buttons = el('div', 'touch-ab');
  for (const [action, label] of [
    ['cancel', 'B'],
    ['confirm', 'A'],
  ] as const) {
    const btn = el('button', `touch-btn touch-${action}`, label);
    btn.type = 'button';
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      input.trigger(action, 'touch');
    });
    buttons.append(btn);
  }

  root.append(pad, buttons);
  const unmount = mountOverlay(root);
  return () => {
    stopRun();
    for (const { action } of DIRS) input.setHeld(action, `touch:${action}`, false);
    unmount();
  };
}
