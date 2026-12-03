import { describe, expect, it } from 'vitest';
import { gainXp } from '../../src/systems/leveling/levelUp';
import {
  bondStatMult,
  bondXpToNext,
  totalXpForLevel,
  xpProgress,
  xpToNext,
} from '../../src/systems/leveling/xp';
import { primaryStats } from '../../src/systems/stats/derived';
import { cls, makeChar, prog } from '../helpers';

describe('curva de XP (tabela do docs/03 §3)', () => {
  // [LV, XP para o próximo, XP total acumulado até aqui]
  const table: [number, number, number][] = [
    [1, 150, 0],
    [2, 351, 150],
    [5, 1156, 1949],
    [10, 2990, 11181],
    [20, 8034, 62429],
    [30, 14544, 170967],
    [50, 31140, 612188],
    [75, 57511, 1695180],
    [99, 87880, 3415427],
  ];
  it.each(table)('LV %i: próximo %i, acumulado %i', (lv, next, total) => {
    expect(xpToNext(prog.xpCurve, lv)).toBe(next);
    expect(totalXpForLevel(prog.xpCurve, lv)).toBe(total);
  });
});

describe('Níveis de Laço', () => {
  it('XP por NL = 100000 × 1,02^NL', () => {
    expect(bondXpToNext(prog.bondLevels, 0)).toBe(100000);
    expect(bondXpToNext(prog.bondLevels, 1)).toBe(102000);
    expect(bondXpToNext(prog.bondLevels, 10)).toBe(Math.floor(100000 * 1.02 ** 10));
  });

  it('multiplicador +0,5% por NL, com teto de +50%', () => {
    expect(bondStatMult(prog.bondLevels, 0)).toBe(1);
    expect(bondStatMult(prog.bondLevels, 10)).toBeCloseTo(1.05);
    expect(bondStatMult(prog.bondLevels, 100)).toBeCloseTo(1.5);
    expect(bondStatMult(prog.bondLevels, 500)).toBeCloseTo(1.5);
  });
});

describe('gainXp', () => {
  it('sobe um LV com o XP exato, sobra 0', () => {
    const r = gainXp(makeChar(), 150, cls('brigador'), prog);
    expect(r.character.level).toBe(2);
    expect(r.character.xp).toBe(0);
    expect(r.levelsGained).toBe(1);
  });

  it('XP insuficiente acumula sem subir', () => {
    const r = gainXp(makeChar(), 149, cls('brigador'), prog);
    expect(r.character.level).toBe(1);
    expect(r.character.xp).toBe(149);
    expect(r.levelsGained).toBe(0);
  });

  it('+3 pontos livres por LV, vários LV de uma vez', () => {
    const r = gainXp(makeChar(), totalXpForLevel(prog.xpCurve, 5) + 10, cls('brigador'), prog);
    expect(r.character.level).toBe(5);
    expect(r.character.xp).toBe(10);
    expect(r.levelsGained).toBe(4);
    expect(r.character.freePoints).toBe(12);
    expect(r.freePointsGained).toBe(12);
  });

  it('crescimento fracionado acumula sem erro de ponto flutuante', () => {
    // Tecelão: FOR 3 + 0,3/LV. Em 10 LV: 3 + 3 = 6 exatos (0,3×10 em float daria 2,999…).
    const r = gainXp(makeChar('tecelao'), totalXpForLevel(prog.xpCurve, 11), cls('tecelao'), prog);
    expect(r.character.level).toBe(11);
    expect(r.character.baseStats.FOR).toBe(6);
    expect(r.character.baseStats.FOC).toBe(9 + 13); // +1,3 × 10
    expect(primaryStats(r.character, prog).FOR).toBe(6);
  });

  it('a ficha mostra a parte inteira do crescimento', () => {
    // Corredor: VEL 8 + 1,2/LV → LV 2 = 9,2 → mostra 9
    const r = gainXp(makeChar('corredor'), 150, cls('corredor'), prog);
    expect(r.character.baseStats.VEL).toBeCloseTo(9.2);
    expect(r.statsAfter.VEL).toBe(9);
    expect(r.statsBefore.VEL).toBe(8);
  });

  it('PV e PE são restaurados ao subir', () => {
    const hurt = { ...makeChar(), hp: 1, pe: 0 };
    const r = gainXp(hurt, 150, cls('brigador'), prog);
    expect(r.character.hp).toBe(40 + 9 * 8 + 2 * 12); // RES 9,2 → 9
    expect(r.character.pe).toBeGreaterThan(0);
  });

  it('PV não é restaurado sem subir de LV', () => {
    const hurt = { ...makeChar(), hp: 1 };
    expect(gainXp(hurt, 10, cls('brigador'), prog).character.hp).toBe(1);
  });

  it('para no LV 99 e o XP passa a contar Níveis de Laço (+1 ponto cada)', () => {
    const at99 = gainXp(makeChar(), totalXpForLevel(prog.xpCurve, 99), cls('brigador'), prog);
    expect(at99.character.level).toBe(99);
    expect(at99.character.bondLevel).toBe(0);
    const points = at99.character.freePoints;

    const r = gainXp(at99.character, 100000 + 102000 + 5, cls('brigador'), prog);
    expect(r.character.level).toBe(99);
    expect(r.character.bondLevel).toBe(2);
    expect(r.character.xp).toBe(5);
    expect(r.bondLevelsGained).toBe(2);
    expect(r.character.freePoints).toBe(points + 2);
    expect(xpProgress(prog, 99, 2, 5)).toMatchObject({ isBond: true, needed: 104040 });
  });

  it('NL aumenta os atributos exibidos', () => {
    const at99 = gainXp(makeChar(), totalXpForLevel(prog.xpCurve, 99), cls('brigador'), prog);
    const nl20 = { ...at99.character, bondLevel: 20 }; // +10%
    const base = primaryStats(at99.character, prog);
    const boosted = primaryStats(nl20, prog);
    expect(boosted.FOR).toBe(Math.floor(at99.character.baseStats.FOR * 1.1));
    expect(boosted.FOR).toBeGreaterThan(base.FOR);
  });

  it('rejeita XP negativo', () => {
    expect(() => gainXp(makeChar(), -1, cls('brigador'), prog)).toThrow(RangeError);
  });
});
