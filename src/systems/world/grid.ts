/** Direções e passos no grid de tiles (puro). */
export const FACINGS = ['up', 'down', 'left', 'right'] as const;
export type Facing = (typeof FACINGS)[number];

export const DIR: Readonly<Record<Facing, { dx: number; dy: number }>> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

export function isFacing(v: unknown): v is Facing {
  return typeof v === 'string' && (FACINGS as readonly string[]).includes(v);
}

/** O tile vizinho na direção dada. */
export function stepFrom(x: number, y: number, facing: Facing): { x: number; y: number } {
  return { x: x + DIR[facing].dx, y: y + DIR[facing].dy };
}

export function opposite(facing: Facing): Facing {
  return facing === 'up' ? 'down' : facing === 'down' ? 'up' : facing === 'left' ? 'right' : 'left';
}

/** Para onde virar para olhar de (fx,fy) até (tx,ty). Prioriza o eixo maior. */
export function facingToward(fx: number, fy: number, tx: number, ty: number): Facing {
  const dx = tx - fx;
  const dy = ty - fy;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy >= 0 ? 'down' : 'up';
}
