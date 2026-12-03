import { describe, expect, it } from 'vitest';
import world from '../../src/data/world.json';
import {
  advanceClock,
  advanceTo,
  formatClock,
  gameMinutesPerRealSecond,
  isNight,
  tintAt,
} from '../../src/systems/time/clock';

describe('relógio', () => {
  it('24 minutos reais por dia = 1 minuto de jogo por segundo', () => {
    expect(gameMinutesPerRealSecond(24)).toBe(1);
  });

  it('avança e vira o dia', () => {
    expect(advanceClock({ day: 1, minute: 1430 }, 20)).toEqual({ day: 2, minute: 10 });
    expect(advanceClock({ day: 3, minute: 0 }, 1440 * 2 + 5)).toEqual({ day: 5, minute: 5 });
  });

  it('dormir até um horário vai para a próxima ocorrência', () => {
    expect(advanceTo({ day: 1, minute: 1200 }, 360)).toEqual({ day: 2, minute: 360 });
    expect(advanceTo({ day: 1, minute: 300 }, 360)).toEqual({ day: 1, minute: 360 });
    expect(advanceTo({ day: 1, minute: 360 }, 360)).toEqual({ day: 2, minute: 360 });
  });

  it('noite que cruza a meia-noite', () => {
    expect(isNight(1200, 1140, 300)).toBe(true);
    expect(isNight(100, 1140, 300)).toBe(true);
    expect(isNight(300, 1140, 300)).toBe(false);
    expect(isNight(720, 1140, 300)).toBe(false);
  });

  it('formata HH:MM', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(605)).toBe('10:05');
  });

  it('luz: dia claro, noite escura e interpolação entre quadros', () => {
    const keys = world.dayNight.tint;
    expect(tintAt(720, keys).alpha).toBe(0);
    expect(tintAt(0, keys).alpha).toBeGreaterThan(0.4);
    const mid = tintAt(150, keys);
    expect(mid.alpha).toBeCloseTo(0.575, 5);
    expect(tintAt(1439, keys).color).toBe(0x141c4a);
  });
});
