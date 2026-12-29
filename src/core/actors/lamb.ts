import { LAMB } from '../../config/rules';
import { followTrail } from './follow';
import type { ActorRule } from './types';

export const lamb: ActorRule = {
  symbol: 'l',
  ...LAMB,
  decide(world, self) {
    const next = followTrail(world, self);
    const shepherdInWay = next?.cell === world.shepherd.cell && next.cell !== world.board.barn;
    return shepherdInWay ? null : next;
  },
};
