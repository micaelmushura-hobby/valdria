/**
 * Motor de batalha por rodadas (docs/04): o jogador escolhe os comandos da
 * party, os inimigos escolhem por IA, e `resolveRound` executa tudo em ordem
 * de VEL devolvendo a lista de eventos para a tela animar. Puro.
 */
import type { Rng } from '../../core/Rng';
import type { StatusDef } from '../../schemas/battle';
import { chooseEnemyAction } from './ai';
import { Effective, isOut } from './combatants';
import { fleeChance, impetusGain } from './formulas';
import { executeArts, type ActionContext } from './partyActions';
import { executeEnemyAction } from './enemyActions';
import type {
  BattleEvent,
  BattleEventBody,
  BattleRules,
  Combatant,
  Outcome,
  PartyCommand,
} from './types';
import type { EnemyAction } from '../../schemas/battle';

export interface BattleSetup {
  party: Combatant[];
  enemies: Combatant[];
  /** Vantagem: party age antes no 1º turno; desvantagem: inimigos antes. */
  opening?: 'advantage' | 'disadvantage';
}

export class Battle {
  readonly combatants: Combatant[];
  round = 1;
  outcome: Outcome | undefined;
  private readonly statusDefs: Map<string, StatusDef>;
  readonly eff: Effective;
  private events: BattleEvent[] = [];
  /** Fila da rodada em andamento (para "atrasar turno"). */
  private queue: Combatant[] = [];
  private opening: BattleSetup['opening'];

  constructor(
    setup: BattleSetup,
    readonly rules: BattleRules,
    readonly rng: Rng,
  ) {
    this.combatants = [...setup.party, ...setup.enemies];
    this.opening = setup.opening;
    this.statusDefs = new Map(rules.statuses.map((s) => [s.id, s]));
    this.eff = new Effective(this.statusDefs, (id) => rules.classById(id));
  }

  get party(): Combatant[] {
    return this.combatants.filter((c) => c.side === 'party');
  }

  get enemies(): Combatant[] {
    return this.combatants.filter((c) => c.side === 'enemy');
  }

  /** Membros da party que precisam de comando nesta rodada. */
  awaitingCommands(): Combatant[] {
    return this.party.filter((c) => !isOut(c));
  }

  byId(id: string): Combatant | undefined {
    return this.combatants.find((c) => c.id === id);
  }

  statusDef(id: string): StatusDef | undefined {
    return this.statusDefs.get(id);
  }

  /** Ordem prevista (sem sorteio) para a fileira de retratos. */
  previewOrder(): Combatant[] {
    return this.combatants
      .filter((c) => !isOut(c))
      .sort((a, b) => this.eff.vel(b) - this.eff.vel(a));
  }

  resolveRound(commands: Readonly<Record<string, PartyCommand>>): BattleEvent[] {
    if (this.outcome) return [];
    this.events = [];
    const enemyMoves = new Map<string, EnemyAction>();
    for (const e of this.enemies.filter((c) => !isOut(c))) {
      enemyMoves.set(e.id, chooseEnemyAction(e, this.rng));
    }

    // Concentrar vale desde o início da rodada.
    for (const c of this.combatants.filter((x) => !isOut(x))) {
      const concentrating =
        c.side === 'party'
          ? commands[c.id]?.type === 'concentrate'
          : enemyMoves.get(c.id)?.type === 'concentrate';
      if (!concentrating) continue;
      c.concentrating = true;
      if (c.side === 'party') this.addImpetus(c, this.rules.prog.impetus.onConcentrate);
      this.emit({ type: 'concentrate', actor: c.id });
    }

    this.queue = this.turnOrder();
    while (this.queue.length && !this.outcome) {
      const actor = this.queue.shift() as Combatant;
      if (isOut(actor)) continue;
      this.act(actor, commands[actor.id], enemyMoves.get(actor.id));
      this.checkEnd();
    }
    if (!this.outcome) this.endOfRound();
    this.checkEnd();
    this.round += 1;
    this.opening = undefined;
    return this.events;
  }

  // ---------- Ordem e turnos ----------

  private turnOrder(): Combatant[] {
    const [vmin, vmax] = this.rules.prog.battle.speedVariance;
    const rolled = this.combatants
      .filter((c) => !isOut(c))
      .map((c) => ({ c, speed: this.eff.vel(c) * this.rng.range(vmin, vmax) }))
      .sort((a, b) => b.speed - a.speed)
      .map((x) => x.c);
    if (!this.opening) return rolled;
    const first = this.opening === 'advantage' ? 'party' : 'enemy';
    return [...rolled.filter((c) => c.side === first), ...rolled.filter((c) => c.side !== first)];
  }

  private act(actor: Combatant, command?: PartyCommand, move?: EnemyAction): void {
    this.emit({ type: 'turn', actor: actor.id });
    for (const s of actor.statuses) {
      const chance = this.statusDefs.get(s.id)?.skipChance ?? 0;
      if (chance > 0 && this.rng.chance(chance)) {
        this.emit({ type: 'skip', actor: actor.id, status: s.id });
        return;
      }
    }
    if (actor.side === 'party') {
      if (!command || command.type === 'concentrate') return;
      if (command.type === 'flee') return this.tryFlee(actor);
      executeArts(this.ctx(), actor, command);
    } else if (move) {
      executeEnemyAction(this.ctx(), actor, move);
    }
  }

  private tryFlee(actor: Combatant): void {
    const alive = this.enemies.filter((e) => !isOut(e));
    if (alive.some((e) => !e.fleeable)) {
      this.emit({ type: 'flee', actor: actor.id, success: false, blocked: true });
      return;
    }
    const avg = (list: Combatant[]) =>
      list.reduce((s, c) => s + this.eff.vel(c), 0) / Math.max(1, list.length);
    const chance = fleeChance(this.rules.prog, avg(this.awaitingCommands()), avg(alive));
    const success = this.rng.chance(chance);
    this.emit({ type: 'flee', actor: actor.id, success });
    if (success) this.outcome = 'fled';
  }

  // ---------- Fim de rodada ----------

  private endOfRound(): void {
    for (const c of this.combatants) {
      c.concentrating = false;
      if (isOut(c)) continue;
      for (const s of [...c.statuses]) {
        const def = this.statusDefs.get(s.id);
        if (def?.dotPct && c.hp > 0) {
          const damage = Math.max(1, Math.floor(c.hpMax * def.dotPct));
          c.hp = Math.max(0, c.hp - damage);
          this.emit({ type: 'dot', target: c.id, status: s.id, damage });
          if (c.hp === 0) this.emit({ type: 'defeated', target: c.id });
        }
        s.turns -= 1;
        if (s.turns <= 0) {
          c.statuses = c.statuses.filter((x) => x !== s);
          if (c.hp > 0) this.emit({ type: 'statusEnd', target: c.id, status: s.id });
        }
      }
    }
  }

  private checkEnd(): void {
    if (this.outcome) return;
    if (this.party.every(isOut)) this.outcome = 'defeat';
    else if (this.enemies.every(isOut)) this.outcome = 'victory';
  }

  // ---------- Serviços para as ações ----------

  private ctx(): ActionContext {
    return {
      battle: this,
      emit: (e) => this.emit(e),
      addImpetus: (c, v) => this.addImpetus(c, v),
      applyStatus: (target, id, chance, opts) => this.applyStatus(target, id, chance, opts),
      damage: (attacker, target, amount) => this.dealDamage(attacker, target, amount),
      delay: (target) => this.delay(target),
      heal: (target, amount) => this.heal(target, amount),
    };
  }

  private emit(body: BattleEventBody): void {
    this.events.push({
      ...body,
      views: this.combatants.map((c) => ({
        id: c.id,
        hp: c.hp,
        pe: c.pe,
        impetus: c.impetus,
        statuses: c.statuses.map((s) => s.id),
        out: isOut(c),
      })),
    });
  }

  private addImpetus(c: Combatant, amount: number): void {
    if (c.side !== 'party' || amount <= 0 || this.eff.noImpetus(c)) return;
    c.impetus = Math.min(this.rules.prog.impetus.max, c.impetus + amount);
  }

  /** Aplica dano já calculado; cuida de Ímpeto e derrota. */
  private dealDamage(attacker: Combatant, target: Combatant, amount: number): void {
    const before = target.hp;
    target.hp = Math.max(0, target.hp - amount);
    const dealt = before - target.hp;
    const prog = this.rules.prog;
    this.addImpetus(
      attacker,
      impetusGain(prog, 'deal', dealt, target.hpMax, attacker.impetusGainMult),
    );
    this.addImpetus(target, impetusGain(prog, 'take', dealt, target.hpMax, target.impetusGainMult));
  }

  private heal(target: Combatant, amount: number): void {
    if (isOut(target)) return;
    const healed = Math.min(target.hpMax - target.hp, Math.round(amount));
    if (healed <= 0) return;
    target.hp += healed;
    this.emit({ type: 'heal', target: target.id, amount: healed });
  }

  /**
   * Tenta aplicar um status. `resistible`: a chance cai com o ESP do alvo.
   * Reaplicar renova a duração e acumula até `maxStacks`.
   */
  private applyStatus(
    target: Combatant,
    id: string,
    chance: number,
    opts: { resistible: boolean; duration?: number },
  ): boolean {
    const def = this.statusDefs.get(id);
    if (!def || isOut(target)) return false;
    const p = opts.resistible && !def.buff ? chance * (100 / (100 + target.esp)) : chance;
    if (!this.rng.chance(p)) {
      if (opts.resistible)
        this.emit({ type: 'status', target: target.id, status: id, resisted: true });
      return false;
    }
    const turns = opts.duration ?? def.duration;
    const existing = target.statuses.find((s) => s.id === id);
    if (existing) {
      existing.turns = Math.max(existing.turns, turns);
      existing.stacks = Math.min(def.maxStacks ?? 1, existing.stacks + 1);
    } else target.statuses.push({ id, turns, stacks: 1 });
    this.emit({ type: 'status', target: target.id, status: id, resisted: false });
    return true;
  }

  /** Atrasa o turno: se o alvo ainda não agiu nesta rodada, vai para o fim da fila. */
  private delay(target: Combatant): void {
    const i = this.queue.indexOf(target);
    if (i < 0 || i === this.queue.length - 1) return;
    this.queue.splice(i, 1);
    this.queue.push(target);
    this.emit({ type: 'delay', target: target.id });
  }
}
