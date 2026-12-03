/**
 * Inimigos visíveis no mapa (docs/04 §1): passeiam perto de "casa", perseguem
 * o jogador quando o veem e começam a luta ao encostar. Encostar por trás do
 * jogador = desvantagem; o jogador acertar primeiro = vantagem.
 */
import type Phaser from 'phaser';
import { Data } from '../../core/DataRegistry';
import type { Rng } from '../../core/Rng';
import { Walker } from '../../entities/Walker';
import type { EnemyDef } from '../../schemas/battle';
import { opposite, stepFrom, type Facing } from '../../systems/world/grid';
import type { WorldMap } from '../../systems/world/map';
import { wanderPause, wanderStep } from '../../systems/world/npcAi';
import { textureKeys } from '../../utils/placeholders';

export interface MapEnemy {
  key: string;
  def: EnemyDef;
  level: number;
  count: number;
  once?: string;
  walker: Walker;
  homeX: number;
  homeY: number;
  waitMs: number;
  chasing: boolean;
}

export interface Contact {
  enemy: MapEnemy;
  opening?: 'disadvantage';
}

/** Lembra, por visita ao mapa, quais inimigos já foram vencidos. */
const visit = { mapId: '', defeated: new Set<string>() };

export function rememberDefeat(key: string): void {
  visit.defeated.add(key);
}

export class EnemyController {
  readonly enemies: MapEnemy[] = [];
  private graceMs: number;

  constructor(
    scene: Phaser.Scene,
    map: WorldMap,
    private readonly rng: Rng,
    flags: Readonly<Record<string, unknown>>,
    private readonly isFree: (x: number, y: number) => boolean,
    graceMs: number,
  ) {
    if (visit.mapId !== map.id) {
      visit.mapId = map.id;
      visit.defeated.clear();
    }
    this.graceMs = graceMs;
    for (const o of map.objects) {
      if (o.type !== 'enemy') continue;
      const key = `${map.id}:${o.id}`;
      const once = typeof o.props.once === 'string' ? o.props.once : undefined;
      if (visit.defeated.has(key) || (once && flags[once])) continue;
      const def = Data.enemy(String(o.props.enemy));
      const walker = new Walker(
        scene,
        textureKeys.mapEnemy(def.id),
        o.x,
        o.y,
        'down',
        map.tileSize,
      );
      this.enemies.push({
        key,
        def,
        level: Number(o.props.level ?? 1),
        count: Number(o.props.count ?? 1),
        once,
        walker,
        homeX: o.x,
        homeY: o.y,
        waitMs: wanderPause(
          rng,
          Data.world().npcWander.pauseMinMs,
          Data.world().npcWander.pauseMaxMs,
        ),
        chasing: false,
      });
    }
  }

  at(x: number, y: number): MapEnemy | undefined {
    return this.enemies.find((e) => e.walker.occupies(x, y));
  }

  /** Avança passeio/perseguição. Devolve o contato com o jogador, se houver. */
  update(
    deltaMs: number,
    paused: boolean,
    player: { x: number; y: number; facing: Facing; moving: boolean },
  ): Contact | undefined {
    const world = Data.world();
    const battle = Data.battle();
    this.graceMs = Math.max(0, this.graceMs - deltaMs);
    for (const e of this.enemies) {
      const speed = e.chasing ? e.def.mapSpeed : world.movement.npcTilesPerSec;
      e.walker.update(deltaMs / 1000, speed);
      if (paused || e.walker.moving) continue;

      const dist = Math.abs(e.walker.tileX - player.x) + Math.abs(e.walker.tileY - player.y);
      if (this.graceMs === 0 && dist === 1 && !player.moving) {
        const behind = stepFrom(player.x, player.y, opposite(player.facing));
        const fromBehind = behind.x === e.walker.tileX && behind.y === e.walker.tileY;
        return { enemy: e, opening: fromBehind ? 'disadvantage' : undefined };
      }
      const fromHome = Math.abs(e.walker.tileX - e.homeX) + Math.abs(e.walker.tileY - e.homeY);
      e.chasing = this.graceMs === 0 && dist <= e.def.sight && fromHome <= battle.chaseLeash;
      const canEnter = (x: number, y: number) => this.isFree(x, y) && !this.at(x, y);
      if (e.chasing) {
        this.stepToward(e, player.x, player.y, canEnter);
        continue;
      }
      e.waitMs -= deltaMs;
      if (e.waitMs > 0) continue;
      e.waitMs = wanderPause(this.rng, world.npcWander.pauseMinMs, world.npcWander.pauseMaxMs);
      // Longe de casa (depois de perseguir): volta.
      if (fromHome > world.npcWander.radius) {
        this.stepToward(e, e.homeX, e.homeY, canEnter);
        continue;
      }
      const dir = wanderStep(this.rng, {
        x: e.walker.tileX,
        y: e.walker.tileY,
        homeX: e.homeX,
        homeY: e.homeY,
        radius: world.npcWander.radius,
        canEnter,
      });
      if (dir) e.walker.tryStep(dir, () => true);
    }
    return undefined;
  }

  private stepToward(
    e: MapEnemy,
    tx: number,
    ty: number,
    canEnter: (x: number, y: number) => boolean,
  ): void {
    const dx = tx - e.walker.tileX;
    const dy = ty - e.walker.tileY;
    const h: Facing | undefined = dx > 0 ? 'right' : dx < 0 ? 'left' : undefined;
    const v: Facing | undefined = dy > 0 ? 'down' : dy < 0 ? 'up' : undefined;
    const order = Math.abs(dx) >= Math.abs(dy) ? [h, v] : [v, h];
    for (const dir of order) {
      if (dir && e.walker.tryStep(dir, canEnter)) return;
    }
  }

  destroy(): void {
    for (const e of this.enemies) e.walker.destroy();
    this.enemies.length = 0;
  }
}
