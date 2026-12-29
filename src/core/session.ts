import { STAR_LIMITS, TICK_MS, WATCH_TICK_MS } from '../config/rules';
import { isStep, parseCommands, type Command } from './commands';
import type { LevelData } from './level';
import { Replay } from './replay';
import { World } from './world';

export type Mode = 'ready' | 'play' | 'watch' | 'over';

/** One try at a level: turns real time into ticks and decides who gives the commands. */
export class Session {
  world: World;
  mode: Mode = 'ready';
  private replay: Replay | null = null;
  private waiting = 0;
  /** Ticks shown after the end, so the last move can be seen. */
  private afterglow = 0;

  constructor(readonly level: LevelData) { this.world = World.create(level); }

  start(mode: 'play' | 'watch'): void {
    this.world = World.create(this.level);
    this.replay = mode === 'watch' ? new Replay(this.level.solution) : null;
    this.mode = mode;
    this.waiting = 0;
    this.afterglow = 9;
  }

  get tickMs(): number { return this.replay ? WATCH_TICK_MS : TICK_MS; }
  /** How much of the present tick has passed, from 0 to 1. */
  get fraction(): number { return this.running ? Math.min(1, this.waiting / this.tickMs) : 1; }
  get running(): boolean { return this.mode === 'play' || this.mode === 'watch'; }
  get watched(): boolean { return this.replay !== null; }

  update(deltaMs: number, nextCommand: (world: World) => Command | null): void {
    if (!this.running) return;
    this.waiting += deltaMs;
    while (this.waiting >= this.tickMs) {
      this.waiting -= this.tickMs;
      this.world.advance(this.replay ? this.replay.commandFor(this.world) : nextCommand(this.world));
      if (this.world.status !== 'playing' && --this.afterglow <= 0) { this.mode = 'over'; return; }
    }
  }

  /** 1 to 3 stars for a win, compared with the steps of the tested solution. */
  get stars(): number {
    if (this.world.status !== 'won') return 0;
    const best = parseCommands(this.level.solution).filter(isStep).length;
    return 3 - STAR_LIMITS.filter((limit) => this.world.steps > Math.ceil(best * limit)).length;
  }
}
