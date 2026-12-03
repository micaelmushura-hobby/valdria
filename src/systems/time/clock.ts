/**
 * Relógio do jogo (dia + minuto do dia) e luz do dia/noite. Puro.
 * Velocidade vem de progression.clock.realMinutesPerGameDay.
 */
import type { TintKey } from '../../schemas/world';

export const MINUTES_PER_DAY = 1440;

export interface Clock {
  day: number;
  /** 0..1439 */
  minute: number;
}

/** Minutos de jogo por segundo real. Ex.: 24 min reais por dia → 1 min/s. */
export function gameMinutesPerRealSecond(realMinutesPerGameDay: number): number {
  return MINUTES_PER_DAY / (realMinutesPerGameDay * 60);
}

/** Avança `minutes` (inteiros, ≥ 0), virando o dia quando passa da meia-noite. */
export function advanceClock(clock: Clock, minutes: number): Clock {
  const total = clock.minute + Math.max(0, Math.floor(minutes));
  return {
    day: clock.day + Math.floor(total / MINUTES_PER_DAY),
    minute: total % MINUTES_PER_DAY,
  };
}

/** Próxima vez que o relógio marca `targetMinute` (sempre no futuro). */
export function advanceTo(clock: Clock, targetMinute: number): Clock {
  let delta = (targetMinute - clock.minute + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  if (delta === 0) delta = MINUTES_PER_DAY;
  return advanceClock(clock, delta);
}

/** Noite = [start, end), podendo cruzar a meia-noite (ex.: 19:00 → 05:00). */
export function isNight(minute: number, start: number, end: number): boolean {
  return start <= end ? minute >= start && minute < end : minute >= start || minute < end;
}

export function formatClock(minute: number): string {
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Cor (0xRRGGBB) e opacidade da luz no minuto dado, interpolando os quadros-chave. */
export function tintAt(minute: number, keys: readonly TintKey[]): { color: number; alpha: number } {
  const first = keys[0];
  if (!first) return { color: 0xffffff, alpha: 0 };
  let a = first;
  let b = first;
  for (const k of keys) {
    if (k.minute <= minute) a = k;
    if (k.minute >= minute) {
      b = k;
      break;
    }
    b = k;
  }
  const span = b.minute - a.minute;
  const f = span > 0 ? (minute - a.minute) / span : 0;
  const ca = hexToRgb(a.color);
  const cb = hexToRgb(b.color);
  const mix = (i: 0 | 1 | 2) => Math.round(ca[i] + (cb[i] - ca[i]) * f);
  return {
    color: (mix(0) << 16) | (mix(1) << 8) | mix(2),
    alpha: a.alpha + (b.alpha - a.alpha) * f,
  };
}
