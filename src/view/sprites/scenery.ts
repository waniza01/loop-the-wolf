import type { Palette } from '../../config/theme';
import { Brush, makeLayer, scatter } from '../brush';

/** Bottom, half width and height of each layer of branches. */
const TIERS = [[-14, 54, 60], [-48, 44, 56], [-82, 33, 54]] as const;

export function drawTree(b: Brush, seed: number): void {
  const { shade, pine, cap } = b.palette;
  b.at(0, 0, 0, () => {
    b.glow(34, 3, 66, shade, 0.42, 0.26);
    b.shape(b.linear(-9, 0, 9, 0, [0, '#a8694c'], [1, '#5a2c30']), 'M-8-22H8L10 2C4 5-4 5-10 2Z');
    for (const [y, w, h] of TIERS) {
      const top = y - h;
      const branches = branchPath(y, w, h);
      b.shape(b.linear(-w * 0.8, top + h * 0.4, w * 0.8, y + 6, [0, pine[0]], [0.45, pine[1]], [1, pine[2]]), branches);
      b.inside(branches, () => b.glow(0, y + 14, w * 0.95, '6,26,40', 0.4, 0.4));
      b.shape(b.linear(-w * 0.5, top, w * 0.6, y - 4, [0, cap[0]], [0.5, cap[1]], [1, cap[2]]), snowPath(y, w, h));
    }
  }, 0.7 + scatter(seed) * 0.14);
}

/** Builds one half of a shape and mirrors it, from points given as parts of the width. */
function mirrored(top: number, w: number, curve: readonly (readonly [number, number])[]): string {
  const right = curve.map(([x, y]) => `${(x * w).toFixed(1)} ${y.toFixed(1)}`);
  const left = curve.slice(0, -1).reverse().map(([x, y]) => `${(-x * w).toFixed(1)} ${y.toFixed(1)}`);
  const points = [...right, ...left, `0 ${top}`];
  let path = `M0 ${top}`;
  for (let i = 0; i < points.length; i += 3) path += `C${points.slice(i, i + 3).join(' ')}`;
  return `${path}Z`;
}

const branchPath = (y: number, w: number, h: number): string => mirrored(y - h, w, [
  [0.2, y - h * 0.6], [0.6, y - 14], [1, y - 3],
  [0.86, y + 9], [0.62, y + 5], [0.48, y + 3],
  [0.34, y + 15], [0.12, y + 13], [0, y + 8],
]);

const snowPath = (y: number, w: number, h: number): string => mirrored(y - h - 4, w, [
  [0.18, y - h * 0.66], [0.5, y - 19], [0.84, y - 9],
  [0.7, y - 3], [0.6, y - 13], [0.46, y - 13],
  [0.36, y - 1], [0.24, y - 10], [0.14, y - 15],
  [0.09, y - 7], [0.04, y - 5], [0, y - 6],
]);

export function drawBarn(b: Brush): void {
  const { shade, cap } = b.palette;
  const wall = 'M-56 5V-60L0-110L56-60V5Z';
  b.glow(46, 3, 92, shade, 0.46, 0.24);
  b.shape(b.linear(-50, -90, 54, 4, [0, '#f3614f'], [0.5, '#d03038'], [1, '#8c1a33']), wall);
  b.inside(wall, () => {
    for (let x = -46; x < 56; x += 11) b.line('rgba(110,14,34,.26)', 1.6, `M${x}-110V6`);
    b.glow(0, -104, 60, '90,10,40', 0.5, 0.5);
    b.glow(0, 2, 52, '255,186,80', 0.55);
  });
  for (const x of [-52, 52]) b.line(b.linear(0, -60, 0, 4, [0, '#fffaf2'], [1, '#e8c6c4']), 6, `M${x} 2V-58`);
  b.shape(b.radial(0, -14, 46, [0, '#fffbe2'], [0.45, '#ffdf80'], [1, '#f7a035']), 'M-25 6V-34C-25-58 25-58 25-34V6Z');
  b.line('#fff6ea', 5.5, 'M-27 4V-34C-27-61 27-61 27-34V4');
  b.oval('#fff6ea', 0, -78, 12);
  b.oval(b.radial(0, -78, 10, [0, '#fffbe0'], [1, '#ffc85a']), 0, -78, 9);
  b.line('#fff6ea', 2.4, 'M0-87V-69M-9-78H9');
  b.shape(b.linear(-50, -120, 50, -50, [0, cap[0]], [0.55, cap[1]], [1, cap[2]]), 'M-76-50C-78-62-68-66-62-70L-9-119C-4-124 4-124 9-119L62-70C68-66 78-62 76-50C74-42 66-46 60-51L4-99C2-101-2-101-4-99L-60-51C-66-46-74-42-76-50Z');
  b.line('rgba(255,255,255,.85)', 3, 'M-66-62L-7-114');
  b.glow(0, 12, 74, '255,190,90', 0.5, 0.32);
}

/** Trees and the barn are detailed but never change, so each is drawn once and then reused as a picture. */
export class SceneryStamps {
  private static readonly BOX = { left: 130, top: 145, width: 270, height: 180 };
  private static readonly KINDS = 4;
  private readonly trees: OffscreenCanvas[];
  private readonly barn: OffscreenCanvas;

  /** detail is the number of real pixels for one drawing unit. */
  constructor(palette: Palette, detail: number) {
    const { left, top, width, height } = SceneryStamps.BOX;
    const stamp = (draw: (b: Brush) => void): OffscreenCanvas => makeLayer(width * detail, height * detail, (ctx) => {
      ctx.scale(detail, detail);
      ctx.translate(left, top);
      draw(new Brush(ctx, palette));
    });
    this.trees = Array.from({ length: SceneryStamps.KINDS }, (_, kind) => stamp((b) => drawTree(b, kind * 5 + 2)));
    this.barn = stamp(drawBarn);
  }

  /** The tip of the tree moves a little in the wind. */
  stampTree(b: Brush, seed: number, seconds: number): void {
    b.ctx.transform(1, 0, Math.sin(seconds * 1.1 + seed) * 0.012, 1, 0, 0);
    this.stamp(b, this.trees[seed % SceneryStamps.KINDS]!);
  }

  stampBarn(b: Brush): void { this.stamp(b, this.barn); }

  private stamp(b: Brush, picture: OffscreenCanvas): void {
    const { left, top, width, height } = SceneryStamps.BOX;
    b.ctx.drawImage(picture, -left, -top, width, height);
  }
}
