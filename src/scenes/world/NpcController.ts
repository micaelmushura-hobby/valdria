/** NPCs de um mapa: criação, horário (dia/noite) e passeio aleatório. */
import type Phaser from 'phaser';
import { Data } from '../../core/DataRegistry';
import type { Rng } from '../../core/Rng';
import { Walker } from '../../entities/Walker';
import type { NpcDef, NpcSchedule, WorldFile } from '../../schemas/world';
import { isFacing } from '../../systems/world/grid';
import type { WorldMap } from '../../systems/world/map';
import { wanderPause, wanderStep } from '../../systems/world/npcAi';
import { textureKeys } from '../../utils/placeholders';

export interface NpcInstance {
  def: NpcDef;
  walker: Walker;
  homeX: number;
  homeY: number;
  waitMs: number;
  visible: boolean;
}

export function visibleAt(schedule: NpcSchedule, night: boolean): boolean {
  return schedule === 'always' || (schedule === 'night') === night;
}

export class NpcController {
  readonly npcs: NpcInstance[] = [];

  constructor(
    scene: Phaser.Scene,
    map: WorldMap,
    private readonly cfg: WorldFile,
    private readonly rng: Rng,
    /** Tile livre de paredes e do jogador? */
    private readonly isFree: (x: number, y: number) => boolean,
    /** NPCs com `requiresFlag` só aparecem com a flag ligada. */
    private readonly flagOn: (flag: string) => boolean = () => true,
  ) {
    for (const o of map.objects) {
      if (o.type !== 'npc') continue;
      const def = Data.npc(String(o.props.npc));
      const facing = isFacing(o.props.facing) ? o.props.facing : 'down';
      const walker = new Walker(scene, textureKeys.npc(def.id), o.x, o.y, facing, map.tileSize);
      this.npcs.push({
        def,
        walker,
        homeX: o.x,
        homeY: o.y,
        waitMs: wanderPause(rng, cfg.npcWander.pauseMinMs, cfg.npcWander.pauseMaxMs),
        visible: true,
      });
    }
  }

  setNight(night: boolean): void {
    for (const n of this.npcs) {
      const visible =
        visibleAt(n.def.schedule, night) &&
        (!n.def.requiresFlag || this.flagOn(n.def.requiresFlag));
      if (visible === n.visible) continue;
      n.visible = visible;
      // Volta para "casa" ao reaparecer.
      if (visible) n.walker.setTile(n.homeX, n.homeY);
      n.walker.setVisible(visible);
    }
  }

  /** NPC visível que ocupa (x,y). */
  at(x: number, y: number): NpcInstance | undefined {
    return this.npcs.find((n) => n.visible && n.walker.occupies(x, y));
  }

  update(deltaMs: number, paused: boolean): void {
    const speed = this.cfg.movement.npcTilesPerSec;
    for (const n of this.npcs) {
      if (!n.visible) continue;
      n.walker.update(deltaMs / 1000, speed);
      if (paused || n.def.behavior !== 'wander' || n.walker.moving) continue;
      n.waitMs -= deltaMs;
      if (n.waitMs > 0) continue;
      n.waitMs = wanderPause(
        this.rng,
        this.cfg.npcWander.pauseMinMs,
        this.cfg.npcWander.pauseMaxMs,
      );
      const dir = wanderStep(this.rng, {
        x: n.walker.tileX,
        y: n.walker.tileY,
        homeX: n.homeX,
        homeY: n.homeY,
        radius: this.cfg.npcWander.radius,
        canEnter: (x, y) => this.isFree(x, y) && !this.at(x, y),
      });
      if (dir) n.walker.tryStep(dir, () => true);
    }
  }

  destroy(): void {
    for (const n of this.npcs) n.walker.destroy();
    this.npcs.length = 0;
  }
}
