/**
 * Controle do jogador no mapa: direção mais recente segurada, toque curto só
 * vira, correr, e passo a passo no grid.
 */
import { Data } from '../../core/DataRegistry';
import { getInput } from '../../core/Input';
import type { Walker } from '../../entities/Walker';
import { FACINGS, type Facing } from '../../systems/world/grid';

export class PlayerControl {
  private lastDir: Facing | undefined;
  private turnUntil = 0;

  constructor(private readonly player: Walker) {}

  /** Uma ação de direção chegou (tecla, controle ou d-pad). */
  onDirection(dir: Facing, now: number): void {
    this.lastDir = dir;
    // Toque curto numa direção nova só vira o personagem.
    if (!this.player.moving && dir !== this.player.facing) {
      this.player.face(dir);
      this.turnUntil = now + Data.world().movement.turnOnlyMs;
    }
  }

  private heldDirection(): Facing | undefined {
    const input = getInput();
    if (this.lastDir && input.isDown(this.lastDir)) return this.lastDir;
    return FACINGS.find((f) => input.isDown(f));
  }

  /**
   * Avança o movimento. `onArrive` roda ao chegar num tile e pode devolver
   * true para parar (ex.: entrou numa porta).
   */
  update(
    time: number,
    delta: number,
    canEnter: (x: number, y: number) => boolean,
    onArrive: () => boolean,
  ): void {
    const move = Data.world().movement;
    const speed = getInput().isDown('run') ? move.runTilesPerSec : move.walkTilesPerSec;
    const wasMoving = this.player.moving;
    if (this.player.update(delta / 1000, speed) && onArrive()) return;
    if (this.player.moving) return;
    const dir = this.heldDirection();
    if (!dir) return;
    if (!wasMoving && dir !== this.player.facing) {
      this.player.face(dir);
      this.turnUntil = time + move.turnOnlyMs;
      return;
    }
    if (!wasMoving && time < this.turnUntil) return;
    this.player.tryStep(dir, canEnter);
  }
}
