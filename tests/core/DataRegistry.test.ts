import { afterEach, describe, expect, it } from 'vitest';
import {
  BUNDLED_FILES,
  Data,
  DataValidationError,
  initData,
  resetData,
} from '../../src/core/DataRegistry';

afterEach(() => resetData());

describe('DataRegistry', () => {
  it('falha com mensagem clara se lido antes de initData()', () => {
    expect(() => Data.classes()).toThrow(/initData/);
  });

  it('carrega e valida os dados embutidos', () => {
    initData({ validate: true });
    expect(Data.classes().map((c) => c.id)).toEqual(['brigador', 'corredor', 'tecelao']);
    expect(Data.classById('corredor').commandBonus).toBe(1);
    expect(Data.artById('remada').sequence).toEqual(['R', 'R', 'U']);
    expect(Data.artsByClass('tecelao').length).toBeGreaterThan(0);
    expect(Data.progression().maxLevel).toBe(99);
  });

  it('a classe secreta só aparece com includeSecret', () => {
    initData({ validate: true });
    expect(Data.classes().some((c) => c.secret)).toBe(false);
    expect(Data.classes({ includeSecret: true }).some((c) => c.id === 'faroleiro')).toBe(true);
  });

  it('lança DataValidationError com a lista de problemas', () => {
    const broken = structuredClone(BUNDLED_FILES) as Record<string, unknown>;
    (broken['classes.json'] as { classes: { color: string }[] }).classes[0]!.color = 'laranja';
    try {
      initData({ files: broken, validate: true });
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(DataValidationError);
      expect((err as DataValidationError).issues[0]?.path).toBe('.classes[0].color');
    }
  });

  it('ids desconhecidos lançam erro', () => {
    initData({ validate: false });
    expect(() => Data.classById('pirata')).toThrow(/pirata/);
    expect(() => Data.artById('voadora')).toThrow(/voadora/);
  });
});
