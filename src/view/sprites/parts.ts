import type { Brush, Paint } from '../brush';

const FULL_TURN = Math.PI * 2;

/** The outline of something fluffy: bumps around an oval. */
export function fluff(x: number, y: number, rx: number, ry: number, bumps: number, size = 1.26, turn = 0.2): string {
  const point = (k: number, reach = 1): string => {
    const angle = turn + (k / bumps) * FULL_TURN;
    return `${(x + Math.cos(angle) * rx * reach).toFixed(2)} ${(y + Math.sin(angle) * ry * reach).toFixed(2)}`;
  };
  let path = `M${point(0)}`;
  for (let k = 1; k <= bumps; k++) path += `C${point(k - 0.72, size)} ${point(k - 0.28, size)} ${point(k)}`;
  return `${path}Z`;
}

export interface EyeStyle { x: number; y: number; width: number; height: number; iris: [string, string]; look: number; blink: number }

export function drawEye(b: Brush, { x, y, width, height, iris, look, blink }: EyeStyle): void {
  b.at(x, y, 0, () => {
    b.oval('#fffdfb', 0, 0, width, height);
    b.oval(b.radial(look, height * 0.35, width, [0, iris[0]], [1, iris[1]]), look, 0.4, width * 0.74, height * 0.72);
    b.oval('#1b0d1e', look, 0.2, width * 0.42, height * 0.44);
    b.oval('#fff', b.lit(look, -width * 0.28), -height * 0.36, width * 0.27);
    b.oval('rgba(255,255,255,.8)', b.lit(look, width * 0.3), height * 0.32, width * 0.14);
  }, 1, Math.max(0.07, 1 - blink));
}

/** The soft shadow under a character. */
export const drawShadow = (b: Brush, radius: number, x = 6): void => b.glow(b.lit(0, x), 0, radius, b.palette.shade, 0.5, 0.24);

/**
 * One foot during a step. It lifts and swings forward through the air, then stays down while the body passes over it.
 * reach goes from -1 (behind the body) to 1 (in front), and lift from 0 (on the snow) to 1.
 */
export function footAt(phase: number): { reach: number; lift: number } {
  return { reach: -Math.cos(phase), lift: Math.max(0, Math.sin(phase)) };
}

export interface LegPair {
  apart: number; top: number; width: number; length: number; stride: number; paint: Paint; foot: Paint; start?: number;
  /** 1 when walking towards us, -1 when walking away. */
  forward: 1 | -1;
}

/** Two legs seen from the front or the back. They take turns to lift and step forward. */
export function drawLegPair(b: Brush, walk: number, step: number, { apart, top, width, length, stride, paint, foot, forward, start = 0 }: LegPair): void {
  for (const side of [-1, 1]) {
    const { reach, lift } = footAt(step + start + (side > 0 ? Math.PI : 0));
    b.at(side * apart, top + (reach * forward * 0.35 - lift) * stride * walk, 0, () => {
      b.shape(paint, new Path2D(`M${-width}-6C${-width * 1.15} ${length * 0.5} ${-width * 0.8} ${length * 0.8} ${-width * 0.75} ${length}H${width * 0.75}C${width * 0.8} ${length * 0.8} ${width * 1.15} ${length * 0.5} ${width}-6Z`));
      b.oval(foot, 0, length, width * 1.12, width * 0.72);
    });
  }
}
