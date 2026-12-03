/** Constantes de tela e cenas (sem dependências, para evitar import circular). */

/** Resolução interna (docs/06 §3). */
export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 270;

export const SCENE_KEYS = {
  boot: 'Boot',
  preload: 'Preload',
  title: 'Title',
  create: 'CharacterCreate',
  world: 'World',
  battle: 'Battle',
} as const;
