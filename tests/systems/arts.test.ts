import { describe, expect, it } from 'vitest';
import type { ArrowCode, ArtDef } from '../../src/schemas/arts';
import {
  inputSlots,
  newlyDiscovered,
  parseSequence,
  usableArts,
  type ArtsContext,
} from '../../src/systems/arts/parser';
import { arts } from '../helpers';

const seq = (s: string) => s.split('') as ArrowCode[];
const byClass = (id: string) => arts.filter((a) => a.classId === id);
const fake = (id: string, sequence: string, extra: Partial<ArtDef> = {}): ArtDef => ({
  id,
  classId: 'x',
  name: id,
  sequence: seq(sequence),
  learnLevel: 1,
  mult: 1.5,
  effects: [],
  ...extra,
});
/** Resumo legível: Arte → [id], seta solta → letra. */
const show = (arrows: string, usable: ArtDef[]) =>
  parseSequence(seq(arrows), usable)
    .map((s) => (s.kind === 'art' ? `[${s.art.id}]` : s.arrow))
    .join(' ');

describe('parser de Artes', () => {
  it('sem Artes, cada seta é um golpe', () => {
    expect(show('LRUD', [])).toBe('L R U D');
    expect(parseSequence([], [fake('a', 'LR')])).toEqual([]);
  });

  it('acha a Arte no começo, no meio e no fim', () => {
    const a = [fake('a', 'RRU')];
    expect(show('RRU', a)).toBe('[a]');
    expect(show('LRRUD', a)).toBe('L [a] D');
    expect(show('DDRRU', a)).toBe('D D [a]');
  });

  it('a mais longa vence quando duas começam no mesmo lugar', () => {
    const list = [fake('curta', 'LR'), fake('longa', 'LRU')];
    expect(show('LRU', list)).toBe('[longa]');
    expect(show('LRD', list)).toBe('[curta] D');
  });

  it('é guloso da esquerda para a direita (não volta atrás)', () => {
    // "RRU" consome o R que "RU..." usaria: vence quem começa antes.
    const list = [fake('a', 'RRU'), fake('b', 'RUDD')];
    expect(show('RRUDD', list)).toBe('[a] D D');
  });

  it('a mesma Arte duas vezes e duas Artes diferentes em sequência', () => {
    const list = [fake('a', 'LR'), fake('b', 'UD')];
    expect(show('LRLR', list)).toBe('[a] [a]');
    expect(show('LRUDL', list)).toBe('[a] [b] L');
  });

  it('empate de tamanho: vale a ordem do arts.json', () => {
    const list = [fake('primeira', 'LR'), fake('segunda', 'LR')];
    expect(show('LR', list)).toBe('[primeira]');
  });

  it('sequência maior que a Arte só casa se bater inteira', () => {
    expect(show('RR', [fake('a', 'RRU')])).toBe('R R');
  });

  it('Artes reais do Brigador: Remada e Âncora', () => {
    const usable = usableArts({
      classArts: byClass('brigador'),
      known: new Set(['remada']),
      level: 5,
      impetusFull: false,
    });
    expect(show('RRU', usable)).toBe('[remada]');
    expect(show('DUU', usable)).toBe('[ancora]');
    expect(show('DRRU', usable)).toBe('D [remada]');
  });

  it('Artes do Tecelão: Arremate (UL) não some dentro de Ponto Cruz (LR)', () => {
    const usable = usableArts({
      classArts: byClass('tecelao'),
      known: new Set(),
      level: 3,
      impetusFull: false,
    });
    expect(show('ULR', usable)).toBe('[arremate] R');
    expect(show('LRUL', usable)).toBe('[ponto_cruz] [arremate]');
  });
});

describe('quais Artes podem sair', () => {
  const base: ArtsContext = {
    classArts: byClass('brigador'),
    known: new Set(),
    level: 1,
    impetusFull: false,
  };

  it('LV baixo não descobre Arte de LV alto', () => {
    const ids = usableArts(base).map((a) => a.id);
    expect(ids).toEqual(['remada']);
    expect(show('DUU', usableArts(base))).toBe('D U U');
  });

  it('Arte já conhecida vale mesmo se o LV caísse abaixo (não acontece, mas é seguro)', () => {
    const ids = usableArts({ ...base, known: new Set(['ancora']) }).map((a) => a.id);
    expect(ids).toContain('ancora');
  });

  it('Suprema só com Ímpeto cheio e liberada pelo LV', () => {
    const at30 = { ...base, level: 30 };
    expect(usableArts(at30).some((a) => a.supreme)).toBe(false);
    expect(usableArts({ ...at30, impetusFull: true }).some((a) => a.id === 'carga_do_porto')).toBe(
      true,
    );
    expect(usableArts({ ...base, level: 29, impetusFull: true }).some((a) => a.supreme)).toBe(
      false,
    );
  });

  it('descoberta: Artes da sequência que não eram conhecidas, sem repetir', () => {
    const usable = usableArts({ ...base, level: 5 });
    const segs = parseSequence(seq('RRUDUU'), usable);
    expect(newlyDiscovered(segs, new Set(['remada'])).map((a) => a.id)).toEqual(['ancora']);
    const twice = parseSequence(seq('DUUDUU'), usable);
    expect(newlyDiscovered(twice, new Set()).map((a) => a.id)).toEqual(['ancora']);
  });

  it('espaços da barra crescem com Ímpeto cheio até caber a Suprema', () => {
    expect(inputSlots(4, { ...base, level: 30 })).toBe(4);
    expect(inputSlots(4, { ...base, level: 30, impetusFull: true })).toBe(7);
    expect(inputSlots(9, { ...base, level: 30, impetusFull: true })).toBe(9);
    expect(inputSlots(3, { ...base, level: 1, impetusFull: true })).toBe(3);
  });
});
