import { MOTION } from '../config/motion';
import { DOWN, RIGHT, type Dir } from '../core/direction';

/** Where a character should be, as the rules say. */
export interface Target { x: number; y: number; lift: number; heading: Dir }

/** Which drawing to use. Front is walking towards us, back is walking away. */
export type View = 'side' | 'front' | 'back';

/** Everything a character drawing needs to know. */
export interface Pose {
  /** 0 is standing, 1 is walking. */
  walk: number;
  /** Position in the leg cycle, in radians. */
  step: number;
  /** Wind from moving, about 0 to 1. Moves scarves, ears and tails. */
  drag: number;
  lift: number;
  /** Above 0 is stretched, below 0 is squashed. */
  bounce: number;
  blink: number;
  seconds: number;
  view: View;
  /** How far the face is turned sideways: 1 in a side view, near 0 in a front view. */
  look: number;
  /** Direction on the ground: 0 is right, then clockwise in radians, so down is a quarter turn. */
  angle: number;
}

export const RESTING: Pose = { walk: 0, step: 0, drag: 0, lift: 0, bounce: 0, blink: 0, seconds: 0, view: 'side', look: 1, angle: 0 };

const SPRING_STEPS = 4;
const TOO_FAR = 2.4;
const QUARTER = Math.PI / 2;
const HALF_WAY = Math.SQRT1_2;

/** Turns the square-by-square moves of the rules into smooth, springy motion. */
export class Puppet implements Pose {
  x = 0; y = 0; walk = 0; step: number; drag = 0; lift = 0; bounce = 0; blink = 0; seconds = 0;
  private placed = false;
  angle = 0;
  private dragSpeed = 0;
  private bounceSpeed = 0;

  constructor(private readonly seed: number, private readonly stride: number) { this.step = seed * 2; }

  get view(): View {
    if (Math.abs(Math.cos(this.angle)) >= HALF_WAY) return 'side';
    return Math.sin(this.angle) > 0 ? 'front' : 'back';
  }

  get look(): number {
    const sideways = Math.cos(this.angle);
    return this.view === 'side' ? Math.abs(sideways) : sideways;
  }

  /** Width of the drawing, negative when it looks left. Half-turned characters are narrower, so one view leads into the next. */
  get flip(): number {
    const [sideways, towards] = [Math.cos(this.angle), Math.sin(this.angle)];
    const straight = (amount: number): number => (Math.abs(amount) - HALF_WAY) / (1 - HALF_WAY);
    return this.view === 'side' ? Math.sign(sideways) * (0.74 + 0.26 * straight(sideways)) : 0.9 + 0.1 * straight(towards);
  }

  update(target: Target, elapsed: number, seconds: number): this {
    const dt = Math.min(elapsed, 0.05);
    const ease = (time: number): number => 1 - Math.exp(-dt / time);
    if (!this.placed || (Math.hypot(target.x - this.x, target.y - this.y) > TOO_FAR && !target.lift)) {
      Object.assign(this, { x: target.x, y: target.y, angle: target.heading * QUARTER, placed: true });
    }
    const [dx, dy] = [(target.x - this.x) * ease(MOTION.glide), (target.y - this.y) * ease(MOTION.glide)];
    this.x += dx;
    this.y += dy;
    const speed = dt ? Math.hypot(dx, dy) / dt : 0;
    this.step += speed * this.stride * dt;
    this.walk += ((speed > 0.35 ? 1 : 0) - this.walk) * ease(MOTION.settle);
    this.angle += this.turnTo(target.heading) * ease(MOTION.turn);
    if (!this.lift && target.lift) this.bounceSpeed += MOTION.bounce.jump;
    if (this.lift && !target.lift) this.bounceSpeed -= MOTION.bounce.land;
    this.lift = target.lift;
    this.moveSprings(Math.min(1, speed / MOTION.drag.fullSpeed), dt / SPRING_STEPS);
    this.blink = blinkAt(seconds, this.seed);
    this.seconds = seconds;
    return this;
  }

  /** The shortest way round. When turning right round, the character shows its face on the way. */
  private turnTo(heading: Dir): number {
    const full = QUARTER * 4;
    const turn = ((((heading * QUARTER - this.angle) % full) + full * 1.5) % full) - full / 2;
    const rightRound = Math.abs(Math.abs(turn) - full / 2) < 0.01;
    return rightRound ? Math.abs(turn) * (heading === RIGHT || heading === DOWN ? -1 : 1) : turn;
  }

  private moveSprings(wind: number, dt: number): void {
    for (let i = 0; i < SPRING_STEPS; i++) {
      this.dragSpeed += ((wind - this.drag) * MOTION.drag.pull - this.dragSpeed * MOTION.drag.rest) * dt;
      this.drag += this.dragSpeed * dt;
      this.bounceSpeed += (-this.bounce * MOTION.bounce.pull - this.bounceSpeed * MOTION.bounce.rest) * dt;
      this.bounce += this.bounceSpeed * dt;
    }
  }
}

/** 0 is open, 1 is closed. Each character blinks at its own time. */
export function blinkAt(seconds: number, seed: number, every = 3.1 + (seed % 3) * 0.6): number {
  const time = (seconds + seed * 1.37) % every;
  return time < MOTION.blinkSeconds ? Math.sin((time / MOTION.blinkSeconds) * Math.PI) : 0;
}
