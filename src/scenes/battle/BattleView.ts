/**
 * Parte visual da batalha: fundo, sprites (party à direita, inimigos à
 * esquerda), barras de PV dos inimigos, números de dano e faixas de texto.
 * Cada evento do motor vira uma animação curta (aguardável).
 */
import type Phaser from 'phaser';
import { GAME_WIDTH } from '../../constants';
import { t } from '../../core/i18n';
import type { BattleFile } from '../../schemas/battle';
import type { Battle } from '../../systems/battle/Battle';
import type { BattleEvent, Combatant } from '../../systems/battle/types';
import { ARROW_GLYPH } from '../../ui/battle/ArtsInputBar';
import { textureKeys } from '../../utils/placeholders';

const FIELD_BOTTOM = 184;
const TEXT_STYLE = {
  fontFamily: 'monospace',
  fontSize: '10px',
  color: '#f5ecd7',
  stroke: '#1b1b1b',
  strokeThickness: 3,
} as const;

interface Actor {
  c: Combatant;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  hpFill?: Phaser.GameObjects.Rectangle;
  hpWidth: number;
  fade?: Phaser.Filters.ColorMatrix;
}

export class BattleView {
  private readonly actors = new Map<string, Actor>();
  private readonly banner: Phaser.GameObjects.Text;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly battle: Battle,
    private readonly cfg: BattleFile,
    private readonly speed: () => number,
    fadedEnemies: ReadonlySet<string>,
  ) {
    this.drawBackground();
    const party = battle.party;
    party.forEach((c, i) => {
      const x = GAME_WIDTH - 110 + i * 14;
      const y = 78 + i * 44;
      const sprite = scene.add.image(x, y, textureKeys.battleChar(c.classId ?? '')).setScale(0.75);
      this.actors.set(c.id, { c, sprite, x, y, hpWidth: 0 });
    });
    battle.enemies.forEach((c, i) => {
      const x = 96 + (i % 2) * 52;
      const y = 74 + i * 40;
      const sprite = scene.add.image(x, y, textureKeys.enemyOf(c.enemyId ?? ''));
      const hpWidth = Math.max(24, sprite.width);
      const top = y - sprite.height / 2 - 6;
      scene.add.rectangle(x - hpWidth / 2, top, hpWidth, 3, 0x1b1b1b).setOrigin(0, 0.5);
      const hpFill = scene.add
        .rectangle(x - hpWidth / 2, top, hpWidth, 3, 0xd9534f)
        .setOrigin(0, 0.5);
      const actor: Actor = { c, sprite, x, y, hpFill, hpWidth };
      if (fadedEnemies.has(c.id)) {
        sprite.enableFilters();
        actor.fade = sprite.filters?.internal.addColorMatrix();
        actor.fade?.colorMatrix.desaturate();
      }
      this.actors.set(c.id, actor);
    });
    this.banner = scene.add
      .text(GAME_WIDTH / 2, 40, '', { ...TEXT_STYLE, fontSize: '12px', color: '#f2b544' })
      .setOrigin(0.5)
      .setDepth(10)
      .setVisible(false);
  }

  private drawBackground(): void {
    const g = this.scene.add.graphics();
    g.fillStyle(0x9fc6e0).fillRect(0, 0, GAME_WIDTH, 70);
    g.fillStyle(0x3f7fb0).fillRect(0, 70, GAME_WIDTH, 40);
    g.fillStyle(0x5d93bd).fillRect(0, 104, GAME_WIDTH, 6);
    g.fillStyle(0xe3c88a).fillRect(0, 110, GAME_WIDTH, FIELD_BOTTOM - 110 + 90);
    g.fillStyle(0xd4b676);
    for (let i = 0; i < 40; i++) g.fillRect((i * 53) % GAME_WIDTH, 120 + ((i * 37) % 60), 3, 1);
  }

  private ms(base: number): number {
    return base / this.speed();
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.scene.time.delayedCall(this.ms(ms), resolve));
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => {
      this.scene.tweens.add({ ...config, onComplete: () => resolve() });
    });
  }

  floatText(
    id: string,
    text: string,
    color = '#f5ecd7',
    ms = this.cfg.timing.damageNumberMs,
  ): void {
    const a = this.actors.get(id);
    if (!a) return;
    const label = this.scene.add
      .text(a.x, a.y - a.sprite.displayHeight / 2 - 4, text, { ...TEXT_STYLE, color })
      .setOrigin(0.5, 1)
      .setDepth(20);
    this.scene.tweens.add({
      targets: label,
      y: label.y - 14,
      alpha: { from: 1, to: 0 },
      duration: this.ms(ms),
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  async showBanner(text: string, ms: number): Promise<void> {
    this.banner.setText(text).setVisible(true);
    await this.wait(ms);
    this.banner.setVisible(false);
  }

  private syncHp(id: string, hp: number): void {
    const a = this.actors.get(id);
    if (!a?.hpFill) return;
    a.hpFill.width = Math.max(0, (hp / a.c.hpMax) * a.hpWidth);
  }

  private async lunge(id: string): Promise<void> {
    const a = this.actors.get(id);
    if (!a) return;
    const dir = a.c.side === 'party' ? -1 : 1;
    await this.tween({ targets: a.sprite, x: a.x + dir * 10, duration: this.ms(70), yoyo: true });
  }

  private flash(id: string): void {
    const a = this.actors.get(id);
    if (!a) return;
    this.scene.tweens.add({
      targets: a.sprite,
      alpha: 0.3,
      duration: this.ms(60),
      yoyo: true,
      repeat: 1,
    });
  }

  /** Recupera a cor do inimigo vencido e o faz sumir. */
  private async defeat(id: string): Promise<void> {
    const a = this.actors.get(id);
    if (!a) return;
    if (a.c.side === 'party') {
      a.sprite.setAlpha(0.35);
      return;
    }
    if (a.fade) {
      const state = { v: 1 };
      const fade = a.fade;
      await this.tween({
        targets: state,
        v: 0,
        duration: this.ms(this.cfg.timing.restoreMs),
        onUpdate: () => {
          fade.colorMatrix.alpha = state.v;
        },
      });
    }
    await this.tween({ targets: a.sprite, alpha: 0, x: a.x - 20, duration: this.ms(300) });
  }

  async play(e: BattleEvent, names: { status(id: string): string }): Promise<void> {
    const timing = this.cfg.timing;
    switch (e.type) {
      case 'turn':
        return;
      case 'art': {
        const label = e.supreme ? t('battle.supreme', { name: e.name }) : e.name;
        return this.showBanner(
          e.chained ? `${label} · ${t('battle.chained')}` : label,
          timing.artBannerMs,
        );
      }
      case 'enemyMove':
        return this.showBanner(e.name, timing.eventMs);
      case 'strike': {
        await this.lunge(e.actor);
        if (e.miss) this.floatText(e.target, t('battle.miss'), '#b9ad94');
        else {
          this.flash(e.target);
          const tags = [
            e.crit ? t('battle.crit') : '',
            e.effective ? t(`battle.${e.effective}`) : '',
          ]
            .filter(Boolean)
            .join(' ');
          const arrow = e.arrow ? `${ARROW_GLYPH[e.arrow]} ` : '';
          this.floatText(
            e.target,
            `${arrow}${e.damage}${tags ? ` ${tags}` : ''}`,
            e.crit ? '#f2b544' : '#ffffff',
          );
        }
        this.syncHp(e.target, e.views.find((v) => v.id === e.target)?.hp ?? 0);
        return this.wait(timing.arrowMs);
      }
      case 'status':
        this.floatText(
          e.target,
          e.resisted ? t('battle.resisted') : names.status(e.status),
          e.resisted ? '#b9ad94' : '#c9a0dc',
        );
        return this.wait(timing.eventMs * 0.6);
      case 'statusEnd':
        return;
      case 'dot':
        this.floatText(e.target, `${e.damage}`, '#c9a0dc');
        this.syncHp(e.target, e.views.find((v) => v.id === e.target)?.hp ?? 0);
        return this.wait(timing.eventMs * 0.6);
      case 'heal':
        this.floatText(e.target, `+${e.amount}`, '#8fd16a');
        return this.wait(timing.eventMs * 0.6);
      case 'concentrate':
        this.floatText(e.actor, t('battle.concentrate'), '#9fc6e0');
        return this.wait(timing.eventMs * 0.5);
      case 'skip':
        this.floatText(e.actor, t('battle.skipped', { status: names.status(e.status) }), '#b9ad94');
        return this.wait(timing.eventMs);
      case 'delay':
        this.floatText(e.target, t('battle.delayed'), '#9fc6e0');
        return this.wait(timing.eventMs * 0.5);
      case 'discover':
        return this.showBanner(t('battle.newArt', { name: e.name }), timing.artBannerMs * 2);
      case 'defeated':
        return this.defeat(e.target);
      case 'flee':
        if (e.success && this.actors.get(e.actor)?.c.side === 'enemy') {
          const a = this.actors.get(e.actor);
          if (a)
            await this.tween({ targets: a.sprite, alpha: 0, x: a.x - 40, duration: this.ms(300) });
          return;
        }
        return this.showBanner(
          e.blocked ? t('battle.cantFlee') : e.success ? t('battle.fled') : t('battle.fleeFailed'),
          timing.eventMs * 1.5,
        );
      case 'note':
        return;
    }
  }
}
