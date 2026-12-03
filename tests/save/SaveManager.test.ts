import { describe, expect, it } from 'vitest';
import { buildNewGameState } from '../../src/core/GameState';
import { SaveVersionError, V1_DEFAULT_MAP, migrate } from '../../src/core/save/migrations';
import { SaveError, SaveManager, parseSave } from '../../src/core/save/SaveManager';
import { memoryStore } from '../../src/core/save/stores';
import { SAVE_FORMAT, SAVE_VERSION, type GameStateData } from '../../src/schemas/save';
import { gainXp } from '../../src/systems/leveling/levelUp';
import { cls, makeChar, newGame, prog } from '../helpers';

const FIXED_NOW = new Date('2026-12-03T14:20:00Z');

function newState(): GameStateData {
  const hero = gainXp(makeChar('corredor'), 700, cls('corredor'), prog).character;
  return {
    ...buildNewGameState({ protagonist: hero, newGame, seedRoot: 1234, now: FIXED_NOW }),
    playTimeSec: 754.5,
    flags: { 'secret.letter1': true, 'prologue.step': 2 },
  };
}

function setup() {
  const saves = memoryStore();
  const meta = memoryStore();
  return { saves, meta, sm: new SaveManager(saves, meta, () => FIXED_NOW) };
}

describe('SaveManager', () => {
  it('salvar e carregar devolve exatamente o mesmo estado (como recarregar a página)', async () => {
    const { saves, meta, sm } = setup();
    const state = newState();
    await sm.save('slot2', state);
    // Nova instância com os mesmos "bancos": simula recarregar a página.
    const reloaded = new SaveManager(saves, meta);
    expect(await reloaded.load('slot2')).toEqual(state);
  });

  it('slot vazio devolve null', async () => {
    expect(await setup().sm.load('slot1')).toBeNull();
  });

  it('lista os slots com resumo', async () => {
    const { sm } = setup();
    await sm.autosave(newState());
    const list = await sm.list();
    expect(list.map((s) => s.slot)).toEqual(['auto', 'slot1', 'slot2', 'slot3']);
    expect(list[0]).toMatchObject({
      status: 'ok',
      savedAt: FIXED_NOW.toISOString(),
      summary: { name: 'Cauã', classId: 'corredor', level: 3, playTimeSec: 754.5 },
    });
    expect(list[1]?.status).toBe('empty');
    expect(await sm.hasAnySave()).toBe(true);
  });

  it('slot corrompido aparece como tal e não quebra a lista', async () => {
    const { saves, sm } = setup();
    await saves.set('slot1', { lixo: true });
    const list = await sm.list();
    expect(list[1]).toEqual({ slot: 'slot1', status: 'corrupted', error: 'notASave' });
    await expect(sm.load('slot1')).rejects.toBeInstanceOf(SaveError);
  });

  it('não grava estado inválido', async () => {
    const { saves, sm } = setup();
    const bad = { ...newState(), party: { active: ['ninguem'], reserve: [] } };
    await expect(sm.save('slot1', bad)).rejects.toThrow();
    expect(saves.data.has('slot1')).toBe(false);
  });

  it('exportar e importar preserva o estado', () => {
    const { sm } = setup();
    const state = newState();
    const text = sm.exportJson(state);
    expect(JSON.parse(text)).toMatchObject({
      format: SAVE_FORMAT,
      state: { version: SAVE_VERSION },
    });
    expect(sm.importJson(text)).toEqual(state);
  });

  it('importar arquivo que não é save dá erro claro', () => {
    const { sm } = setup();
    expect(() => sm.importJson('não é json')).toThrow(expect.objectContaining({ code: 'notJson' }));
    expect(() => sm.importJson('{"a":1}')).toThrow(expect.objectContaining({ code: 'notASave' }));
  });

  it('save de versão mais nova é recusado', () => {
    const file = { format: SAVE_FORMAT, savedAt: '', state: { ...newState(), version: 99 } };
    expect(() => parseSave(file)).toThrow(expect.objectContaining({ code: 'tooNew' }));
  });

  it('save com dados quebrados é recusado', () => {
    const state = { ...newState(), playTimeSec: -5 };
    const file = { format: SAVE_FORMAT, savedAt: '', state };
    expect(() => parseSave(file)).toThrow(expect.objectContaining({ code: 'invalid' }));
  });

  it('meta: começa vazio e guarda classes desbloqueadas', async () => {
    const { sm } = setup();
    expect((await sm.loadMeta()).unlockedClasses).toEqual([]);
    await sm.unlockClass('faroleiro');
    await sm.unlockClass('faroleiro');
    expect((await sm.loadMeta()).unlockedClasses).toEqual(['faroleiro']);
  });

  it('meta corrompido volta ao vazio em vez de quebrar', async () => {
    const { meta, sm } = setup();
    await meta.set('meta', { version: 1, unlockedClasses: 'faroleiro' });
    expect((await sm.loadMeta()).unlockedClasses).toEqual([]);
  });
});

describe('migrações', () => {
  it('aplica em sequência e atualiza a versão', () => {
    const table = {
      1: (d: Record<string, unknown>) => ({ ...d, gold: 10 }),
      2: (d: Record<string, unknown>) => ({ ...d, conchas: d.gold, gold: undefined }),
    };
    const out = migrate({ version: 1, name: 'x' }, 3, table);
    expect(out).toMatchObject({ version: 3, name: 'x', conchas: 10 });
  });

  it('não altera o objeto original', () => {
    const original = { version: 1 };
    migrate(original, 2, { 1: (d) => ({ ...d, extra: true }) });
    expect(original).toEqual({ version: 1 });
  });

  it('falta de migração ou versão futura lançam SaveVersionError', () => {
    expect(() => migrate({ version: 1 }, 2, {})).toThrow(SaveVersionError);
    expect(() => migrate({ version: 3 }, 2, {})).toThrow(/mais nova/);
  });

  it('parseSave usa a tabela de migrações passada', () => {
    const old = { ...newState(), version: SAVE_VERSION - 1 };
    const file = { format: SAVE_FORMAT, savedAt: 'x', state: old };
    const table = { [SAVE_VERSION - 1]: (d: Record<string, unknown>) => ({ ...d }) };
    expect(parseSave(file, table).state.version).toBe(SAVE_VERSION);
  });

  it('save v1 real (Marco 1, sem mapa) vira v2 e cai no spawn padrão da casa', () => {
    const v2 = newState();
    const { lastRest: _drop, ...withoutRest } = v2;
    void _drop;
    const v1 = {
      ...withoutRest,
      version: 1,
      location: { regionId: 'vila_mare', x: 0, y: 0, facing: 'down' },
    };
    const out = parseSave({ format: SAVE_FORMAT, savedAt: 'x', state: v1 });
    expect(out.state.version).toBe(SAVE_VERSION);
    expect(out.state.location).toEqual({
      regionId: 'vila_mare',
      mapId: V1_DEFAULT_MAP,
      x: -1,
      y: -1,
      facing: 'down',
    });
    expect(out.state.characters).toEqual(v2.characters);
    // v2 → v3: ganha o último descanso (casa da avó).
    expect(out.state.lastRest).toMatchObject({ mapId: V1_DEFAULT_MAP, x: -1, y: -1 });
  });
});
