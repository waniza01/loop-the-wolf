import { PALETTES, type PaletteName } from '../config/theme';
import { Brush, scatter } from './brush';
import { drawFootprint } from './footprint';
import { blinkAt, type Pose } from './puppet';
import { drawLamb } from './sprites/lamb';
import { SceneryStamps } from './sprites/scenery';
import { drawShepherd } from './sprites/shepherd';
import { drawWolf } from './sprites/wolf';

const FULL_TURN = Math.PI * 2;
/** The chase repeats without a jump after this many seconds. */
export const LOOP_SECONDS = 8;

export interface LandscapeOptions {
  /** Where the near snow begins, from 0 at the top to 1 at the bottom. */
  horizon?: number;
  /** From 0 to 1 through the loop. Far things pass slowly and near things pass fast. */
  travel?: number;
  /** Size of the near trees. Smaller trees leave more room for words. */
  trees?: number;
}

/** Sky, hills and forest. */
export class LandscapePainter {
  private readonly stamps: SceneryStamps;
  private readonly unit: number;

  constructor(private readonly paletteName: PaletteName, private readonly width: number, private readonly height: number, detail = 1) {
    this.unit = Math.min(height, width * 0.8) / 520;
    this.stamps = new SceneryStamps(PALETTES[paletteName], this.unit * 1.5 * detail);
  }

  paint(ctx: CanvasRenderingContext2D, { horizon = 0.66, travel = 0, trees = 1.25 }: LandscapeOptions = {}): void {
    const { width, height, unit } = this;
    const b = new Brush(ctx, PALETTES[this.paletteName]);
    const { palette } = b;
    const { sky, hills, ground, night, orb } = palette;
    const scale = horizon / 0.66;

    ctx.fillStyle = b.linear(0, 0, 0, height * horizon * 1.09, [0, sky[0]], [0.42, sky[1]], [0.78, sky[2]], [1, sky[3]]);
    ctx.fillRect(0, 0, width, height);
    if (night) for (let i = 0; i < 60; i++) b.faded(0.4 + scatter(i + 50) * 0.6, () => b.oval('#fff', scatter(i) * width, scatter(i + 99) * height * 0.45, (0.6 + scatter(i + 7) * 1.2) * unit));
    const [sunX, sunY] = [width * 0.76, height * (night ? 0.2 : 0.42 * scale)];
    b.glow(sunX, sunY, unit * 330, orb, night ? 0.5 : 0.85);
    b.oval(b.radial(sunX, sunY, unit * 60, [0, '#fffef4'], [1, `rgb(${orb})`]), sunX, sunY, unit * (night ? 34 : 50));
    for (let i = 0; i < 5; i++) this.paintCloud(b, i, travel);

    this.paintRidge(b, height * 0.5 * scale, unit * 57, 2, 0, [hills[0], hills[1]], 1);
    this.paintRidge(b, height * 0.6 * scale, unit * 36, 3, travel, [hills[1], hills[2]], 2.2);
    this.paintTrees(b, { count: 12, y: height * horizon, size: trees / 2, speed: travel, seed: 3, haze: 0.62 });
    ctx.fillStyle = b.linear(0, height * (horizon - 0.04), 0, height, [0, ground[0]], [0.4, ground[1]], [1, ground[2]]);
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + 8; x += 8) ctx.lineTo(x, height * horizon + Math.sin((x / width + travel) * FULL_TURN * 2) * 6 * unit);
    ctx.lineTo(width, height);
    ctx.fill();
    this.paintTrees(b, { count: 5, y: height * (horizon + 0.05), size: trees, speed: travel * 2, seed: 31, haze: 1 });
    for (let i = 0; i < 9; i++) {
      const x = this.passing(scatter(i + 3), travel * 3, 250);
      const y = height * (horizon + 0.1 + scatter(i) * (0.9 - horizon));
      b.glow(x + 16 * unit, y + 8 * unit, 150 * unit, palette.hollow, 0.3, 0.2);
      b.glow(x, y, 140 * unit, palette.drift, 0.9, 0.18);
    }
  }

  /** Things that leave on the left come back on the right. */
  private passing(place: number, travelled: number, margin: number): number {
    const span = this.width + margin * 2 * this.unit;
    return ((((place - travelled) * span) % span) + span) % span - margin * this.unit;
  }

  private paintCloud(b: Brush, i: number, travel: number): void {
    const { width, height, unit } = this;
    const { cloud, night } = b.palette;
    const x = width * (0.42 + i * 0.13) + Math.sin(travel * FULL_TURN + i) * 26 * unit;
    const [y, r] = [height * (0.13 + scatter(i + 30) * 0.17), (44 + scatter(i) * 34) * unit];
    const paint = b.linear(0, y - r * 0.6, 0, y + r * 0.5, [0, cloud[0]], [1, cloud[1]]);
    b.faded(night ? 0.3 : 0.75, () => {
      for (const [dx, dy, size] of [[-1, 0.12, 0.7], [0, -0.1, 1], [1, 0.1, 0.75], [0.4, 0.2, 0.9], [-0.5, 0.2, 0.85]] as const) b.oval(paint, x + dx * r, y + dy * r, r * size, r * size * 0.42);
    });
  }

  private paintRidge(b: Brush, base: number, tall: number, waves: number, travel: number, colours: [string, string], seed: number): void {
    const { ctx } = b;
    const { width, height } = this;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + 6; x += 6) {
      const a = (x / width + travel) * FULL_TURN;
      ctx.lineTo(x, base - (Math.sin(a * waves + seed) * 0.55 + Math.sin(a * (waves + 2) + seed * 2) * 0.3 + Math.sin(a * (waves * 2 + 1) + seed) * 0.15) * tall);
    }
    ctx.lineTo(width, height);
    ctx.fillStyle = b.linear(0, base - tall, 0, base + tall * 2.4, [0, colours[0]], [1, colours[1]]);
    ctx.fill();
  }

  private paintTrees(b: Brush, { count, y, size, speed, seed, haze }: { count: number; y: number; size: number; speed: number; seed: number; haze: number }): void {
    for (let i = 0; i < count; i++) {
      const x = this.passing(i / count + (scatter(i + seed) / count) * 0.6, speed, 150);
      b.at(x, y + scatter(i + seed + 5) * 8 * this.unit, 0, () => b.faded(haze, () => this.stamps.stampTree(b, i, 0)), size * this.unit * (0.85 + scatter(i + seed + 9) * 0.4));
    }
  }
}

export interface ChaseOptions { width: number; /** Middle of the trail. */ y: number; /** One drawing unit in pixels. */ unit: number; seconds: number }

/** The wolf runs after the lamb and the shepherd, along a trail that passes below them. */
export function paintChase(ctx: CanvasRenderingContext2D, paletteName: PaletteName, { width, y, unit, seconds }: ChaseOptions): void {
  const b = new Brush(ctx, PALETTES[paletteName]);
  const { palette } = b;
  const travel = (seconds % LOOP_SECONDS) / LOOP_SECONDS;
  const band = (paint: string, thick: number, down: number): void => {
    ctx.fillStyle = paint;
    ctx.fillRect(0, y + (down - thick / 2) * unit, width, thick * unit);
  };
  band(palette.rim, 42, 2);
  band(palette.edge, 36, 0);
  band(palette.lane, 31, 2);
  const gap = 47 * unit;
  const moved = (travel * gap * Math.round((width * 3) / gap)) % gap;
  for (let x = -gap - moved; x < width + gap; x += gap) {
    b.at(x, y, 0, () => { drawFootprint(b, 0, -5, palette.print); drawFootprint(b, 47, 9, palette.print); }, unit * 0.5);
  }

  /** Whole leg cycles in one loop, so the end fits the start. */
  const cycles = (turns: number): number => travel * FULL_TURN * turns;
  const poseWith = (turns: number, seed: number): Pose => ({
    walk: 1, step: cycles(turns), drag: 0.72 + Math.sin(cycles(3)) * 0.14, lift: 0, bounce: 0, blink: blinkAt(seconds, seed, LOOP_SECONDS / 2), seconds, view: 'side', look: 1, angle: 0,
  });
  const sway = (offset: number): number => Math.sin(cycles(1) + offset) * 8 * unit;
  const ground = y + 14 * unit;
  b.at(width * 0.24 + sway(0) * 2, ground, 0, () => drawWolf(b, poseWith(17, 0), false), unit);
  b.at(width * 0.55 + sway(1), ground, 0, () => drawLamb(b, poseWith(11, 1)), unit * 0.84);
  b.at(width * 0.73, ground, 0, () => drawShepherd(b, poseWith(12, 2)), unit);
}
