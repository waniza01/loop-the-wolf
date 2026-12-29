import { WOLF } from '../../config/rules';
import { NONE } from '../direction';
import type { World } from '../world';
import { followTrail } from './follow';
import type { Actor, ActorRule, Decision } from './types';

export const wolf: ActorRule = {
  symbol: 'w',
  ticksPerStep: WOLF.ticksPerStep,
  ticksPerSlide: WOLF.ticksPerSlide,
  decide(world, self) {
    const next = followTrail(world, self);
    if (next) return next;
    self.waited += self.cooldown;
    return sniffOut(world, self);
  },
};

/** At a dead end: step onto prints next to it, or after a while leap to prints further away. */
function sniffOut(world: World, self: Actor): Decision | null {
  const { board, trail, tick } = world;
  const range = self.awake && self.waited >= WOLF.patience ? WOLF.leapRange : 1;
  let best = -1;
  let bestDistance = Infinity;
  for (let cell = 0; cell < board.tiles.length; cell++) {
    if (trail.at(cell, tick) === NONE) continue;
    const distance = board.distance(cell, self.cell);
    if (distance < 1 || distance > range || distance > bestDistance) continue;
    if (distance === bestDistance && trail.laidAt(cell) <= trail.laidAt(best)) continue;
    // Prints that only lead back to this dead end are no use.
    if (trail.follow(cell, self.heading, tick).cells.includes(self.cell)) continue;
    best = cell;
    bestDistance = distance;
  }
  return best < 0 ? null : { cell: best, heading: self.heading, leap: bestDistance > 1 };
}
