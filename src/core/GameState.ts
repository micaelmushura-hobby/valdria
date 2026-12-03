/**
 * Estado do jogo em andamento (docs/06 §5). Toda mudança passa por aqui e
 * dispara eventos no EventBus, para HUD e overlays se atualizarem.
 */
import type { CharacterData, GameStateData, NewGameFile } from '../schemas/save';
import { SAVE_VERSION } from '../schemas/save';
import { events } from './EventBus';

let state: GameStateData | undefined;

export interface NewGameInput {
  protagonist: CharacterData;
  newGame: NewGameFile;
  seedRoot: number;
  now: Date;
}

/** Monta o estado inicial de um novo jogo (puro). */
export function buildNewGameState(input: NewGameInput): GameStateData {
  const { protagonist, newGame } = input;
  return {
    version: SAVE_VERSION,
    createdAt: input.now.toISOString(),
    playTimeSec: 0,
    seedRoot: input.seedRoot >>> 0,
    clock: { ...newGame.startClock },
    location: { ...newGame.startLocation },
    lastRest: { ...newGame.startLocation },
    party: { active: [protagonist.id], reserve: [] },
    characters: { [protagonist.id]: protagonist },
    inventory: { conchas: newGame.startConchas, fragmentos: 0 },
    flags: {},
    regionsRestored: [],
    stats: { battlesWon: 0, artsDiscovered: [...protagonist.arts] },
  };
}

/** Semente mestre do save. Usa crypto (não é lógica de jogo: só escolhe a semente). */
export function randomSeed(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] ?? 0;
}

export const GameState = {
  has(): boolean {
    return state !== undefined;
  },

  get(): GameStateData {
    if (!state) throw new Error('GameState: nenhum jogo carregado');
    return state;
  },

  set(next: GameStateData): void {
    state = next;
    events.emit('state:loaded', { state: next });
  },

  clear(): void {
    state = undefined;
  },

  /** O primeiro membro da party ativa (o protagonista). */
  leader(): CharacterData {
    const s = GameState.get();
    const id = s.party.active[0];
    const char = id ? s.characters[id] : undefined;
    if (!char) throw new Error('GameState: party sem líder');
    return char;
  },

  character(id: string): CharacterData {
    const char = GameState.get().characters[id];
    if (!char) throw new Error(`GameState: personagem desconhecido ${id}`);
    return char;
  },

  updateCharacter(id: string, update: (c: CharacterData) => CharacterData): CharacterData {
    const s = GameState.get();
    const next = update(GameState.character(id));
    state = { ...s, characters: { ...s.characters, [id]: next } };
    events.emit('character:changed', { character: next });
    return next;
  },

  setFlags(changes: Record<string, boolean | number | string>): void {
    const s = GameState.get();
    state = { ...s, flags: { ...s.flags, ...changes } };
    events.emit('flags:changed', { changes });
  },

  setLocation(location: GameStateData['location']): void {
    state = { ...GameState.get(), location: { ...location } };
  },

  /** Troca o estado inteiro (ex.: resultado de uma batalha). */
  replace(next: GameStateData): void {
    state = next;
    for (const c of Object.values(next.characters))
      events.emit('character:changed', { character: c });
  },

  setLastRest(location: GameStateData['location']): void {
    state = { ...GameState.get(), lastRest: { ...location } };
  },

  setClock(clock: GameStateData['clock']): void {
    const s = GameState.get();
    if (s.clock.day === clock.day && s.clock.minute === clock.minute) return;
    state = { ...s, clock: { ...clock } };
    events.emit('clock:changed', { ...clock });
  },

  addPlayTime(seconds: number): void {
    if (!state || seconds <= 0) return;
    state = { ...state, playTimeSec: state.playTimeSec + seconds };
  },
};
