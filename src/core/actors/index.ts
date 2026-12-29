import { lamb } from './lamb';
import type { Actor, ActorRule } from './types';
import { wolf } from './wolf';

export type { Actor, Move } from './types';
export type ActorKind = Actor['kind'];

/** To add a new animal, write one rule file and add it here. */
export const ACTORS: Record<ActorKind, ActorRule> = { lamb, wolf };
export const ACTOR_KINDS = Object.keys(ACTORS) as ActorKind[];
