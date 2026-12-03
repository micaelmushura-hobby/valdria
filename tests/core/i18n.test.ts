import { describe, expect, it, vi } from 'vitest';
import { createTranslator, initI18n, t } from '../../src/core/i18n';
import ptBR from '../../src/data/i18n/pt-BR.json';

const dict = {
  menu: { start: 'Começar', hello: 'Olá, {name}! Você tem {n} pontos.' },
  hero: { title: { m: 'o pescador', f: 'a pescadora' } },
};

describe('i18n', () => {
  it('busca chaves aninhadas', () => {
    const tr = createTranslator(dict);
    expect(tr('menu.start')).toBe('Começar');
  });

  it('interpola parâmetros e preserva os ausentes', () => {
    const tr = createTranslator(dict);
    expect(tr('menu.hello', { name: 'Cauã', n: 3 })).toBe('Olá, Cauã! Você tem 3 pontos.');
    expect(tr('menu.hello', { name: 'Luana' })).toBe('Olá, Luana! Você tem {n} pontos.');
  });

  it('escolhe a variante de gênero (padrão m)', () => {
    const tr = createTranslator(dict);
    expect(tr('hero.title')).toBe('o pescador');
    expect(tr('hero.title', undefined, 'f')).toBe('a pescadora');
  });

  it('chave ausente devolve a própria chave e avisa', () => {
    const onMissing = vi.fn();
    const tr = createTranslator(dict, onMissing);
    expect(tr('menu.nada')).toBe('menu.nada');
    expect(tr('menu')).toBe('menu'); // nó intermediário não é texto
    expect(onMissing).toHaveBeenCalledWith('menu.nada');
    expect(tr.has('menu.start')).toBe(true);
    expect(tr.has('menu.nada')).toBe(false);
  });

  it('t() usa o dicionário ativo', () => {
    initI18n(dict);
    expect(t('menu.start')).toBe('Começar');
  });

  it('pt-BR.json tem as chaves usadas pela tela de título', () => {
    const tr = createTranslator(ptBR);
    for (const key of [
      'game.name',
      'game.subtitle',
      'title.newGame',
      'title.continue',
      'title.saveNotice',
      'title.import',
      'create.genderM',
      'save.error.invalid',
      'title.version',
      'boot.loading',
      'boot.dataError',
      'ui.rotateDevice',
    ]) {
      expect(tr.has(key), key).toBe(true);
    }
  });
});
