/**
 * RNG determinístico com semente (sfc32). Toda lógica de jogo sorteada usa isto,
 * nunca Math.random() (CLAUDE.md §2.7). Mesma semente ⇒ mesma sequência.
 */

export type Seed = number | string;

/** Estado interno do sfc32: 4 inteiros de 32 bits. Serializável no save. */
export type RngState = readonly [number, number, number, number];

/** Hash cyrb128: transforma texto em 4 sementes de 32 bits bem espalhadas. */
export function hashSeed(input: string): RngState {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < input.length; i++) {
    const k = input.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

export interface Weighted {
  weight: number;
}

export class Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  constructor(seed: Seed) {
    [this.a, this.b, this.c, this.d] = hashSeed(String(seed));
    // Descarta os primeiros valores para "aquecer" o gerador.
    for (let i = 0; i < 15; i++) this.nextUint32();
  }

  /** Recria um RNG exatamente no estado salvo. */
  static fromState(state: RngState): Rng {
    const rng = new Rng(0);
    rng.setState(state);
    return rng;
  }

  getState(): RngState {
    return [this.a, this.b, this.c, this.d];
  }

  setState(state: RngState): void {
    [this.a, this.b, this.c, this.d] = state.map((n) => n >>> 0) as unknown as RngState;
  }

  /** Inteiro de 32 bits sem sinal. */
  nextUint32(): number {
    this.a >>>= 0;
    this.b >>>= 0;
    this.c >>>= 0;
    this.d >>>= 0;
    let t = (this.a + this.b) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.d = (this.d + 1) | 0;
    t = (t + this.d) | 0;
    this.c = (this.c + t) | 0;
    return t >>> 0;
  }

  /** Real em [0, 1). */
  next(): number {
    return this.nextUint32() / 4294967296;
  }

  /** Real em [min, max). */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** Inteiro em [min, max] (inclusivo nos dois lados). */
  int(min: number, max: number): number {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
      throw new RangeError(`Rng.int: intervalo inválido [${min}, ${max}]`);
    }
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** true com probabilidade p (0..1). */
  chance(p: number): boolean {
    return this.next() < p;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new RangeError('Rng.pick: lista vazia');
    return items[this.int(0, items.length - 1)] as T;
  }

  /** Sorteia um item proporcional ao campo `weight`. */
  weighted<T extends Weighted>(items: readonly T[]): T {
    const total = items.reduce((sum, it) => sum + Math.max(0, it.weight), 0);
    if (total <= 0) throw new RangeError('Rng.weighted: soma de pesos deve ser > 0');
    let roll = this.next() * total;
    for (const it of items) {
      roll -= Math.max(0, it.weight);
      if (roll < 0) return it;
    }
    // Arredondamento de ponto flutuante: devolve o último com peso positivo.
    return [...items].reverse().find((it) => it.weight > 0) as T;
  }

  /** Cópia embaralhada (Fisher–Yates). Não altera a lista original. */
  shuffle<T>(items: readonly T[]): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [out[i], out[j]] = [out[j] as T, out[i] as T];
    }
    return out;
  }

  /**
   * RNG filho independente, derivado do estado atual + um rótulo.
   * Ex.: rngMestre.fork('fenda:12') — avança o pai em um passo.
   */
  fork(label: string): Rng {
    return new Rng(`${this.nextUint32()}:${label}`);
  }
}
