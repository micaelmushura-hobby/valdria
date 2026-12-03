import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/core/Rng';
import { facingToward, opposite, stepFrom } from '../../src/systems/world/grid';
import { wanderPause, wanderStep } from '../../src/systems/world/npcAi';
import { visibleAt } from '../../src/scenes/world/NpcController';

describe('grid', () => {
  it('passos, oposto e virar para alguém', () => {
    expect(stepFrom(3, 3, 'up')).toEqual({ x: 3, y: 2 });
    expect(opposite('left')).toBe('right');
    expect(facingToward(5, 5, 5, 4)).toBe('up');
    expect(facingToward(5, 5, 8, 6)).toBe('right');
  });
});

describe('passeio dos NPCs', () => {
  it('é determinístico e não sai do raio', () => {
    const run = () => {
      const rng = new Rng('npc');
      let x = 10;
      let y = 10;
      const path: string[] = [];
      for (let i = 0; i < 200; i++) {
        const dir = wanderStep(rng, {
          x,
          y,
          homeX: 10,
          homeY: 10,
          radius: 2,
          canEnter: () => true,
        });
        if (!dir) continue;
        ({ x, y } = stepFrom(x, y, dir));
        expect(Math.abs(x - 10)).toBeLessThanOrEqual(2);
        expect(Math.abs(y - 10)).toBeLessThanOrEqual(2);
        path.push(dir);
      }
      return path.join(',');
    };
    expect(run()).toBe(run());
  });

  it('fica parado quando não há para onde ir', () => {
    const dir = wanderStep(new Rng(1), {
      x: 0,
      y: 0,
      homeX: 0,
      homeY: 0,
      radius: 3,
      canEnter: () => false,
    });
    expect(dir).toBeNull();
  });

  it('pausa dentro do intervalo', () => {
    const rng = new Rng(2);
    for (let i = 0; i < 50; i++) {
      const p = wanderPause(rng, 1000, 2000);
      expect(p).toBeGreaterThanOrEqual(1000);
      expect(p).toBeLessThan(2000);
    }
  });
});

describe('horário dos NPCs', () => {
  it('dia, noite e sempre', () => {
    expect(visibleAt('night', true)).toBe(true);
    expect(visibleAt('night', false)).toBe(false);
    expect(visibleAt('day', true)).toBe(false);
    expect(visibleAt('always', true)).toBe(true);
  });
});
