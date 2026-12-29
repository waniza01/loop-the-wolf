import { SHEPHERD } from '../config/rules';
import { ACTORS, type Actor, type Move } from './actors';
import { parseCommands, type Command } from './commands';
import { LEFT, RIGHT, type Dir } from './direction';
import { Board, type LevelData } from './level';
import { Trail } from './trail';

export type Status = 'playing' | 'won' | 'lost';
export type LossReason = 'shepherd' | 'lamb' | 'barn';
export type GameEvent = 'step' | 'hop' | 'lambHome' | 'won' | 'lost';

export interface Shepherd { cell: number; heading: Dir; busy: number; move: Move | null }

/** The whole game state. It knows nothing about screens, sound or time in seconds. */
export class World {
  tick = 0;
  status: Status = 'playing';
  lossReason: LossReason | null = null;
  hopCooldown = 0;
  steps = 0;
  onEvent: ((event: GameEvent) => void) | null = null;

  private constructor(
    readonly board: Board,
    readonly trail: Trail,
    readonly shepherd: Shepherd,
    readonly actors: Actor[],
  ) {}

  static create(level: LevelData | Board): World {
    const board = level instanceof Board ? level : new Board(level);
    const trail = Trail.forBoard(board);
    for (const [x, y, path] of board.data.trails ?? []) {
      let cell = y * board.width + x;
      for (const dir of parseCommands(path) as Dir[]) {
        trail.lay(cell, dir, 0);
        cell = board.neighbour(cell, dir);
      }
    }
    const actors = board.animals.map(({ kind, cell }): Actor => ({
      kind, cell, heading: RIGHT, cooldown: ACTORS[kind].ticksPerStep, waited: 0, awake: false, home: false, move: null,
    }));
    return new World(board, trail, { cell: board.start, heading: firstLook(board), busy: 0, move: null }, actors);
  }

  clone(): World {
    const copy = new World(this.board, this.trail.clone(), { ...this.shepherd }, this.actors.map((a) => ({ ...a })));
    copy.tick = this.tick;
    copy.status = this.status;
    copy.lossReason = this.lossReason;
    copy.hopCooldown = this.hopCooldown;
    copy.steps = this.steps;
    return copy;
  }

  get lambs(): Actor[] { return this.actors.filter((a) => a.kind === 'lamb'); }
  get wolves(): Actor[] { return this.actors.filter((a) => a.kind === 'wolf'); }
  get shepherdIsFree(): boolean { return this.shepherd.busy === 0; }
  get canHop(): boolean { return this.shepherdIsFree && this.hopCooldown === 0; }

  /** The closed loop a wolf is running in right now, or null. */
  ringOf(wolf: Actor): number[] | null {
    const { ring } = this.trail.follow(wolf.cell, wolf.heading, this.tick);
    return ring?.includes(wolf.cell) ? ring : null;
  }

  advance(command: Command | null): void {
    this.tick++;
    if (this.status !== 'playing') return;
    if (this.hopCooldown > 0) this.hopCooldown--;
    if (this.shepherd.busy > 0) this.shepherd.busy--;
    else if (command === 'wait') this.shepherd.busy = SHEPHERD.ticksPerStep - 1;
    else if (command === 'hop') this.hop();
    else if (command !== null) this.walk(command);
    for (const actor of this.actors) this.moveActor(actor);
  }

  private walk(dir: Dir): void {
    const { shepherd, board } = this;
    shepherd.heading = dir;
    const next = board.neighbour(shepherd.cell, dir);
    if (next < 0) return;
    this.trail.lay(shepherd.cell, dir, this.tick);
    this.moveShepherd(next, SHEPHERD.ticksPerStep, false);
    this.onEvent?.('step');
  }

  private hop(): void {
    const { shepherd, board } = this;
    const over = board.neighbour(shepherd.cell, shepherd.heading);
    const landing = over < 0 ? -1 : board.neighbour(over, shepherd.heading);
    if (landing < 0 || this.hopCooldown > 0) return;
    this.hopCooldown = SHEPHERD.hopCooldown;
    this.moveShepherd(landing, SHEPHERD.ticksPerHop, true);
    this.onEvent?.('hop');
  }

  private moveShepherd(to: number, duration: number, leap: boolean): void {
    this.shepherd.move = { from: this.shepherd.cell, startedAt: this.tick, duration, leap };
    this.shepherd.cell = to;
    this.shepherd.busy = duration - 1;
    this.steps++;
    this.checkDanger();
  }

  private moveActor(actor: Actor): void {
    if (actor.home || this.status !== 'playing' || --actor.cooldown > 0) return;
    const rule = ACTORS[actor.kind];
    actor.cooldown = rule.ticksPerStep;
    const next = rule.decide(this, actor);
    if (!next || this.isTaken(next.cell, actor)) return;
    if (this.board.isSlippery(actor.cell)) actor.cooldown = rule.ticksPerSlide;
    this.trail.refresh(actor.cell, this.tick);
    actor.move = { from: actor.cell, startedAt: this.tick, duration: actor.cooldown, leap: next.leap ?? false };
    Object.assign(actor, { cell: next.cell, heading: next.heading, waited: 0, awake: true });
    if (actor.kind === 'lamb' && actor.cell === this.board.barn) this.bringHome(actor);
    this.checkDanger();
  }

  private isTaken(cell: number, by: Actor): boolean {
    return this.actors.some((other) => other !== by && !other.home && other.kind === by.kind && other.cell === cell);
  }

  private bringHome(lamb: Actor): void {
    lamb.home = true;
    this.onEvent?.('lambHome');
    if (this.lambs.every((l) => l.home)) this.finish('won', null);
  }

  private checkDanger(): void {
    for (const wolf of this.actors) {
      if (wolf.kind !== 'wolf') continue;
      if (wolf.cell === this.shepherd.cell) this.finish('lost', 'shepherd');
      else if (wolf.cell === this.board.barn) this.finish('lost', 'barn');
      else if (this.actors.some((a) => a.kind === 'lamb' && !a.home && a.cell === wolf.cell)) this.finish('lost', 'lamb');
    }
  }

  private finish(status: 'won' | 'lost', reason: LossReason | null): void {
    if (this.status !== 'playing') return;
    this.status = status;
    this.lossReason = reason;
    this.onEvent?.(status);
  }
}

/** At the start, the shepherd looks towards the nearest lamb. */
function firstLook(board: Board): Dir {
  const lambs = board.animals.filter((animal) => animal.kind === 'lamb').map((animal) => animal.cell);
  const nearest = lambs.sort((a, b) => board.distance(a, board.start) - board.distance(b, board.start))[0];
  return nearest !== undefined && board.column(nearest) < board.column(board.start) ? LEFT : RIGHT;
}
