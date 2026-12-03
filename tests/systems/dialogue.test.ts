import { describe, expect, it } from 'vitest';
import dialoguesJson from '../../src/data/dialogues/vila_mare.json';
import type { DialogueDef, FlagValue } from '../../src/schemas/dialogue';
import { DialogueRunner, evaluate, type DialogueContext } from '../../src/systems/dialogue/runner';

const dialogues = dialoguesJson.dialogues as unknown as Record<string, DialogueDef>;
const ctx = (over: Partial<DialogueContext> = {}): DialogueContext => ({
  flags: {},
  isNight: false,
  gender: 'm',
  playerName: 'Cauã',
  ...over,
});

/** Roda até o fim, escolhendo sempre `choice`; devolve os textos e as flags. */
function play(id: string, c: DialogueContext, choice = 0) {
  const flags: Record<string, FlagValue> = { ...c.flags };
  const runner = new DialogueRunner(dialogues[id] as DialogueDef, c, (ch) =>
    Object.assign(flags, ch),
  );
  const texts: string[] = [];
  for (let v = runner.view, i = 0; v.kind !== 'end' && i < 50; i++) {
    texts.push(v.text);
    v = v.kind === 'choice' ? runner.advance(choice) : runner.advance();
  }
  return { texts, flags };
}

describe('condições', () => {
  it('flag, eq/ne/gte/lt, all/any/not e hora', () => {
    const c = ctx({ flags: { a: 'sim', n: 3, off: false }, isNight: true });
    expect(evaluate({ flag: 'a', eq: 'sim' }, c)).toBe(true);
    expect(evaluate({ flag: 'a', ne: 'sim' }, c)).toBe(false);
    expect(evaluate({ flag: 'x', ne: 'sim' }, c)).toBe(true);
    expect(evaluate({ flag: 'n', gte: 3 }, c)).toBe(true);
    expect(evaluate({ flag: 'n', lt: 3 }, c)).toBe(false);
    expect(evaluate({ flag: 'off' }, c)).toBe(false);
    expect(evaluate({ all: [{ flag: 'a' }, { time: 'night' }] }, c)).toBe(true);
    expect(evaluate({ any: [{ flag: 'off' }, { time: 'day' }] }, c)).toBe(false);
    expect(evaluate({ not: { flag: 'missing' } }, c)).toBe(true);
  });
});

describe('diálogos da Vila Maré', () => {
  it('a escolha do Zeca muda a flag e a fala da Lurdes e da avó reagem', () => {
    const before = play('lurdes', ctx()).texts.join(' ');
    const yes = play('zeca', ctx(), 0);
    expect(yes.flags['vila.zeca_rede']).toBe('sim');
    const no = play('zeca', ctx(), 1);
    expect(no.flags['vila.zeca_rede']).toBe('nao');

    const lurdesYes = play('lurdes', ctx({ flags: yes.flags })).texts.join(' ');
    const lurdesNo = play('lurdes', ctx({ flags: no.flags })).texts.join(' ');
    expect(new Set([before, lurdesYes, lurdesNo]).size).toBe(3);
    expect(play('celeste', ctx({ flags: yes.flags })).texts.join(' ')).toMatch(/mão boa/);
  });

  it('o Zeca pode mudar de ideia depois de recusar', () => {
    const changed = play('zeca', ctx({ flags: { 'vila.zeca_rede': 'nao' } }), 0);
    expect(changed.flags['vila.zeca_rede']).toBe('sim');
  });

  it('texto por gênero e {player}', () => {
    expect(play('celeste', ctx({ gender: 'f' })).texts[0]).toMatch(/minha filha/);
    expect(play('zeca', ctx({ playerName: 'Luana' })).texts[0]).toContain('Luana');
  });

  it('a avó fala diferente de noite', () => {
    expect(play('celeste', ctx({ isNight: true })).texts[0]).toMatch(/tarde/);
  });

  it('um ramo sem saída termina o diálogo', () => {
    const def: DialogueDef = {
      start: 'b',
      nodes: {
        b: { type: 'branch', cases: [{ if: { flag: 'x' }, next: 'l' }] },
        l: { type: 'line', speaker: 'narrator', text: 'oi' },
      },
    };
    expect(new DialogueRunner(def, ctx()).view).toEqual({ kind: 'end' });
  });
});
