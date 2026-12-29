import type { Dir } from '../direction';
import type { World } from '../world';

/** One move from square to square. The view uses it to draw smooth motion. */
export interface Move {
  readonly from: number;
  readonly startedAt: number;
  readonly duration: number;
  readonly leap: boolean;
}

export interface Actor {
  kind: 'lamb' | 'wolf';
  cell: number;
  heading: Dir;
  cooldown: number;
  waited: number;
  awake: boolean;
  home: boolean;
  move: Move | null;
}

export interface Decision { cell: number; heading: Dir; leap?: boolean }

/** What makes one kind of animal different from another. */
export interface ActorRule {
  readonly symbol: string;
  readonly ticksPerStep: number;
  readonly ticksPerSlide: number;
  decide(world: World, self: Actor): Decision | null;
}
