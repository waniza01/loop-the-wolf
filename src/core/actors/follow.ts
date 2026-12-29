import { NONE } from '../direction';
import type { World } from '../world';
import type { Actor, Decision } from './types';

/** Shared by every animal: take the next square along the footprints. */
export function followTrail(world: World, self: Actor): Decision | null {
  const heading = world.trail.exit(self.cell, self.heading, world.tick);
  return heading === NONE ? null : { cell: world.board.neighbour(self.cell, heading), heading };
}
