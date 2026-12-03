/**
 * Batalha (Marco 3): monta o motor com a party e os inimigos, coleta os
 * comandos, anima os eventos de cada rodada e aplica o resultado no estado.
 */
import Phaser from 'phaser';
import { SCENE_KEYS } from '../constants';
import { Data } from '../core/DataRegistry';
import { events } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { t } from '../core/i18n';
import { Rng } from '../core/Rng';
import { getSaveManager } from '../core/save/SaveManager';
import { Battle } from '../systems/battle/Battle';
import { enemyCombatant, partyCombatant } from '../systems/battle/combatants';
import { applyDefeat, applyFled, applyVictory } from '../systems/battle/results';
import type { BattleEvent, BattleRules } from '../systems/battle/types';
import { mountBattleHud, type BattleHud } from '../ui/battle/BattleHud';
import { loadSpeedIndex, saveSpeedIndex } from '../ui/battle/prefs';
import { openResultScreen, type ResultSection } from '../ui/battle/ResultScreen';
import { formatLevel } from '../ui/format';
import { BattleView } from './battle/BattleView';
import { collectCommands, type Commands } from './battle/commands';

export interface BattleInit {
  enemies: { id: string; level: number }[];
  opening?: 'advantage' | 'disadvantage';
  /** Flag marcada ao vencer (ex.: luta única do prólogo). */
  winFlag?: string;
  /** Identifica o inimigo do mapa (para não reaparecer na mesma visita). */
  mapEnemyKey?: string;
}

/** O que a WorldScene recebe ao voltar. */
export interface BattleReturn {
  battle: { outcome: 'victory' | 'defeat' | 'fled'; mapEnemyKey?: string };
}

export class BattleScene extends Phaser.Scene {
  private init_!: BattleInit;
  private battle!: Battle;
  private view!: BattleView;
  private hud!: BattleHud;
  private closers: (() => void)[] = [];
  private speedIndex = 0;
  private alive = false;
  private lastCommands: Commands | undefined;

  constructor() {
    super({ key: SCENE_KEYS.battle });
  }

  init(data: BattleInit): void {
    this.init_ = data;
    this.closers = [];
    this.lastCommands = undefined;
  }

  create(): void {
    events.emit('scene:started', { key: SCENE_KEYS.battle });
    this.alive = true;
    const state = GameState.get();
    const prog = Data.progression();
    const rules: BattleRules = {
      prog,
      statuses: Data.all.statuses.statuses,
      classById: (id) => Data.classById(id),
      artsByClass: (id) => Data.artsByClass(id),
    };
    const party = state.party.active.map((id) => {
      const c = GameState.character(id);
      return partyCombatant(c, Data.classById(c.classId), prog);
    });
    const enemies = this.init_.enemies.map((e, i) => enemyCombatant(Data.enemy(e.id), e.level, i));
    const seed = `${state.seedRoot}:battle:${state.stats.battlesWon}:${state.clock.day}:${state.clock.minute}`;
    this.battle = new Battle({ party, enemies, opening: this.init_.opening }, rules, new Rng(seed));

    const cfg = Data.battle();
    this.speedIndex = loadSpeedIndex(cfg.speeds.length);
    const faded = new Set(
      enemies.filter((e) => Data.enemy(e.enemyId ?? '').faded).map((e) => e.id),
    );
    this.view = new BattleView(this, this.battle, cfg, () => this.speed(), faded);
    this.hud = mountBattleHud(
      party.map((c) => ({
        id: c.id,
        name: c.name,
        color: c.color,
        hpMax: c.hpMax,
        peMax: c.peMax,
        impetusMax: prog.impetus.max,
      })),
    );
    this.refreshHud(this.snapshot());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.alive = false;
      while (this.closers.length) this.closers.pop()?.();
      this.hud.destroy();
    });
    this.cameras.main.fadeIn(cfg.timing.transitionMs);
    void this.run();
  }

  private speed(): number {
    return Data.battle().speeds[this.speedIndex] ?? 1;
  }

  private statusName = (id: string): string => this.battle.statusDef(id)?.name ?? id;

  private snapshot(): BattleEvent['views'] {
    return this.battle.combatants.map((c) => ({
      id: c.id,
      hp: c.hp,
      pe: c.pe,
      impetus: c.impetus,
      statuses: c.statuses.map((s) => s.id),
      out: c.hp <= 0 || c.fled,
    }));
  }

  private refreshHud(views: BattleEvent['views']): void {
    this.hud.update(views, this.statusName);
    this.hud.setOrder(
      this.battle
        .previewOrder()
        .map((c) => ({ id: c.id, name: c.name, color: c.color, side: c.side })),
    );
  }

  private async run(): Promise<void> {
    const names = this.init_.enemies.map((e) => Data.enemy(e.id).name);
    const intro =
      this.init_.opening === 'advantage'
        ? t('battle.advantage')
        : this.init_.opening === 'disadvantage'
          ? t('battle.disadvantage')
          : t('battle.appears', { name: [...new Set(names)].join(', ') });
    await this.view.showBanner(intro, Data.battle().timing.artBannerMs * 1.5);

    while (this.alive && !this.battle.outcome) {
      this.refreshHud(this.snapshot());
      const commands = await collectCommands(
        this.battle,
        {
          area: this.hud.commandArea,
          speedLabel: () => t('battle.speed', { n: this.speed() }),
          cycleSpeed: () => {
            this.speedIndex = (this.speedIndex + 1) % Data.battle().speeds.length;
            saveSpeedIndex(this.speedIndex);
          },
          setActive: (id) => this.hud.setActive(id),
          track: (close) => this.closers.push(close),
        },
        this.lastCommands,
      );
      if (!this.alive) return;
      this.lastCommands = commands;
      for (const e of this.battle.resolveRound(commands)) {
        if (!this.alive) return;
        if ('actor' in e) this.hud.setActive(e.actor);
        await this.view.play(e, { status: this.statusName });
        this.refreshHud(e.views);
      }
      this.hud.setActive(undefined);
    }
    if (this.alive) this.finish();
  }

  private finish(): void {
    const outcome = this.battle.outcome ?? 'fled';
    const deps = {
      prog: Data.progression(),
      classById: (id: string) => Data.classById(id),
      enemyById: (id: string) => Data.enemy(id),
    };
    const state = GameState.get();
    const back = () => this.backToWorld(outcome);

    if (outcome === 'fled') {
      GameState.replace(applyFled(state, this.battle.party));
      return back();
    }
    if (outcome === 'defeat') {
      const r = applyDefeat(state, this.battle.party, deps);
      GameState.replace(r.state);
      this.autosave();
      this.closers.push(
        openResultScreen(
          t('battle.defeatTitle'),
          [{ lines: [t('battle.defeatText', { n: r.conchasLost })] }],
          back,
        ),
      );
      return;
    }

    const rng = new Rng(`${state.seedRoot}:loot:${state.stats.battlesWon}`);
    const r = applyVictory(state, this.battle.party, this.battle.enemies, deps, rng);
    let next = r.state;
    if (this.init_.winFlag)
      next = { ...next, flags: { ...next.flags, [this.init_.winFlag]: true } };
    GameState.replace(next);
    this.autosave();

    const sections: ResultSection[] = [];
    const restored = [
      ...new Set(
        this.battle.enemies
          .filter((e) => e.hp <= 0)
          .flatMap((e) => Data.enemy(e.enemyId ?? '').restoredLine ?? []),
      ),
    ];
    if (restored.length) sections.push({ lines: restored, highlight: true });
    sections.push({
      lines: [
        ...Object.entries(r.xp).map(([id, xp]) =>
          t('battle.xpLine', { name: GameState.character(id).name, xp }),
        ),
        t('battle.conchasLine', { n: r.conchas }),
      ],
    });
    for (const lv of r.levelUps) {
      const c = lv.character;
      const grown = (Object.keys(lv.statsAfter) as (keyof typeof lv.statsAfter)[])
        .filter((k) => lv.statsAfter[k] > lv.statsBefore[k])
        .map((k) => `${t(`stats.${k}.short`)} ${lv.statsBefore[k]}→${lv.statsAfter[k]}`);
      sections.push({
        title: t('battle.levelUpTitle', {
          name: c.name,
          level: formatLevel(c.level, c.bondLevel, Data.progression().maxLevel),
        }),
        lines: [grown.join('  '), t('battle.freePoints', { n: lv.freePointsGained })].filter(
          Boolean,
        ),
        highlight: true,
      });
    }
    this.closers.push(openResultScreen(t('battle.victory'), sections, back));
  }

  private autosave(): void {
    void getSaveManager()
      .autosave(GameState.get())
      .catch((err: unknown) => console.error('[autosave]', err));
  }

  private backToWorld(outcome: 'victory' | 'defeat' | 'fled'): void {
    if (!this.alive) return;
    const data: BattleReturn = { battle: { outcome, mapEnemyKey: this.init_.mapEnemyKey } };
    this.cameras.main.fadeOut(Data.battle().timing.transitionMs);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () =>
      this.scene.start(SCENE_KEYS.world, data),
    );
  }
}
