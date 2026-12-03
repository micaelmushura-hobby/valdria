/**
 * Mundo explorável (Marco 2): mapa do Tiled carregado sob demanda, jogador
 * andando no grid, NPCs com horário, diálogos, portas, relógio e descanso.
 */
import Phaser from 'phaser';
import { SCENE_KEYS } from '../constants';
import { Data } from '../core/DataRegistry';
import { events } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { t } from '../core/i18n';
import type { ActionEvent } from '../core/Input';
import { Rng } from '../core/Rng';
import { Walker } from '../entities/Walker';
import { FACINGS, facingToward, stepFrom, type Facing } from '../systems/world/grid';
import { isBlocked, objectsAt, parseTiledMap, type WorldMap } from '../systems/world/map';
import { hasFocus, pushFocus } from '../ui/focus';
import { mountHud, type Hud } from '../ui/Hud';
import { openMainMenu, type MainMenuOption } from '../ui/MainMenu';
import { isTouchDevice, mountTouchControls } from '../ui/TouchControls';
import { textureKeys } from '../utils/placeholders';
import type { BattleReturn } from './BattleScene';
import { DayNight } from './world/DayNight';
import { EnemyController, rememberDefeat, type MapEnemy } from './world/EnemyController';
import { startEncounter } from './world/encounters';
import { startDialogue } from './world/dialogue';
import { handleMenuOption } from './world/menuActions';
import { setupCamera, startPosition } from './world/placement';
import { NpcController } from './world/NpcController';
import { PlayerControl } from './world/PlayerControl';
import { openRestMenu } from './world/rest';
import { WorldClock } from './world/WorldClock';

const TILESET_KEY = 'tileset:placeholder';
const mapKey = (id: string) => `map:${id}`;

interface WorldInit extends Partial<BattleReturn> {
  /** Spawn nomeado do mapa (vindo de uma porta). */
  spawn?: string;
}

export class WorldScene extends Phaser.Scene {
  private map!: WorldMap;
  private player!: Walker;
  private npcs!: NpcController;
  private enemies!: EnemyController;
  private graceMs = 0;
  private light!: DayNight;
  private hud!: Hud;
  private closers: (() => void)[] = [];
  private spawnName: string | undefined;
  private baseFocus: (e: ActionEvent) => void = () => undefined;
  private control!: PlayerControl;
  private clock!: WorldClock;
  private busy = false;
  /** Debug (dev): inverte o desbotado da região. Sobrevive a trocas de mapa. */
  private static debugFadeFlip = false;

  constructor() {
    super({ key: SCENE_KEYS.world });
  }

  init(data: WorldInit): void {
    this.spawnName = data.spawn;
    this.graceMs = 0;
    if (data.battle) {
      this.graceMs = Data.battle().postBattleGraceMs;
      if (data.battle.outcome === 'victory' && data.battle.mapEnemyKey) {
        rememberDefeat(data.battle.mapEnemyKey);
      }
    }
    this.closers = [];
    this.busy = false;
  }

  preload(): void {
    const { mapId } = GameState.get().location;
    if (!this.textures.exists(TILESET_KEY)) {
      this.load.image(TILESET_KEY, 'assets/tilesets/placeholder.png');
    }
    if (!this.cache.tilemap.exists(mapKey(mapId))) {
      this.load.tilemapTiledJSON(mapKey(mapId), `assets/maps/${mapId}.json`);
    }
  }

  create(): void {
    events.emit('scene:started', { key: SCENE_KEYS.world });
    const state = GameState.get();
    const cfg = Data.world();
    const mapId = state.location.mapId;
    const cached = this.cache.tilemap.get(mapKey(mapId)) as { data: unknown };
    this.map = parseTiledMap(mapId, cached.data);

    const tm = this.make.tilemap({ key: mapKey(mapId) });
    const tileset = tm.addTilesetImage('placeholder', TILESET_KEY);
    if (tileset) tm.createLayer('ground', tileset, 0, 0);

    const start = startPosition(this.map, GameState.get().location, this.spawnName);
    this.player = new Walker(
      this,
      textureKeys.mapChar(GameState.leader().classId),
      start.x,
      start.y,
      start.facing,
      this.map.tileSize,
    );
    this.control = new PlayerControl(this.player);
    this.saveLocation();

    const rng = new Rng(state.seedRoot).fork(`npc:${mapId}:${state.clock.day}`);
    this.npcs = new NpcController(
      this,
      this.map,
      cfg,
      rng,
      (x, y) => this.walkable(x, y),
      (flag) => Boolean(GameState.get().flags[flag]),
    );
    this.enemies = new EnemyController(
      this,
      this.map,
      rng.fork('enemies'),
      state.flags,
      (x, y) => this.walkable(x, y) && !this.npcs.at(x, y),
      this.graceMs,
    );

    const region = Data.regionOfMap(mapId);
    const faded = region.fadedAtStart && !state.regionsRestored.includes(region.id);
    this.light = new DayNight(this, cfg, this.map.indoor, faded !== WorldScene.debugFadeFlip);
    setupCamera(this.cameras.main, this.map, this.player.sprite);

    this.hud = mountHud(() => this.openMenu());
    this.hud.setPlace(t(`maps.${mapId}`));
    this.clock = new WorldClock(this.light, this.npcs, this.hud);
    if (isTouchDevice()) {
      document.body.classList.add('touch');
      this.closers.push(mountTouchControls(cfg.movement.touchRunHoldMs));
    }

    this.baseFocus = (e) => this.onAction(e);
    const release = pushFocus(this.baseFocus);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      while (this.closers.length) this.closers.pop()?.();
      release();
      this.hud.destroy();
      this.npcs.destroy();
      this.enemies.destroy();
    });
    this.cameras.main.fadeIn(cfg.transitions.fadeMs);
  }

  override update(time: number, delta: number): void {
    GameState.addPlayTime(delta / 1000);
    const free = !this.busy && hasFocus(this.baseFocus);
    this.npcs.update(delta, !free);
    const p = this.player;
    const contact = this.enemies.update(delta, !free, {
      x: p.tileX,
      y: p.tileY,
      facing: p.facing,
      moving: p.moving,
    });
    if (contact && free) return this.fight(contact.enemy, contact.opening);
    if (!free) return;
    this.clock.tick(delta);
    this.control.update(
      time,
      delta,
      (x, y) => this.walkable(x, y) && !this.npcs.at(x, y) && !this.enemies.at(x, y),
      () => {
        this.saveLocation();
        return this.checkWarp();
      },
    );
  }

  // ---------- Entrada ----------

  private onAction(e: ActionEvent): void {
    if (this.busy) return;
    if ((FACINGS as readonly string[]).includes(e.action)) {
      this.control.onDirection(e.action as Facing, this.time.now);
    } else if (e.action === 'confirm' && !e.repeat) this.interact();
    else if (e.action === 'menu') this.openMenu();
  }

  /** Livre de paredes e do jogador (NPCs checam uns aos outros à parte). */
  private walkable(x: number, y: number): boolean {
    if (isBlocked(this.map, x, y)) return false;
    return !this.player?.occupies(x, y);
  }

  private saveLocation(): void {
    const p = this.player;
    GameState.setLocation({
      regionId: Data.regionOfMap(this.map.id).id,
      mapId: this.map.id,
      x: p.tileX,
      y: p.tileY,
      facing: p.facing,
    });
  }

  // ---------- Interação ----------

  private interact(): void {
    if (this.player.moving) return;
    const front = stepFrom(this.player.tileX, this.player.tileY, this.player.facing);
    const foe = this.enemies.at(front.x, front.y);
    if (foe) return this.fight(foe, 'advantage');
    const npc = this.npcs.at(front.x, front.y);
    if (npc) {
      if (npc.def.turnToPlayer && !npc.walker.moving) {
        npc.walker.face(
          facingToward(npc.walker.tileX, npc.walker.tileY, this.player.tileX, this.player.tileY),
        );
      }
      return this.talk(npc.def.dialogue);
    }
    for (const o of objectsAt(this.map, front.x, front.y)) {
      if (o.type === 'sign') return this.talk(String(o.props.dialogue));
      if (o.type === 'rest') return this.rest();
    }
  }

  private fight(enemy: MapEnemy, opening: 'advantage' | 'disadvantage' | undefined): void {
    if (this.busy) return;
    this.busy = true;
    startEncounter(this, enemy, opening);
  }

  private talk(dialogueId: string): void {
    this.open((close) => startDialogue(dialogueId, this.clock.night, close));
  }

  private rest(): void {
    this.busy = true;
    openRestMenu(this, {
      open: (opener) => this.open(opener),
      onDone: () => {
        this.busy = false;
        this.clock.jump();
      },
    });
  }

  private checkWarp(): boolean {
    const warp = objectsAt(this.map, this.player.tileX, this.player.tileY).find(
      (o) => o.type === 'warp',
    );
    if (!warp) return false;
    const to = String(warp.props.to);
    const spawn = String(warp.props.spawn);
    this.busy = true;
    GameState.setLocation({
      ...GameState.get().location,
      regionId: Data.regionOfMap(to).id,
      mapId: to,
    });
    this.cameras.main.fadeOut(Data.world().transitions.fadeMs);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () =>
      this.scene.restart({ spawn } satisfies WorldInit),
    );
    return true;
  }

  // ---------- Menus ----------

  /** Abre um overlay e registra como fechá-lo. */
  private open(opener: (close: () => void) => () => void): void {
    let closeFn: () => void = () => undefined;
    const close = () => {
      closeFn();
      this.closers = this.closers.filter((c) => c !== close);
    };
    this.closers.push(close);
    closeFn = opener(close);
  }

  private openMenu(): void {
    if (this.busy || !hasFocus(this.baseFocus)) return;
    this.open((close) => openMainMenu((option) => this.onMenu(option, close)));
  }

  private onMenu(option: MainMenuOption, closeMenu: () => void): void {
    handleMenuOption(option, {
      open: (opener: (close: () => void) => () => void) => this.open(opener),
      closeMenu,
      toTitle: () => this.scene.start(SCENE_KEYS.title),
      onClockJump: () => this.clock.jump(),
      toggleFade: () => this.toggleDebugFade(),
    });
  }

  private toggleDebugFade(): void {
    WorldScene.debugFadeFlip = !WorldScene.debugFadeFlip;
    const region = Data.regionOfMap(this.map.id);
    const faded = region.fadedAtStart && !GameState.get().regionsRestored.includes(region.id);
    this.light.setFaded(faded !== WorldScene.debugFadeFlip);
  }
}
