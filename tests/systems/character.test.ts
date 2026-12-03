import { describe, expect, it } from 'vitest';
import { availableClasses, sanitizeName, startingArts } from '../../src/systems/character/create';
import { characterStats } from '../../src/systems/stats/derived';
import { arts, classes, cls, makeChar, newGame, prog } from '../helpers';

describe('classes na criação de personagem', () => {
  it('Faroleiro NÃO aparece sem o desbloqueio', () => {
    const ids = availableClasses(classes, []).map((c) => c.id);
    expect(ids).toEqual(['brigador', 'corredor', 'tecelao']);
    expect(ids).not.toContain('faroleiro');
  });

  it('desbloqueios que não são o do Faroleiro não o revelam', () => {
    expect(availableClasses(classes, ['outra']).map((c) => c.id)).not.toContain('faroleiro');
  });

  it('Faroleiro aparece depois de meta.unlockedClasses conter "faroleiro"', () => {
    expect(availableClasses(classes, ['faroleiro']).map((c) => c.id)).toContain('faroleiro');
  });
});

describe('sanitizeName', () => {
  it('limpa espaços e usa o padrão quando vazio', () => {
    expect(sanitizeName('  Jó   da  Silva ', 'f', newGame)).toBe('Jó da Silva');
    expect(sanitizeName('   ', 'm', newGame)).toBe('Cauã');
    expect(sanitizeName('', 'f', newGame)).toBe('Luana');
  });

  it('corta no tamanho máximo sem quebrar acentos', () => {
    const name = sanitizeName('ÁÉÍÓÚáéíóúçãõ', 'm', newGame);
    expect(Array.from(name)).toHaveLength(newGame.nameMaxLength);
  });

  it('remove caracteres de controle', () => {
    expect(sanitizeName('Ti\u0000to\n', 'm', newGame)).toBe('Tito');
  });
});

describe('createCharacter', () => {
  it('nasce no LV 1 com PV/PE cheios e as Artes de LV 1 da classe', () => {
    const c = makeChar('brigador');
    const { derived } = characterStats(c, cls('brigador'), prog);
    expect(c.level).toBe(1);
    expect(c.hp).toBe(derived.hpMax);
    expect(c.pe).toBe(derived.peMax);
    expect(c.arts).toEqual(['remada']);
    expect(c.ecoSlots).toHaveLength(3);
    expect(c.freePoints).toBe(0);
  });

  it('Faroleiro tem 2 espaços de Eco', () => {
    expect(makeChar('faroleiro').ecoSlots).toHaveLength(2);
  });

  it('Artes iniciais nunca incluem Supremas nem easter eggs', () => {
    for (const c of classes) {
      for (const id of startingArts(c.id, arts)) {
        const art = arts.find((a) => a.id === id);
        expect(art?.supreme).not.toBe(true);
        expect(art?.hidden).not.toBe(true);
      }
    }
  });

  it('pode nascer num LV maior (amigos que entram depois)', () => {
    const c = makeChar('corredor', 5);
    expect(c.level).toBe(5);
    expect(c.xp).toBe(0);
    expect(c.freePoints).toBe(12);
  });
});
