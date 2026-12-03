/**
 * Entrada unificada: teclado, controle (Gamepad API) e toque viram as mesmas
 * ações abstratas (docs/06-ARQUITETURA.md §8). Cenas e overlays só ouvem ações.
 * Não depende do Phaser, para servir tanto ao canvas quanto aos overlays HTML.
 */

export const ACTIONS = ['up', 'down', 'left', 'right', 'confirm', 'cancel', 'menu', 'run'] as const;
export type Action = (typeof ACTIONS)[number];
export type InputSource = 'keyboard' | 'gamepad' | 'touch';

export interface ActionEvent {
  action: Action;
  source: InputSource;
  /** true quando é repetição automática de tecla segurada. */
  repeat: boolean;
}

/** Usa `KeyboardEvent.code` (posição física): WASD funciona em ABNT2, AZERTY etc. */
export const KEYBOARD_BINDINGS: Readonly<Record<string, Action>> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  KeyZ: 'confirm',
  Enter: 'confirm',
  NumpadEnter: 'confirm',
  Space: 'confirm',
  KeyX: 'cancel',
  Backspace: 'cancel',
  Escape: 'cancel',
  KeyC: 'menu',
  Tab: 'menu',
  ShiftLeft: 'run',
  ShiftRight: 'run',
};

/** Mapeamento "standard" da Gamepad API. */
export const GAMEPAD_BUTTONS: Readonly<Record<number, Action>> = {
  0: 'confirm', // A
  1: 'cancel', // B
  2: 'run', // X
  9: 'menu', // Start
  12: 'up',
  13: 'down',
  14: 'left',
  15: 'right',
};
const AXIS_THRESHOLD = 0.5;

type Handler = (e: ActionEvent) => void;

interface KeyLike {
  code: string;
  repeat?: boolean;
  target?: EventTarget | null;
  preventDefault(): void;
}

/**
 * Teclas que ainda viram ação quando o jogador está digitando num campo de texto
 * (ex.: nome do personagem). As demais ficam para o campo.
 */
const KEYS_WHILE_TYPING: ReadonlySet<string> = new Set([
  'Enter',
  'NumpadEnter',
  'Escape',
  'ArrowUp',
  'ArrowDown',
]);

function isTextField(target: EventTarget | null | undefined): boolean {
  if (typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement) return true;
  return (
    target instanceof HTMLInputElement &&
    !['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'file'].includes(target.type)
  );
}

export class Input {
  private handlers = new Set<Handler>();
  private held = new Map<Action, Set<string>>();
  private padPrev = new Set<string>();
  private padRaf = 0;
  private readonly onKeyDown = (e: Event) => this.handleKey(e as unknown as KeyLike, true);
  private readonly onKeyUp = (e: Event) => this.handleKey(e as unknown as KeyLike, false);
  private readonly onBlur = () => this.held.clear();
  private readonly onPadConnected = () => this.startGamepadPolling();

  constructor(private readonly target: EventTarget = window) {
    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('blur', this.onBlur);
    target.addEventListener('gamepadconnected', this.onPadConnected);
  }

  /** Registra um ouvinte de ações. Devolve a função para remover. */
  onAction(handler: Handler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  isDown(action: Action): boolean {
    return (this.held.get(action)?.size ?? 0) > 0;
  }

  /** Para botões de toque e testes: dispara uma ação como se fosse tecla. */
  trigger(action: Action, source: InputSource = 'touch'): void {
    this.emit({ action, source, repeat: false });
  }

  /** Para controles de toque que "seguram" (ex.: d-pad virtual). */
  setHeld(action: Action, sourceId: string, down: boolean): void {
    const set = this.held.get(action) ?? new Set<string>();
    if (down) set.add(sourceId);
    else set.delete(sourceId);
    this.held.set(action, set);
  }

  destroy(): void {
    this.target.removeEventListener('keydown', this.onKeyDown);
    this.target.removeEventListener('keyup', this.onKeyUp);
    this.target.removeEventListener('blur', this.onBlur);
    this.target.removeEventListener('gamepadconnected', this.onPadConnected);
    if (this.padRaf) cancelAnimationFrame(this.padRaf);
    this.handlers.clear();
    this.held.clear();
  }

  private handleKey(e: KeyLike, down: boolean): void {
    const action = KEYBOARD_BINDINGS[e.code];
    if (!action) return;
    if (this.isTyping(e) && !KEYS_WHILE_TYPING.has(e.code)) return;
    // Evita rolar a página, sair do canvas com Tab, voltar com Backspace etc.
    e.preventDefault();
    this.setHeld(action, `key:${e.code}`, down);
    if (down) this.emit({ action, source: 'keyboard', repeat: e.repeat === true });
  }

  /** Sobrescrevível nos testes (Node não tem HTMLElement). */
  protected isTyping(e: KeyLike): boolean {
    return isTextField(e.target);
  }

  private emit(e: ActionEvent): void {
    for (const h of [...this.handlers]) h(e);
  }

  private startGamepadPolling(): void {
    if (this.padRaf || typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const poll = () => {
      const now = new Set<string>();
      for (const pad of navigator.getGamepads()) {
        if (!pad) continue;
        pad.buttons.forEach((b, i) => {
          const action = GAMEPAD_BUTTONS[i];
          if (action && b.pressed) now.add(`${pad.index}:${action}`);
        });
        const [ax = 0, ay = 0] = pad.axes;
        if (ax < -AXIS_THRESHOLD) now.add(`${pad.index}:left`);
        if (ax > AXIS_THRESHOLD) now.add(`${pad.index}:right`);
        if (ay < -AXIS_THRESHOLD) now.add(`${pad.index}:up`);
        if (ay > AXIS_THRESHOLD) now.add(`${pad.index}:down`);
      }
      for (const id of now) {
        const action = id.split(':')[1] as Action;
        if (!this.padPrev.has(id)) {
          this.setHeld(action, `pad:${id}`, true);
          this.emit({ action, source: 'gamepad', repeat: false });
        }
      }
      for (const id of this.padPrev) {
        if (!now.has(id)) this.setHeld(id.split(':')[1] as Action, `pad:${id}`, false);
      }
      this.padPrev = now;
      this.padRaf = requestAnimationFrame(poll);
    };
    this.padRaf = requestAnimationFrame(poll);
  }
}

let shared: Input | undefined;

/** Instância única do jogo (criada sob demanda no navegador). */
export function getInput(): Input {
  shared ??= new Input(window);
  return shared;
}
