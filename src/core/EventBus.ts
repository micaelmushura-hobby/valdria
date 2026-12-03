import type { CharacterData, GameStateData } from '../schemas/save';

/**
 * Barramento de eventos global e tipado. Independente do Phaser, para que
 * sistemas, cenas e overlays HTML conversem sem se conhecerem.
 */

export type Listener<P> = (payload: P) => void;

export class EventBus<Events extends object> {
  private listeners = new Map<keyof Events, Set<Listener<never>>>();

  on<K extends keyof Events>(event: K, listener: Listener<Events[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener);
    return () => this.off(event, listener);
  }

  once<K extends keyof Events>(event: K, listener: Listener<Events[K]>): () => void {
    const off = this.on(event, (payload) => {
      off();
      listener(payload);
    });
    return off;
  }

  off<K extends keyof Events>(event: K, listener: Listener<Events[K]>): void {
    this.listeners.get(event)?.delete(listener);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    // Cópia: um listener pode se remover durante o emit.
    for (const listener of [...set]) (listener as Listener<Events[K]>)(payload);
  }

  clear(): void {
    this.listeners.clear();
  }
}

/** Eventos do jogo. Acrescente aqui a cada marco. */
export interface GameEvents {
  'state:loaded': { state: GameStateData };
  'character:changed': { character: CharacterData };
  'data:loaded': { classes: number; arts: number };
  'scene:started': { key: string };
  'title:select': { option: string };
  'flags:changed': { changes: Record<string, boolean | number | string> };
  'clock:changed': { day: number; minute: number };
}

export const events = new EventBus<GameEvents>();
