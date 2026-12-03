/**
 * Comando "Artes" da party: interpreta as setas (parser), aplica bônus
 * (Encadeado, passivas, traço de seta da classe) e os efeitos das Artes.
 */
import type { ArrowCode, ArtDef } from '../../schemas/arts';
import {
  inputSlots,
  newlyDiscovered,
  parseSequence,
  usableArts,
  type ArtsContext,
} from '../arts/parser';
import type { Battle } from './Battle';
import { isOut } from './combatants';
import { ARROW_KEY, arrowMult } from './formulas';
import { strike } from './hit';
import type { BattleEventBody, Combatant, PartyCommand } from './types';

export interface ActionContext {
  battle: Battle;
  emit(e: BattleEventBody): void;
  addImpetus(c: Combatant, amount: number): void;
  applyStatus(
    target: Combatant,
    id: string,
    chance: number,
    opts: { resistible: boolean; duration?: number },
  ): boolean;
  damage(attacker: Combatant, target: Combatant, amount: number): void;
  delay(target: Combatant): void;
  heal(target: Combatant, amount: number): void;
}

/** Contexto do parser para um membro da party, com o estado atual. */
export function artsContextOf(battle: Battle, actor: Combatant): ArtsContext {
  return {
    classArts: battle.rules.artsByClass(actor.classId ?? ''),
    known: new Set(actor.knownArts ?? []),
    level: actor.level,
    impetusFull: actor.impetus >= battle.rules.prog.impetus.max,
  };
}

/** Quantas setas o membro pode digitar agora. */
export function slotsFor(battle: Battle, actor: Combatant): number {
  const commands = Math.max(1, actor.commands + battle.eff.commandDelta(actor));
  return inputSlots(commands, artsContextOf(battle, actor));
}

export function executeArts(
  ctx: ActionContext,
  actor: Combatant,
  command: Extract<PartyCommand, { type: 'arts' }>,
): void {
  const { battle } = ctx;
  const artsCtx = artsContextOf(battle, actor);
  const arrows = command.arrows.slice(0, slotsFor(battle, actor));
  const segments = parseSequence(arrows, usableArts(artsCtx));

  for (const art of newlyDiscovered(segments, artsCtx.known)) {
    actor.knownArts = [...(actor.knownArts ?? []), art.id];
    ctx.emit({ type: 'discover', actor: actor.id, artId: art.id, name: art.name });
  }

  const cls = battle.rules.classById(actor.classId ?? '');
  const embalo = cls.passive.id === 'embalo' ? cls.passive.params : undefined;
  const trait = cls.arrowTrait;
  const chain = battle.rules.prog.battle.chainBonus;
  let streak = 0;
  let prev: ArrowCode | undefined;
  let artsUsed = 0;
  let usedSupreme = false;

  const pickTarget = (): Combatant | undefined => {
    const wanted = battle.byId(command.targetId);
    if (wanted && !isOut(wanted)) return wanted;
    return battle.enemies.find((e) => !isOut(e));
  };
  const comboBonus = (arrow: ArrowCode): number => {
    streak = prev !== undefined && prev !== arrow ? streak + 1 : 0;
    prev = arrow;
    return embalo ? Math.min(embalo.max ?? 0, (embalo.perStep ?? 0) * streak) : 0;
  };
  const arrowTrait = (arrow: ArrowCode, target: Combatant) => {
    if (trait.arrow !== ARROW_KEY[arrow]) return;
    if (trait.effect === 'guard_break') {
      ctx.applyStatus(target, 'quebra_guarda', trait.chance, { resistible: false });
    } else if (trait.effect === 'delay_turn' && battle.rng.chance(trait.chance)) ctx.delay(target);
  };

  for (const seg of segments) {
    const first = pickTarget();
    if (!first) break;
    if (seg.kind === 'hit') {
      const mult = arrowMult(battle.rules.prog, seg.arrow) * (1 + comboBonus(seg.arrow));
      if (strike(ctx, actor, first, { mult, arrow: seg.arrow })) arrowTrait(seg.arrow, first);
      continue;
    }
    const art = seg.art;
    const chained = artsUsed > 0;
    artsUsed += 1;
    if (art.supreme) usedSupreme = true;
    ctx.emit({
      type: 'art',
      actor: actor.id,
      artId: art.id,
      name: art.name,
      chained,
      supreme: art.supreme === true,
    });
    const hitsAll = art.effects.some((e) => e.type === 'hits_all');
    const neverMiss = art.effects.some((e) => e.type === 'never_miss');
    const critBonus = art.effects.reduce((s, e) => s + (e.type === 'crit_bonus' ? e.value : 0), 0);
    let landed: Combatant[] = [];
    for (const arrow of seg.arrows) {
      // Multiplicador da Arte vale para cada seta (decisão do Marco 3).
      const mult =
        arrowMult(battle.rules.prog, arrow) *
        art.mult *
        (1 + (chained ? chain : 0) + comboBonus(arrow));
      const targets = hitsAll
        ? battle.enemies.filter((e) => !isOut(e))
        : [pickTarget()].filter((t): t is Combatant => !!t);
      for (const t of targets) {
        if (strike(ctx, actor, t, { mult, arrow, element: art.element, neverMiss, critBonus })) {
          landed.push(t);
        }
      }
    }
    landed = [...new Set(landed)];
    applyArtEffects(ctx, actor, art, landed);
  }
  if (usedSupreme) actor.impetus = 0;
}

function applyArtEffects(
  ctx: ActionContext,
  actor: Combatant,
  art: ArtDef,
  landed: Combatant[],
): void {
  const { battle } = ctx;
  const party = () => battle.party.filter((c) => !isOut(c));
  for (const e of art.effects) {
    switch (e.type) {
      case 'guard_break':
        for (const t of landed)
          ctx.applyStatus(t, 'quebra_guarda', e.chance, { resistible: false });
        break;
      case 'stun':
        for (const t of landed) {
          ctx.applyStatus(t, 'atordoado', e.chance, { resistible: true, duration: e.duration });
        }
        break;
      case 'status':
        for (const t of landed) ctx.applyStatus(t, e.status, e.chance, { resistible: true });
        break;
      case 'delay_turn':
        for (const t of landed) if (battle.rng.chance(e.chance)) ctx.delay(t);
        break;
      case 'self_buff':
        ctx.applyStatus(actor, e.status, 1, { resistible: false, duration: e.duration });
        break;
      case 'party_buff':
        for (const c of party())
          ctx.applyStatus(c, e.status, 1, { resistible: false, duration: e.duration });
        break;
      case 'heal_self_pct':
        ctx.heal(actor, actor.hpMax * e.value);
        break;
      case 'heal_party_pct':
        for (const c of party()) ctx.heal(c, c.hpMax * e.value);
        break;
      default:
        // crit_bonus, never_miss e hits_all já valeram nos golpes. light_charge,
        // reveal_weakness e cosmetic chegam com o Faroleiro/Acender.
        break;
    }
  }
}
