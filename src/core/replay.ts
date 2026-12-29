import { HUMAN_PACE } from '../config/rules';
import { parseCommands, type Command } from './commands';
import type { World } from './world';

/** Feeds a saved solution to a world, one command at a time, at a pace a person can follow. */
export class Replay {
  private next = 0;
  private rest = 0;
  private readonly commands: Command[];

  constructor(solution: string, private readonly pace = HUMAN_PACE) {
    this.commands = parseCommands(solution);
  }

  commandFor(world: World): Command | null {
    if (!world.shepherdIsFree || this.next >= this.commands.length) return null;
    if (this.rest > 0) { this.rest--; return null; }
    const command = this.commands[this.next]!;
    if (command === 'hop' && !world.canHop) return null;
    this.next++;
    this.rest = this.pace;
    return command;
  }
}

/** Plays a solution to the end and returns the finished world. */
export function playOut(world: World, solution: string, pace = HUMAN_PACE, maxTicks = 3000): World {
  const replay = new Replay(solution, pace);
  while (world.status === 'playing' && world.tick < maxTicks) world.advance(replay.commandFor(world));
  return world;
}
