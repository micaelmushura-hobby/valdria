/** Formatação de números e textos para a interface (pura, testável). */
import type { ClassDef } from '../schemas/classes';
import type { Gender } from '../systems/character/create';

/** "1:05:09" ou "12:03" (h:mm:ss / m:ss). */
export function formatPlayTime(totalSec: number): string {
  const s = Math.floor(totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

/** Número no padrão brasileiro: 1.234 / 12,5. */
export function formatNumber(n: number, decimals = 0): string {
  return n.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function className(cls: Pick<ClassDef, 'name'>, gender: Gender): string {
  return cls.name[gender];
}

/** "LV 12" ou "LV 99 ✦ NL 37" (docs/03 §3). */
export function formatLevel(level: number, bondLevel: number, maxLevel: number): string {
  return level >= maxLevel && bondLevel > 0 ? `LV ${level} ✦ NL ${bondLevel}` : `LV ${level}`;
}

/** Data/hora curta: "03/12 14:20". */
export function formatSavedAt(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
