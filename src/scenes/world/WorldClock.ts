/** Relógio do mundo: avança o tempo e atualiza luz, NPCs e HUD. */
import { Data } from '../../core/DataRegistry';
import { GameState } from '../../core/GameState';
import {
  advanceClock,
  formatClock,
  gameMinutesPerRealSecond,
  isNight,
} from '../../systems/time/clock';
import type { Hud } from '../../ui/Hud';
import type { DayNight } from './DayNight';
import type { NpcController } from './NpcController';

export class WorldClock {
  private minuteAcc = 0;
  night: boolean;

  constructor(
    private readonly light: DayNight,
    private readonly npcs: NpcController,
    private readonly hud: Hud,
  ) {
    const { minute } = GameState.get().clock;
    const dn = Data.world().dayNight;
    this.night = isNight(minute, dn.nightStart, dn.nightEnd);
    this.npcs.setNight(this.night);
    this.light.update(minute);
    this.refresh();
  }

  tick(delta: number): void {
    this.minuteAcc +=
      (delta / 1000) * gameMinutesPerRealSecond(Data.progression().clock.realMinutesPerGameDay);
    if (this.minuteAcc < 1) return;
    const whole = Math.floor(this.minuteAcc);
    this.minuteAcc -= whole;
    GameState.setClock(advanceClock(GameState.get().clock, whole));
    this.jump();
  }

  /** Atualiza luz, NPCs e HUD depois de o relógio mudar. */
  jump(): void {
    const { minute } = GameState.get().clock;
    const dn = Data.world().dayNight;
    this.light.update(minute);
    const night = isNight(minute, dn.nightStart, dn.nightEnd);
    if (night !== this.night) {
      this.night = night;
      this.npcs.setNight(night);
    }
    this.refresh();
  }

  refresh(): void {
    const { day, minute } = GameState.get().clock;
    this.hud.setClock(day, formatClock(minute));
  }
}
