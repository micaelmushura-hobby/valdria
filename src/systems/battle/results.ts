/**
 * Aplica o resultado da batalha no estado do jogo (puro): PV/PE, Artes
 * descobertas, XP com subida de LV, Conchas; derrota volta ao descanso.
 */
import type { Rng } from '../../core/Rng';
import type { EnemyDef } from '../../schemas/battle';
import type { ClassDef } from '../../schemas';
import type { ProgressionFile } from '../../schemas/progression';
import type { GameStateData } from '../../schemas/save';
import { gainXp, type LevelUpReport } from '../leveling/levelUp';
import { restoreCharacter } from '../character/rest';
import { enemyXp } from './formulas';
import type { Combatant } from './types';

export interface VictoryReport {
  state: GameStateData;
  conchas: number;
  xp: Record<string, number>;
  levelUps: LevelUpReport[];
}

interface Deps {
  prog: ProgressionFile;
  classById(id: string): ClassDef;
  enemyById(id: string): EnemyDef;
}

/** Copia PV/PE e Artes aprendidas dos combatentes para os personagens. */
function syncParty(
  state: GameStateData,
  party: readonly Combatant[],
  minHp: number,
): GameStateData {
  const characters = { ...state.characters };
  const discovered = new Set(state.stats.artsDiscovered);
  for (const c of party) {
    const char = characters[c.id];
    if (!char) continue;
    for (const a of c.knownArts ?? []) discovered.add(a);
    characters[c.id] = {
      ...char,
      hp: Math.max(minHp, Math.round(c.hp)),
      pe: Math.round(c.pe),
      arts: [...new Set([...char.arts, ...(c.knownArts ?? [])])],
    };
  }
  return { ...state, characters, stats: { ...state.stats, artsDiscovered: [...discovered] } };
}

export function applyVictory(
  state: GameStateData,
  party: readonly Combatant[],
  enemies: readonly Combatant[],
  deps: Deps,
  rng: Rng,
): VictoryReport {
  // Quem caiu volta com 1 PV depois da vitória.
  let next = syncParty(state, party, 1);
  const beaten = enemies.filter((e) => e.hp <= 0 && !e.fled);
  let conchas = 0;
  for (const e of beaten) {
    const [min, max] = deps.enemyById(e.enemyId ?? '').conchas;
    conchas += rng.int(min, max);
  }
  const xp: Record<string, number> = {};
  const levelUps: LevelUpReport[] = [];
  const characters = { ...next.characters };
  for (const id of next.party.active) {
    const char = characters[id];
    if (!char) continue;
    const amount = beaten.reduce(
      (s, e) => s + enemyXp(deps.prog, e.level, e.tier ?? 'common', char.level),
      0,
    );
    xp[id] = amount;
    const report = gainXp(char, amount, deps.classById(char.classId), deps.prog);
    characters[id] = report.character;
    if (report.levelsGained + report.bondLevelsGained > 0) levelUps.push(report);
  }
  next = {
    ...next,
    characters,
    inventory: { ...next.inventory, conchas: next.inventory.conchas + conchas },
    stats: { ...next.stats, battlesWon: next.stats.battlesWon + 1 },
  };
  return { state: next, conchas, xp, levelUps };
}

/** Fugiu: mantém PV/PE (mínimo 1) e Artes descobertas. */
export function applyFled(state: GameStateData, party: readonly Combatant[]): GameStateData {
  return syncParty(state, party, 1);
}

/** Derrota: volta ao último descanso com PV/PE cheios e perde parte das Conchas. */
export function applyDefeat(
  state: GameStateData,
  party: readonly Combatant[],
  deps: Deps,
): { state: GameStateData; conchasLost: number } {
  const synced = syncParty(state, party, 0);
  const characters = { ...synced.characters };
  for (const id of [...synced.party.active, ...synced.party.reserve]) {
    const c = characters[id];
    if (c) characters[id] = restoreCharacter(c, deps.classById(c.classId), deps.prog);
  }
  const conchasLost = Math.floor(synced.inventory.conchas * deps.prog.battle.defeatConchasLoss);
  return {
    conchasLost,
    state: {
      ...synced,
      characters,
      location: { ...synced.lastRest },
      inventory: { ...synced.inventory, conchas: synced.inventory.conchas - conchasLost },
    },
  };
}
