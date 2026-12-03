/**
 * Personagem que anda de tile em tile (jogador e NPCs). O movimento é suave
 * entre tiles; a lógica de "pode entrar?" fica com quem chama.
 */
import type Phaser from 'phaser';
import { stepFrom, type Facing } from '../systems/world/grid';

/** Quanto o sprite "pula" a cada passo (px). */
const BOB_PX = 1;

export class Walker {
  readonly sprite: Phaser.GameObjects.Sprite;
  tileX: number;
  tileY: number;
  facing: Facing;
  private target: { x: number; y: number } | undefined;
  private progress = 0;
  /** Sobra do último passo, para emendar passos sem engasgar. */
  private carry = 0;

  constructor(
    scene: Phaser.Scene,
    texture: string,
    x: number,
    y: number,
    facing: Facing,
    private readonly tileSize: number,
  ) {
    this.tileX = x;
    this.tileY = y;
    this.facing = facing;
    this.sprite = scene.add.sprite(0, 0, texture, facing).setOrigin(0.5, 1);
    this.place();
  }

  get moving(): boolean {
    return this.target !== undefined;
  }

  /** Tiles que este personagem ocupa agora (o atual e, andando, o destino). */
  occupies(x: number, y: number): boolean {
    return (this.tileX === x && this.tileY === y) || (this.target?.x === x && this.target.y === y);
  }

  face(facing: Facing): void {
    this.facing = facing;
    this.sprite.setFrame(facing);
  }

  /** Começa um passo se `canEnter` deixar. Sempre vira para a direção. */
  tryStep(facing: Facing, canEnter: (x: number, y: number) => boolean): boolean {
    this.face(facing);
    if (this.target) return false;
    const next = stepFrom(this.tileX, this.tileY, facing);
    if (!canEnter(next.x, next.y)) return false;
    this.target = next;
    this.progress = this.carry;
    this.carry = 0;
    this.place();
    return true;
  }

  /** Avança o passo atual. Devolve true no quadro em que chega ao tile. */
  update(deltaSec: number, tilesPerSec: number): boolean {
    if (!this.target) {
      this.carry = 0;
      return false;
    }
    this.progress += deltaSec * tilesPerSec;
    if (this.progress >= 1) {
      this.tileX = this.target.x;
      this.tileY = this.target.y;
      this.target = undefined;
      this.carry = Math.min(this.progress - 1, 0.99);
      this.progress = 0;
      this.place();
      return true;
    }
    this.place();
    return false;
  }

  setTile(x: number, y: number, facing?: Facing): void {
    this.tileX = x;
    this.tileY = y;
    this.target = undefined;
    this.progress = 0;
    if (facing) this.face(facing);
    this.place();
  }

  setVisible(visible: boolean): void {
    this.sprite.setVisible(visible);
  }

  destroy(): void {
    this.sprite.destroy();
  }

  private place(): void {
    const ts = this.tileSize;
    let x = this.tileX;
    let y = this.tileY;
    if (this.target) {
      x += (this.target.x - this.tileX) * this.progress;
      y += (this.target.y - this.tileY) * this.progress;
    }
    const bob = this.target && this.progress > 0.25 && this.progress < 0.75 ? BOB_PX : 0;
    // Arredonda para não borrar o pixel art.
    this.sprite.setPosition(Math.round(x * ts + ts / 2), Math.round(y * ts + ts) - bob);
    this.sprite.setDepth(y * ts + ts);
  }
}
