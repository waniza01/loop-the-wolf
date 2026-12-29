/** How the characters move on screen. These numbers never change the rules. */
export const MOTION = {
  /** Seconds to catch up with the true position, to start or stop walking, and to turn round. */
  glide: 0.07,
  settle: 0.1,
  turn: 0.075,
  /** Scarves, ears and tails: how strongly they are pulled, and how quickly they come to rest. */
  drag: { pull: 95, rest: 8.5, fullSpeed: 4.5 },
  /** Stretching and squashing around a hop. */
  bounce: { pull: 210, rest: 13, jump: 3.4, land: 4.6 },
  blinkSeconds: 0.17,
} as const;

/** How far the legs turn for each square walked. */
export const STRIDE = { shepherd: 3.4, lamb: 3.2, wolf: 5.2 } as const;
