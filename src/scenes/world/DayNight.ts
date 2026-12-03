/**
 * Luz do dia/noite (retângulo colorido por cima do mapa) e o efeito do
 * Desbotar (dessaturação da câmera, com transição suave).
 */
import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../../constants';
import type { WorldFile } from '../../schemas/world';
import { tintAt } from '../../systems/time/clock';

/** Fica acima de tudo do mapa (sprites usam a coordenada y como depth). */
const LIGHT_DEPTH = 1_000_000;

export class DayNight {
  private readonly light: Phaser.GameObjects.Rectangle;
  private readonly fade: Phaser.Filters.ColorMatrix;
  private fadeTween: Phaser.Tweens.Tween | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly cfg: WorldFile,
    private readonly indoor: boolean,
    faded: boolean,
  ) {
    this.light = scene.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0xffffff, 0)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(LIGHT_DEPTH);
    const cam = scene.cameras.main;
    this.fade = cam.filters.internal.addColorMatrix();
    this.fade.colorMatrix.desaturate();
    this.applyFade(faded ? this.fadedAmount() : 0);
  }

  update(minute: number): void {
    const { color, alpha } = tintAt(minute, this.cfg.dayNight.tint);
    const a = this.indoor ? alpha * this.cfg.dayNight.indoorStrength : alpha;
    this.light.setFillStyle(color, a);
    this.light.setVisible(a > 0.001);
  }

  setFaded(faded: boolean): void {
    this.fadeTween?.stop();
    const state = { v: this.fade.colorMatrix.alpha };
    this.fadeTween = this.scene.tweens.add({
      targets: state,
      v: faded ? this.fadedAmount() : 0,
      duration: this.cfg.desbotar.tweenMs,
      onUpdate: () => this.applyFade(state.v),
    });
  }

  private fadedAmount(): number {
    return 1 - this.cfg.desbotar.fadedSaturation;
  }

  private applyFade(amount: number): void {
    this.fade.colorMatrix.alpha = amount;
    // Sem dessaturação o filtro fica desligado (custo zero).
    this.fade.setActive(amount > 0.001);
  }
}
