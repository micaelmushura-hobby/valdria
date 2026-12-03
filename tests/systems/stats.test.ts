import { describe, expect, it } from 'vitest';
import {
  addPendingPoint,
  commitAllocation,
  remainingPoints,
  removePendingPoint,
  resetAllocation,
} from '../../src/systems/stats/allocation';
import { characterStats, derivedStats, emptyStats } from '../../src/systems/stats/derived';
import { cls, makeChar, prog } from '../helpers';

describe('derivados (docs/03 §2)', () => {
  it('Brigador LV 1', () => {
    const { stats, derived } = characterStats(makeChar('brigador'), cls('brigador'), prog);
    expect(stats).toEqual({ FOR: 8, RES: 8, DES: 4, VEL: 4, FOC: 3, ESP: 5 });
    expect(derived.hpMax).toBe(40 + 8 * 8 + 1 * 12); // 116
    expect(derived.peMax).toBe(10 + 3 * 3 + 1); // 20
    expect(derived.atk).toBe(16);
    expect(derived.def).toBe(12);
    expect(derived.ecoAtk).toBe(6);
    expect(derived.ecoDef).toBe(7.5);
    expect(derived.crit).toBeCloseTo(3.6);
    expect(derived.evasion).toBeCloseTo(2.4);
    expect(derived.accuracy).toBeCloseTo(90.4);
    expect(derived.commands).toBe(3);
    expect(derived.impetusGainMult).toBeCloseTo(1.05);
  });

  it('bônus de classe: Corredor +1 comando e +7% crítico; Tecelão -1 comando', () => {
    const corredor = characterStats(makeChar('corredor'), cls('corredor'), prog).derived;
    expect(corredor.commands).toBe(4);
    expect(corredor.crit).toBeCloseTo(3 + 8 * 0.15 + 7);
    expect(characterStats(makeChar('tecelao'), cls('tecelao'), prog).derived.commands).toBe(2);
  });

  it('respeita os tetos de crítico, esquiva e precisão', () => {
    const huge = { FOR: 0, RES: 0, DES: 999, VEL: 999, FOC: 0, ESP: 0 };
    const d = derivedStats(huge, 1, cls('corredor'), prog);
    expect(d.crit).toBe(40);
    expect(d.evasion).toBe(25);
    expect(d.accuracy).toBe(100);
    expect(d.commands).toBe(9);
  });
});

describe('distribuição de pontos', () => {
  const withPoints = { ...makeChar('brigador'), freePoints: 3 };

  it('não deixa gastar mais que os pontos livres', () => {
    let p = emptyStats();
    for (let i = 0; i < 5; i++) p = addPendingPoint(withPoints, p, 'RES');
    expect(p.RES).toBe(3);
    expect(remainingPoints(withPoints, p)).toBe(0);
  });

  it('remover não fica negativo', () => {
    let p = addPendingPoint(withPoints, emptyStats(), 'FOR');
    p = removePendingPoint(p, 'FOR');
    p = removePendingPoint(p, 'FOR');
    expect(p.FOR).toBe(0);
  });

  it('confirmar grava, desconta pontos e sobe PV junto com o máximo', () => {
    const pending = { ...emptyStats(), RES: 2, DES: 1 };
    const next = commitAllocation(withPoints, pending, cls('brigador'), prog);
    expect(next.allocated).toMatchObject({ RES: 2, DES: 1 });
    expect(next.freePoints).toBe(0);
    const { stats, derived } = characterStats(next, cls('brigador'), prog);
    expect(stats.RES).toBe(10);
    expect(derived.hpMax).toBe(116 + 16);
    expect(next.hp).toBe(derived.hpMax);
    // O original não muda (função pura).
    expect(withPoints.allocated.RES).toBe(0);
  });

  it('confirmar sem nada pendente não muda nada', () => {
    expect(commitAllocation(withPoints, emptyStats(), cls('brigador'), prog)).toBe(withPoints);
  });

  it('distribuição inválida lança erro', () => {
    expect(() =>
      commitAllocation(withPoints, { ...emptyStats(), FOR: 4 }, cls('brigador'), prog),
    ).toThrow(RangeError);
  });

  it('resetar devolve os pontos e ajusta PV ao novo máximo', () => {
    const spent = commitAllocation(withPoints, { ...emptyStats(), RES: 3 }, cls('brigador'), prog);
    const reset = resetAllocation(spent, cls('brigador'), prog);
    expect(reset.freePoints).toBe(3);
    expect(reset.allocated).toEqual(emptyStats());
    expect(reset.hp).toBe(116);
  });
});
