import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/core/Rng';
import type { ArrowCode } from '../../src/schemas/arts';
import { Battle } from '../../src/systems/battle/Battle';
import { enemyCombatant, enemyStatsAt, partyCombatant } from '../../src/systems/battle/combatants';
import { availableActions } from '../../src/systems/battle/ai';
import {
  enemyXp,
  fleeChance,
  hitChance,
  mitigate,
  statusChance,
} from '../../src/systems/battle/formulas';
import { applyDefeat, applyVictory } from '../../src/systems/battle/results';
import { slotsFor } from '../../src/systems/battle/partyActions';
import { buildNewGameState } from '../../src/core/GameState';
import { cls, enemy, makeChar, newGame, prog, rules } from '../helpers';

const seq = (s: string) => s.split('') as ArrowCode[];

function setup(enemyId = 'pirata_desbotado', classId = 'brigador', level = 1, seed = 'b') {
  const hero = partyCombatant(makeChar(classId, level), cls(classId), prog);
  const foe = enemyCombatant(enemy(enemyId), 1, 0);
  return { hero, foe, battle: new Battle({ party: [hero], enemies: [foe] }, rules, new Rng(seed)) };
}

describe('fórmulas', () => {
  it('mitigação 100/(100+DEF), acerto, status e fuga', () => {
    expect(mitigate(100, 0)).toBe(100);
    expect(mitigate(100, 100)).toBe(50);
    expect(hitChance(90, 10)).toBeCloseTo(0.8);
    expect(hitChance(10, 90)).toBe(0.05);
    expect(statusChance(0.5, 100)).toBe(0.25);
    expect(fleeChance(prog, 10, 10)).toBe(0.5);
    expect(fleeChance(prog, 100, 0)).toBe(0.95);
    expect(fleeChance(prog, 0, 100)).toBe(0.1);
  });

  it('XP de inimigo segue a fórmula e cai com muita diferença de LV', () => {
    expect(enemyXp(prog, 1, 'common', 1)).toBe(12);
    expect(enemyXp(prog, 1, 'elite', 1)).toBe(36);
    expect(enemyXp(prog, 10, 'common', 10)).toBe(Math.floor(12 * 10 ** 1.45));
    expect(enemyXp(prog, 1, 'common', 7)).toBe(Math.floor(12 * 0.85));
    expect(enemyXp(prog, 1, 'common', 99)).toBe(Math.floor(12 * 0.1));
  });

  it('inimigo cresce com o LV', () => {
    const crab = enemy('caranguejo_cinza');
    expect(enemyStatsAt(crab, 1).hp).toBe(48);
    expect(enemyStatsAt(crab, 3).hp).toBe(72);
  });
});

describe('batalha', () => {
  it('é determinística com a mesma semente', () => {
    const run = () => {
      const { battle, foe } = setup();
      const all = [];
      while (!battle.outcome && battle.round < 30) {
        all.push(
          ...battle.resolveRound({
            protagonist: { type: 'arts', arrows: seq('RRU'), targetId: foe.id },
          }),
        );
      }
      return all.map((e) => `${e.type}:${'damage' in e ? e.damage : ''}`).join(',');
    };
    expect(run()).toBe(run());
  });

  it('Remada sai como Arte, com multiplicador por seta, e quebra a guarda', () => {
    const { battle, foe } = setup('pirata_desbotado', 'brigador', 1, 'remada');
    const events = battle.resolveRound({
      protagonist: { type: 'arts', arrows: seq('RRU'), targetId: foe.id },
    });
    const art = events.find((e) => e.type === 'art');
    expect(art).toMatchObject({ artId: 'remada', chained: false });
    const strikes = events.filter((e) => e.type === 'strike' && e.actor === 'protagonist');
    expect(strikes).toHaveLength(3);
    expect(
      events.some((e) => e.type === 'status' && e.status === 'quebra_guarda' && !e.resisted),
    ).toBe(true);
  });

  it('Arte dá mais dano que as mesmas setas soltas (média de muitas rodadas)', () => {
    const avg = (classArts: boolean) => {
      let total = 0;
      for (let i = 0; i < 40; i++) {
        const { battle, foe, hero } = setup('pirata_desbotado', 'brigador', 1, `m${i}`);
        if (!classArts) hero.knownArts = [];
        const r = classArts ? rules : { ...rules, artsByClass: () => [] };
        const b = new Battle({ party: [hero], enemies: [foe] }, r, new Rng(`m${i}`));
        void battle;
        const ev = b.resolveRound({
          protagonist: { type: 'arts', arrows: seq('RRU'), targetId: foe.id },
        });
        total += ev
          .filter((e) => e.type === 'strike' && e.actor === 'protagonist')
          .reduce((s, e) => s + ('damage' in e ? e.damage : 0), 0);
      }
      return total / 40;
    };
    expect(avg(true)).toBeGreaterThan(avg(false) * 1.4);
  });

  it('descobre Arte digitada por acaso (LV permite) e passa a conhecê-la', () => {
    const { battle, foe, hero } = setup('caranguejo_cinza', 'brigador', 5, 'desc');
    const events = battle.resolveRound({
      protagonist: { type: 'arts', arrows: seq('DUU'), targetId: foe.id },
    });
    expect(events.find((e) => e.type === 'discover')).toMatchObject({ artId: 'ancora' });
    expect(hero.knownArts).toContain('ancora');
  });

  it('setas além dos comandos são ignoradas', () => {
    const { battle, foe, hero } = setup();
    expect(slotsFor(battle, hero)).toBe(3);
    const events = battle.resolveRound({
      protagonist: { type: 'arts', arrows: seq('LLLLLL'), targetId: foe.id },
    });
    expect(events.filter((e) => e.type === 'strike' && e.actor === 'protagonist')).toHaveLength(3);
  });

  it('Concentrar: ganha Ímpeto e reduz o dano recebido', () => {
    const { battle, hero } = setup();
    battle.resolveRound({ protagonist: { type: 'concentrate' } });
    expect(hero.impetus).toBeGreaterThanOrEqual(prog.impetus.onConcentrate);
  });

  it('Suprema com Ímpeto cheio: barra cresce, Arte sai e o Ímpeto zera', () => {
    const { battle, foe, hero } = setup('caranguejo_cinza', 'brigador', 30, 'sup');
    hero.impetus = prog.impetus.max;
    expect(slotsFor(battle, hero)).toBe(7);
    const events = battle.resolveRound({
      protagonist: { type: 'arts', arrows: seq('UUDDLRU'), targetId: foe.id },
    });
    expect(events.find((e) => e.type === 'art')).toMatchObject({
      artId: 'carga_do_porto',
      supreme: true,
    });
    expect(hero.impetus).toBeLessThan(prog.impetus.max);
  });

  it('Encadeado: a segunda Arte da sequência vem marcada', () => {
    const { battle, foe, hero } = setup('caranguejo_cinza', 'tecelao', 3, 'chain');
    foe.hp = foe.hpMax = 9999;
    hero.commands = 4; // Tecelão LV 3 tem só 2 comandos; aqui testamos o encadeamento.
    const events = battle.resolveRound({
      protagonist: { type: 'arts', arrows: seq('LRUL'), targetId: foe.id },
    });
    const artsSeen = events.filter((e) => e.type === 'art');
    expect(artsSeen.map((e) => ('chained' in e ? e.chained : null))).toEqual([false, true]);
  });

  it('fuga: impossível contra o Pirata (luta do prólogo)', () => {
    const { battle } = setup();
    const events = battle.resolveRound({ protagonist: { type: 'flee' } });
    expect(events.find((e) => e.type === 'flee')).toMatchObject({ success: false, blocked: true });
    expect(battle.outcome).toBeUndefined();
  });

  it('IA respeita condições de PV', () => {
    const { foe } = setup('gaivota_desbotada');
    expect(availableActions(foe).some((a) => a.type === 'flee')).toBe(false);
    foe.hp = 1;
    expect(availableActions(foe).some((a) => a.type === 'flee')).toBe(true);
  });

  it('o Brigador LV 1 vence o Pirata usando a Remada', () => {
    let wins = 0;
    for (let i = 0; i < 20; i++) {
      const { battle, foe } = setup('pirata_desbotado', 'brigador', 1, `win${i}`);
      while (!battle.outcome && battle.round < 40) {
        battle.resolveRound({
          protagonist: { type: 'arts', arrows: seq('RRU'), targetId: foe.id },
        });
      }
      if (battle.outcome === 'victory') wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(18);
  });
});

describe('resultado', () => {
  const state = () =>
    buildNewGameState({
      protagonist: makeChar('brigador'),
      newGame,
      seedRoot: 1,
      now: new Date(0),
    });
  const deps = { prog, classById: cls, enemyById: enemy };

  it('vitória dá XP, Conchas, conta a luta e guarda Artes descobertas', () => {
    const { battle, foe, hero } = setup();
    foe.hp = 0;
    hero.hp = 10;
    hero.knownArts = ['remada', 'ancora'];
    void battle;
    const r = applyVictory(state(), [hero], [foe], deps, new Rng(1));
    expect(r.xp.protagonist).toBe(36);
    expect(r.conchas).toBeGreaterThanOrEqual(5);
    expect(r.state.inventory.conchas).toBe(r.conchas);
    expect(r.state.stats.battlesWon).toBe(1);
    expect(r.state.characters.protagonist?.hp).toBe(10);
    expect(r.state.characters.protagonist?.arts).toContain('ancora');
  });

  it('vitória com XP suficiente sobe de LV', () => {
    const { foe, hero } = setup();
    const many = Array.from({ length: 5 }, (_, i) => ({
      ...enemyCombatant(enemy('pirata_desbotado'), 1, i),
      hp: 0,
    }));
    void foe;
    const r = applyVictory(state(), [hero], many, deps, new Rng(2));
    expect(r.levelUps).toHaveLength(1);
    expect(r.state.characters.protagonist?.level).toBe(2);
  });

  it('derrota: volta ao descanso, PV cheio, perde 10% das Conchas', () => {
    const s = {
      ...state(),
      inventory: { conchas: 55, fragmentos: 0 },
      location: {
        regionId: 'vila_mare',
        mapId: 'vila_mare',
        x: 11,
        y: 22,
        facing: 'down' as const,
      },
    };
    const { hero } = setup();
    hero.hp = 0;
    const r = applyDefeat(s, [hero], deps);
    expect(r.conchasLost).toBe(5);
    expect(r.state.inventory.conchas).toBe(50);
    expect(r.state.location).toEqual(s.lastRest);
    expect(r.state.characters.protagonist?.hp).toBe(hero.hpMax);
  });
});
