/** Monta combatentes a partir de personagens e inimigos, e calcula valores efetivos. */
import type { EnemyDef, EnemyStats, StatusDef } from '../../schemas/battle';
import type { ClassDef } from '../../schemas';
import type { Element } from '../../schemas/common';
import type { ProgressionFile } from '../../schemas/progression';
import type { CharacterData } from '../../schemas/save';
import { characterStats } from '../stats/derived';
import type { Combatant } from './types';

export function partyCombatant(
  char: CharacterData,
  cls: ClassDef,
  prog: ProgressionFile,
): Combatant {
  const { stats, derived } = characterStats(char, cls, prog);
  return {
    id: char.id,
    side: 'party',
    name: char.name,
    color: cls.color,
    level: char.level,
    hpMax: derived.hpMax,
    hp: Math.min(char.hp, derived.hpMax),
    peMax: derived.peMax,
    pe: Math.min(char.pe, derived.peMax),
    impetus: 0,
    atk: derived.atk,
    def: derived.def,
    ecoDef: derived.ecoDef,
    vel: stats.VEL,
    esp: stats.ESP,
    accuracy: derived.accuracy,
    evasion: derived.evasion,
    crit: derived.crit,
    commands: derived.commands,
    impetusGainMult: derived.impetusGainMult,
    weak: [],
    resist: [],
    immune: [],
    statuses: [],
    concentrating: false,
    fled: false,
    classId: cls.id,
    knownArts: [...char.arts],
  };
}

export function enemyStatsAt(def: EnemyDef, level: number): EnemyStats {
  const out = { ...def.stats };
  for (const k of Object.keys(out) as (keyof EnemyStats)[]) {
    out[k] = def.stats[k] + (def.growth[k] ?? 0) * (level - 1);
  }
  out.hp = Math.floor(out.hp);
  return out;
}

export function enemyCombatant(def: EnemyDef, level: number, index: number): Combatant {
  const s = enemyStatsAt(def, level);
  return {
    id: `${def.id}#${index}`,
    side: 'enemy',
    name: def.name,
    color: def.color,
    level,
    hpMax: s.hp,
    hp: s.hp,
    peMax: 0,
    pe: 0,
    impetus: 0,
    atk: s.atk,
    def: s.def,
    ecoDef: s.ecoDef,
    vel: s.vel,
    esp: s.esp,
    accuracy: s.accuracy,
    evasion: s.evasion,
    crit: s.crit,
    commands: 0,
    impetusGainMult: 0,
    element: def.element,
    weak: def.weak,
    resist: def.resist,
    immune: def.immune,
    statuses: [],
    concentrating: false,
    fled: false,
    enemyId: def.id,
    tier: def.tier,
    fleeable: def.fleeable,
    actions: def.actions,
  };
}

export const isOut = (c: Combatant): boolean => c.hp <= 0 || c.fled;

/** Valores com status e passivas aplicados. */
export class Effective {
  constructor(
    private readonly statuses: ReadonlyMap<string, StatusDef>,
    private readonly classById: (id: string) => ClassDef,
  ) {}

  private defs(c: Combatant): { def: StatusDef; stacks: number }[] {
    return c.statuses.flatMap((s) => {
      const def = this.statuses.get(s.id);
      return def ? [{ def, stacks: s.stacks }] : [];
    });
  }

  /** Passiva "Firmeza" do Brigador (ou similar): bônus abaixo de X% de PV. */
  private firmeza(c: Combatant): { atk: number; def: number } {
    if (!c.classId) return { atk: 0, def: 0 };
    const p = this.classById(c.classId).passive;
    if (p.id !== 'firmeza') return { atk: 0, def: 0 };
    const below = c.hp / c.hpMax < (p.params.hpThreshold ?? 0);
    return below
      ? { atk: p.params.forBonus ?? 0, def: p.params.defBonus ?? 0 }
      : { atk: 0, def: 0 };
  }

  atk(c: Combatant): number {
    let v = c.atk * (1 + this.firmeza(c).atk);
    for (const { def } of this.defs(c)) v *= def.atkMult ?? 1;
    return v;
  }

  def(c: Combatant): number {
    let v = c.def * (1 + this.firmeza(c).def);
    for (const { def, stacks } of this.defs(c)) v *= (def.defMult ?? 1) ** stacks;
    return v;
  }

  vel(c: Combatant): number {
    let v = c.vel;
    for (const { def } of this.defs(c)) v *= def.velMult ?? 1;
    return v;
  }

  evasion(c: Combatant): number {
    return this.defs(c).reduce((v, { def }) => v + (def.evasionAdd ?? 0), c.evasion);
  }

  damageTakenMult(c: Combatant): number {
    return this.defs(c).reduce((v, { def }) => v * (def.damageTakenMult ?? 1), 1);
  }

  commandDelta(c: Combatant): number {
    return this.defs(c).reduce((v, { def }) => v + (def.commandDelta ?? 0), 0);
  }

  noImpetus(c: Combatant): boolean {
    return this.defs(c).some(({ def }) => def.noImpetus);
  }

  weak(c: Combatant): Element[] {
    const extra = this.defs(c).flatMap(({ def }) => (def.addWeakness ? [def.addWeakness] : []));
    return [...c.weak, ...extra];
  }
}
