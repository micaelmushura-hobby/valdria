import { describe, expect, it } from 'vitest';
import progression from '../../src/data/progression.json';
import { commandsPerTurn } from '../../src/systems/stats/commands';

const p = progression.derived.commands;

describe('commandsPerTurn (docs/03 §2)', () => {
  it('3 comandos no LV 1 sem bônus', () => {
    expect(commandsPerTurn(p, 1, 4, 0)).toBe(3);
  });

  it('+1 a cada 10 LV (a partir do LV 11) e a cada 25 de DES', () => {
    expect(commandsPerTurn(p, 10, 0, 0)).toBe(3);
    expect(commandsPerTurn(p, 11, 0, 0)).toBe(4);
    expect(commandsPerTurn(p, 1, 25, 0)).toBe(4);
  });

  it('respeita bônus de classe, mínimo e máximo', () => {
    expect(commandsPerTurn(p, 1, 0, -1)).toBe(2); // Tecelão no LV 1
    expect(commandsPerTurn(p, 1, 0, -5)).toBe(p.min);
    expect(commandsPerTurn(p, 99, 200, 1)).toBe(p.max);
  });
});
