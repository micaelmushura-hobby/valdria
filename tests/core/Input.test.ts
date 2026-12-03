import { describe, expect, it, vi } from 'vitest';
import { Input, KEYBOARD_BINDINGS, type ActionEvent } from '../../src/core/Input';

function key(target: EventTarget, type: 'keydown' | 'keyup', code: string, repeat = false) {
  const e = Object.assign(new Event(type, { cancelable: true }), { code, repeat });
  target.dispatchEvent(e);
  return e;
}

describe('Input', () => {
  it('converte teclas em ações abstratas', () => {
    const target = new EventTarget();
    const input = new Input(target);
    const got: ActionEvent[] = [];
    input.onAction((e) => got.push(e));

    key(target, 'keydown', 'ArrowDown');
    key(target, 'keydown', 'KeyW');
    key(target, 'keydown', 'Enter');
    key(target, 'keydown', 'Escape');
    key(target, 'keydown', 'KeyQ'); // sem mapeamento

    expect(got.map((e) => e.action)).toEqual(['down', 'up', 'confirm', 'cancel']);
    expect(got.every((e) => e.source === 'keyboard')).toBe(true);
    input.destroy();
  });

  it('impede o comportamento padrão só das teclas mapeadas', () => {
    const target = new EventTarget();
    const input = new Input(target);
    expect(key(target, 'keydown', 'Tab').defaultPrevented).toBe(true);
    expect(key(target, 'keydown', 'F5').defaultPrevented).toBe(false);
    input.destroy();
  });

  it('isDown acompanha teclas seguradas, inclusive com duas teclas da mesma ação', () => {
    const target = new EventTarget();
    const input = new Input(target);
    key(target, 'keydown', 'ArrowLeft');
    key(target, 'keydown', 'KeyA');
    expect(input.isDown('left')).toBe(true);
    key(target, 'keyup', 'ArrowLeft');
    expect(input.isDown('left')).toBe(true);
    key(target, 'keyup', 'KeyA');
    expect(input.isDown('left')).toBe(false);
    input.destroy();
  });

  it('marca repetição automática', () => {
    const target = new EventTarget();
    const input = new Input(target);
    const fn = vi.fn();
    input.onAction(fn);
    key(target, 'keydown', 'ArrowUp', true);
    expect(fn).toHaveBeenCalledWith({ action: 'up', source: 'keyboard', repeat: true });
    input.destroy();
  });

  it('trigger() serve para botões de toque', () => {
    const input = new Input(new EventTarget());
    const fn = vi.fn();
    const off = input.onAction(fn);
    input.trigger('confirm');
    expect(fn).toHaveBeenCalledWith({ action: 'confirm', source: 'touch', repeat: false });
    off();
    input.trigger('confirm');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('destroy() para de ouvir o teclado', () => {
    const target = new EventTarget();
    const input = new Input(target);
    const fn = vi.fn();
    input.onAction(fn);
    input.destroy();
    key(target, 'keydown', 'Enter');
    expect(fn).not.toHaveBeenCalled();
  });

  it('todas as ações de movimento e menu têm tecla', () => {
    const bound = new Set(Object.values(KEYBOARD_BINDINGS));
    for (const a of ['up', 'down', 'left', 'right', 'confirm', 'cancel', 'menu', 'run'] as const) {
      expect(bound.has(a), a).toBe(true);
    }
  });

  it('enquanto digita num campo, só Enter/Esc/↑/↓ viram ação; o resto vai para o campo', () => {
    class TypingInput extends Input {
      protected override isTyping(): boolean {
        return true;
      }
    }
    const target = new EventTarget();
    const input = new TypingInput(target);
    const got: string[] = [];
    input.onAction((e) => got.push(e.action));
    const letter = key(target, 'keydown', 'KeyW');
    const space = key(target, 'keydown', 'Space');
    const backspace = key(target, 'keydown', 'Backspace');
    key(target, 'keydown', 'ArrowLeft');
    key(target, 'keydown', 'Enter');
    key(target, 'keydown', 'ArrowDown');
    key(target, 'keydown', 'Escape');
    expect(got).toEqual(['confirm', 'down', 'cancel']);
    expect([letter, space, backspace].some((e) => e.defaultPrevented)).toBe(false);
    input.destroy();
  });
});
