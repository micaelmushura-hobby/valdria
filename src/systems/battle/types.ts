/** Tipos do motor de batalha (puro). */
import type { ArrowCode } from '../../schemas/arts';
import type { EnemyAction, StatusDef } from '../../schemas/battle';
import type { ArtDef, ClassDef } from '../../schemas';
import type { Element } from '../../schemas/common';
import type { ProgressionFile } from '../../schemas/progression';

export type Side = 'party' | 'enemy';

export interface ActiveStatus {
  id: string;
  turns: number;
  stacks: number;
}

export interface Combatant {
  id: string;
  side: Side;
  name: string;
  color: string;
  level: number;
  hpMax: number;
  hp: number;
  peMax: number;
  pe: number;
  impetus: number;
  atk: number;
  def: number;
  ecoDef: number;
  vel: number;
  esp: number;
  accuracy: number;
  evasion: number;
  crit: number;
  commands: number;
  impetusGainMult: number;
  element?: Element;
  weak: readonly Element[];
  resist: readonly Element[];
  immune: readonly Element[];
  statuses: ActiveStatus[];
  concentrating: boolean;
  fled: boolean;
  // Só party
  classId?: string;
  knownArts?: string[];
  // Só inimigos
  enemyId?: string;
  tier?: 'common' | 'elite' | 'boss';
  fleeable?: boolean;
  actions?: readonly EnemyAction[];
}

export type PartyCommand =
  | { type: 'arts'; arrows: readonly ArrowCode[]; targetId: string }
  | { type: 'concentrate' }
  | { type: 'flee' };

/** Estado visível de um combatente depois de um evento (para a tela). */
export interface CombatantView {
  id: string;
  hp: number;
  pe: number;
  impetus: number;
  statuses: string[];
  out: boolean;
}

export type BattleEventBody =
  | { type: 'turn'; actor: string }
  | { type: 'art'; actor: string; artId: string; name: string; chained: boolean; supreme: boolean }
  | {
      type: 'strike';
      actor: string;
      target: string;
      arrow?: ArrowCode;
      damage: number;
      miss: boolean;
      crit: boolean;
      effective?: 'weak' | 'resist' | 'immune';
    }
  | { type: 'enemyMove'; actor: string; name: string }
  | { type: 'status'; target: string; status: string; resisted: boolean }
  | { type: 'statusEnd'; target: string; status: string }
  | { type: 'dot'; target: string; status: string; damage: number }
  | { type: 'heal'; target: string; amount: number }
  | { type: 'concentrate'; actor: string }
  | { type: 'skip'; actor: string; status: string }
  | { type: 'delay'; target: string }
  | { type: 'discover'; actor: string; artId: string; name: string }
  | { type: 'defeated'; target: string }
  | { type: 'flee'; actor: string; success: boolean; blocked?: boolean }
  | { type: 'note'; actor: string; text: string };

export type BattleEvent = BattleEventBody & { views: CombatantView[] };

export type Outcome = 'victory' | 'defeat' | 'fled';

export interface BattleRules {
  prog: ProgressionFile;
  statuses: readonly StatusDef[];
  classById(id: string): ClassDef;
  artsByClass(classId: string): readonly ArtDef[];
}
