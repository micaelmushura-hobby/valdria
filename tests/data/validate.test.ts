import { describe, expect, it } from 'vitest';
import { BUNDLED_FILES } from '../../src/core/DataRegistry';
import { validateGameData, type DataIssue } from '../../src/schemas';

/** Cópia profunda dos arquivos reais para poder estragar em cada teste. */
function files(): Record<string, unknown> {
  return structuredClone(BUNDLED_FILES);
}
type AnyRecord = Record<string, unknown>;
const arts = (f: Record<string, unknown>) => (f['arts.json'] as { arts: AnyRecord[] }).arts;
const classes = (f: Record<string, unknown>) =>
  (f['classes.json'] as { classes: AnyRecord[] }).classes;

const messages = (issues: DataIssue[]) => issues.map((i) => `${i.file}${i.path}: ${i.message}`);

describe('validação dos dados', () => {
  it('os JSON reais de src/data são válidos', () => {
    expect(messages(validateGameData(BUNDLED_FILES))).toEqual([]);
  });

  it('detecta seta inválida', () => {
    const f = files();
    arts(f)[0]!.sequence = ['R', 'X'];
    expect(messages(validateGameData(f)).join('\n')).toMatch(
      /arts\.json\.arts\[0\]\.sequence\[1\]/,
    );
  });

  it('detecta efeito desconhecido', () => {
    const f = files();
    arts(f)[0]!.effects = [{ type: 'explodir' }];
    expect(validateGameData(f)).not.toEqual([]);
  });

  it('detecta classId inexistente', () => {
    const f = files();
    arts(f)[0]!.classId = 'pirata';
    expect(messages(validateGameData(f)).join('\n')).toMatch(/classId "pirata" não existe/);
  });

  it('detecta Arte que não cabe nos comandos do LV', () => {
    const f = files();
    // Remada (Brigador, LV 1, 3 comandos) com 5 setas.
    arts(f)[0]!.sequence = ['R', 'R', 'U', 'D', 'L'];
    expect(messages(validateGameData(f)).join('\n')).toMatch(/não cabe nos 3 comandos/);
  });

  it('detecta id duplicado e sequência repetida na mesma classe', () => {
    const f = files();
    const list = arts(f);
    list.push({ ...list[0]!, id: list[0]!.id });
    const text = messages(validateGameData(f)).join('\n');
    expect(text).toMatch(/id duplicado/);
    expect(text).toMatch(/sequência RRU repetida/);
  });

  it('Arte Suprema sem unlock é rejeitada', () => {
    const f = files();
    const supreme = arts(f).find((a) => a.supreme === true)!;
    delete supreme.unlock;
    expect(validateGameData(f)).not.toEqual([]);
  });

  it('classe secreta sem unlockFlag é rejeitada', () => {
    const f = files();
    const secret = classes(f).find((c) => c.secret === true)!;
    delete secret.unlockFlag;
    expect(messages(validateGameData(f)).join('\n')).toMatch(/unlockFlag/);
  });

  it('atributo faltando na classe é rejeitado', () => {
    const f = files();
    delete (classes(f)[0]!.baseStats as Record<string, number>).ESP;
    expect(messages(validateGameData(f)).join('\n')).toMatch(/baseStats\.ESP/);
  });

  it('chances de raridade precisam somar 1', () => {
    const f = files();
    (f['progression.json'] as { lootRarityChances: { comum: number } }).lootRarityChances.comum =
      0.9;
    expect(messages(validateGameData(f)).join('\n')).toMatch(/somar 1/);
  });

  it('arquivo sem schema e arquivo obrigatório ausente são erros', () => {
    const f = files();
    f['inimigos.json'] = {};
    delete f['arts.json'];
    const text = messages(validateGameData(f)).join('\n');
    expect(text).toMatch(/inimigos\.json: arquivo sem schema/);
    expect(text).toMatch(/arts\.json: arquivo obrigatório ausente/);
  });

  it('i18n aceita texto e variantes de gênero, rejeita números', () => {
    const f = files();
    f['i18n/pt-BR.json'] = { a: 'x', b: { m: 'o', f: 'a' }, c: { d: 'y' } };
    expect(validateGameData(f)).toEqual([]);
    f['i18n/pt-BR.json'] = { a: 3 };
    expect(validateGameData(f)).not.toEqual([]);
  });
});

describe('validação do mundo', () => {
  type Dlg = { dialogues: Record<string, { nodes: Record<string, AnyRecord> }> };
  const dlg = (f: Record<string, unknown>) => f['dialogues/vila_mare.json'] as Dlg;

  it('pega ligação quebrada, quem fala desconhecido e NPC sem diálogo', () => {
    const f = files();
    const zeca = dlg(f).dialogues.zeca;
    if (zeca?.nodes.yes) zeca.nodes.yes.next = 'nao_existe';
    if (zeca?.nodes.no) zeca.nodes.no.speaker = 'fantasma';
    const npcs = (f['npcs.json'] as { npcs: AnyRecord[] }).npcs;
    if (npcs[0]) npcs[0].dialogue = 'sumiu';
    const msgs = messages(validateGameData(f)).join('\n');
    expect(msgs).toMatch(/ligação quebrada: yes → nao_existe/);
    expect(msgs).toMatch(/fantasma/);
    expect(msgs).toMatch(/diálogo "sumiu" não existe/);
  });

  it('mapa inicial precisa ser da região inicial', () => {
    const f = files();
    (f['newgame.json'] as { startLocation: AnyRecord }).startLocation.mapId = 'outro_mapa';
    expect(messages(validateGameData(f)).join('\n')).toMatch(/não é da região/);
  });
});
