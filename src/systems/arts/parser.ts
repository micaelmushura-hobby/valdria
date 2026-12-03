/**
 * Parser de sequências de setas (docs/04 §4): da esquerda para a direita, em
 * cada posição usa a Arte MAIS LONGA que casa ali; setas que sobram viram
 * golpes simples. Puro e determinístico.
 */
import type { ArrowCode, ArtDef } from '../../schemas/arts';
import type { Facing } from '../world/grid';

export const ARROW_OF: Readonly<Record<Facing, ArrowCode>> = {
  left: 'L',
  right: 'R',
  up: 'U',
  down: 'D',
};

export type Segment =
  { kind: 'hit'; arrow: ArrowCode } | { kind: 'art'; art: ArtDef; arrows: readonly ArrowCode[] };

export interface ArtsContext {
  /** Artes da classe (todas, inclusive não descobertas). */
  classArts: readonly ArtDef[];
  /** Ids das Artes que o personagem já conhece. */
  known: ReadonlySet<string>;
  level: number;
  impetusFull: boolean;
}

/** A Suprema está liberada para este personagem? (protagonista: por LV). */
export function supremeUnlocked(art: ArtDef, level: number): boolean {
  return art.supreme === true && level >= (art.unlock?.level ?? Infinity);
}

/**
 * Artes que podem sair numa sequência agora: as conhecidas e as que o LV já
 * permite descobrir. Supremas só com Ímpeto cheio e liberadas.
 */
export function usableArts(ctx: ArtsContext): ArtDef[] {
  return ctx.classArts.filter((art) => {
    if (art.supreme) return ctx.impetusFull && supremeUnlocked(art, ctx.level);
    return ctx.known.has(art.id) || ctx.level >= art.learnLevel;
  });
}

function matchesAt(arrows: readonly ArrowCode[], i: number, seq: readonly ArrowCode[]): boolean {
  if (i + seq.length > arrows.length) return false;
  return seq.every((a, k) => arrows[i + k] === a);
}

export function parseSequence(arrows: readonly ArrowCode[], usable: readonly ArtDef[]): Segment[] {
  // Mais longa primeiro; empate: a ordem do arts.json decide (estável).
  const byLength = [...usable].sort((a, b) => b.sequence.length - a.sequence.length);
  const out: Segment[] = [];
  let i = 0;
  while (i < arrows.length) {
    const art = byLength.find((a) => matchesAt(arrows, i, a.sequence));
    if (art) {
      out.push({ kind: 'art', art, arrows: arrows.slice(i, i + art.sequence.length) });
      i += art.sequence.length;
    } else {
      out.push({ kind: 'hit', arrow: arrows[i] as ArrowCode });
      i += 1;
    }
  }
  return out;
}

/** Artes da sequência que o personagem ainda não conhecia (= "Nova Arte!"). */
export function newlyDiscovered(
  segments: readonly Segment[],
  known: ReadonlySet<string>,
): ArtDef[] {
  const seen = new Set<string>();
  const out: ArtDef[] = [];
  for (const s of segments) {
    if (s.kind === 'art' && !known.has(s.art.id) && !seen.has(s.art.id)) {
      seen.add(s.art.id);
      out.push(s.art);
    }
  }
  return out;
}

/**
 * Espaços na barra de setas: os comandos normais; com Ímpeto cheio, cresce até
 * caber a maior Suprema liberada.
 */
export function inputSlots(commands: number, ctx: ArtsContext): number {
  if (!ctx.impetusFull) return commands;
  const supremes = ctx.classArts.filter((a) => supremeUnlocked(a, ctx.level));
  return Math.max(commands, ...supremes.map((a) => a.sequence.length));
}
