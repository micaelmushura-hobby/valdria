import { describe, expect, it } from 'vitest';
import { Rng, hashSeed } from '../../src/core/Rng';

const take = (rng: Rng, n: number) => Array.from({ length: n }, () => rng.next());

describe('Rng', () => {
  it('mesma semente gera a mesma sequência', () => {
    expect(take(new Rng(12345), 100)).toEqual(take(new Rng(12345), 100));
    expect(take(new Rng('2027-W05'), 100)).toEqual(take(new Rng('2027-W05'), 100));
  });

  it('sementes diferentes geram sequências diferentes', () => {
    expect(take(new Rng(1), 10)).not.toEqual(take(new Rng(2), 10));
    expect(take(new Rng('fenda:1'), 10)).not.toEqual(take(new Rng('fenda:2'), 10));
  });

  it('é estável entre versões (sequência de referência)', () => {
    // Se este teste quebrar, saves e Fendas antigas mudam: exige migração.
    const rng = new Rng('valdria');
    const first = [rng.nextUint32(), rng.nextUint32(), rng.nextUint32()];
    expect(first).toMatchInlineSnapshot(`
      [
        252037226,
        2688183651,
        2170158422,
      ]
    `);
  });

  it('next() fica em [0, 1)', () => {
    const rng = new Rng(7);
    for (const v of take(rng, 10_000)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('int() respeita os limites inclusivos e cobre todos os valores', () => {
    const rng = new Rng(99);
    const seen = new Set<number>();
    for (let i = 0; i < 5_000; i++) {
      const v = rng.int(1, 6);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(6);
      seen.add(v);
    }
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5, 6]);
    expect(rng.int(3, 3)).toBe(3);
    expect(() => rng.int(5, 1)).toThrow(RangeError);
    expect(() => rng.int(0.5, 2)).toThrow(RangeError);
  });

  it('distribuição aproximadamente uniforme', () => {
    const rng = new Rng('uniforme');
    const buckets = new Array<number>(10).fill(0);
    const n = 100_000;
    for (let i = 0; i < n; i++) buckets[Math.floor(rng.next() * 10)]! += 1;
    for (const count of buckets) expect(Math.abs(count - n / 10)).toBeLessThan(n / 100);
  });

  it('range(), chance(), pick()', () => {
    const rng = new Rng(3);
    for (let i = 0; i < 1000; i++) {
      const v = rng.range(0.9, 1.1);
      expect(v).toBeGreaterThanOrEqual(0.9);
      expect(v).toBeLessThan(1.1);
    }
    expect(rng.chance(0)).toBe(false);
    expect(rng.chance(1)).toBe(true);
    expect(['a', 'b', 'c']).toContain(rng.pick(['a', 'b', 'c']));
    expect(() => rng.pick([])).toThrow(RangeError);
  });

  it('weighted() respeita os pesos e ignora peso zero', () => {
    const rng = new Rng('pesos');
    const items = [
      { id: 'comum', weight: 70 },
      { id: 'raro', weight: 30 },
      { id: 'nunca', weight: 0 },
    ];
    const counts: Record<string, number> = { comum: 0, raro: 0, nunca: 0 };
    for (let i = 0; i < 20_000; i++) counts[rng.weighted(items).id]! += 1;
    expect(counts.nunca).toBe(0);
    expect(counts.comum! / 20_000).toBeCloseTo(0.7, 1);
    expect(() => rng.weighted([{ weight: 0 }])).toThrow(RangeError);
  });

  it('shuffle() é determinístico e não altera a original', () => {
    const list = [1, 2, 3, 4, 5, 6, 7, 8];
    const a = new Rng(5).shuffle(list);
    const b = new Rng(5).shuffle(list);
    expect(a).toEqual(b);
    expect([...a].sort()).toEqual(list);
    expect(list).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('getState/fromState retoma exatamente do mesmo ponto', () => {
    const rng = new Rng('save');
    take(rng, 37);
    const state = rng.getState();
    const expected = take(rng, 20);
    expect(take(Rng.fromState(state), 20)).toEqual(expected);
  });

  it('fork() é determinístico e independente por rótulo', () => {
    const a = new Rng('mestre').fork('fenda');
    const b = new Rng('mestre').fork('fenda');
    const c = new Rng('mestre').fork('torre');
    expect(take(a, 5)).toEqual(take(b, 5));
    expect(take(new Rng('mestre').fork('fenda'), 5)).not.toEqual(take(c, 5));
  });

  it('hashSeed devolve 4 inteiros de 32 bits sem sinal', () => {
    for (const n of hashSeed('qualquer coisa')) {
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(2 ** 32);
    }
  });
});
