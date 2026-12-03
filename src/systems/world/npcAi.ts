/** Passeio aleatório (determinístico, via Rng) dos NPCs que andam. */
import type { Rng } from '../../core/Rng';
import { FACINGS, stepFrom, type Facing } from './grid';

export interface WanderInput {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  radius: number;
  canEnter: (x: number, y: number) => boolean;
}

/** Escolhe uma direção válida (dentro do raio da "casa") ou null para ficar parado. */
export function wanderStep(rng: Rng, input: WanderInput): Facing | null {
  const options = FACINGS.filter((f) => {
    const n = stepFrom(input.x, input.y, f);
    const inRadius =
      Math.abs(n.x - input.homeX) <= input.radius && Math.abs(n.y - input.homeY) <= input.radius;
    return inRadius && input.canEnter(n.x, n.y);
  });
  if (options.length === 0) return null;
  return rng.pick(options);
}

/** Pausa (ms) antes do próximo passo. */
export function wanderPause(rng: Rng, minMs: number, maxMs: number): number {
  return rng.range(minMs, maxMs);
}
