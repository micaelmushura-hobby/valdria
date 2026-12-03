/** Preferência de velocidade da batalha (do jogador, não do save). */
const KEY = 'valdria.battleSpeed';

export function loadSpeedIndex(count: number): number {
  try {
    const v = Number(window.localStorage.getItem(KEY));
    return Number.isInteger(v) && v >= 0 && v < count ? v : 0;
  } catch {
    return 0;
  }
}

export function saveSpeedIndex(i: number): void {
  try {
    window.localStorage.setItem(KEY, String(i));
  } catch {
    // Navegação privada etc.: só não lembra.
  }
}
