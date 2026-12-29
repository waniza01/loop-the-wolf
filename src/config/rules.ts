/** Every number that changes how the game feels. Times are in ticks. */
export const TICK_MS = 85;
export const WATCH_TICK_MS = 110;

export const SHEPHERD = {
  ticksPerStep: 2,
  ticksPerHop: 4,
  hopCooldown: 14,
} as const;

export const LAMB = {
  ticksPerStep: 6,
  ticksPerSlide: 3,
} as const;

export const WOLF = {
  ticksPerStep: 5,
  ticksPerSlide: 3,
  /** How long a wolf sniffs at the end of a trail before it leaps to another one. */
  patience: 16,
  leapRange: 5,
} as const;

/** Extra ticks a tested solution waits after each step, so a person can keep up. */
export const HUMAN_PACE = 1;

/** Steps allowed for 3 and 2 stars, as a multiple of the tested solution. */
export const STAR_LIMITS = [1.15, 1.6] as const;
