import type { Palette } from '../config/theme';

export type Paint = string | CanvasGradient;
type Stop = readonly [position: number, colour: string];

const shapes = new Map<string, Path2D>();
const pathFrom = (path: string | Path2D): Path2D => {
  if (typeof path !== 'string') return path;
  let shape = shapes.get(path);
  if (!shape) shapes.set(path, (shape = new Path2D(path)));
  return shape;
};

/** Drawing helpers. One board square is 100 units, and light comes from the top left. */
export class Brush {
  /** 1 normally, -1 inside a mirrored drawing. The sun stays on the left even when a character looks left. */
  private light = 1;

  constructor(readonly ctx: CanvasRenderingContext2D, readonly palette: Palette) {}

  linear(x0: number, y0: number, x1: number, y1: number, ...stops: Stop[]): CanvasGradient {
    const [from, to] = this.light > 0 ? [x0, x1] : [x1, x0];
    return withStops(this.ctx.createLinearGradient(from, y0, to, y1), stops);
  }

  radial(x: number, y: number, radius: number, ...stops: Stop[]): CanvasGradient {
    return withStops(this.ctx.createRadialGradient(x, y, 0, x, y, radius), stops);
  }

  shape(paint: Paint, path: string | Path2D): void {
    this.ctx.fillStyle = paint;
    this.ctx.fill(pathFrom(path));
  }

  line(paint: Paint, width: number, path: string | Path2D): void {
    const { ctx } = this;
    ctx.strokeStyle = paint;
    ctx.lineWidth = width;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.stroke(pathFrom(path));
  }

  oval(paint: Paint, x: number, y: number, rx: number, ry = rx, turn = 0): void {
    this.ctx.fillStyle = paint;
    this.ctx.beginPath();
    this.ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
    this.ctx.fill();
  }

  /** Soft light or shadow that fades to nothing. Flat values make it lie on the ground. */
  glow(x: number, y: number, radius: number, rgb: string, alpha: number, flat = 1): void {
    const paint = this.radial(0, 0, radius, [0, `rgba(${rgb},${alpha})`], [0.45, `rgba(${rgb},${alpha * 0.45})`], [1, `rgba(${rgb},0)`]);
    this.at(x, y, 0, () => this.oval(paint, 0, 0, radius), 1, flat);
  }

  /** A place for light or shadow: a distance from the middle of a shape, kept on the right side of the sun. */
  lit(middle: number, distance: number): number { return middle + distance * this.light; }

  /** Draws a highlight on the sunny side of a shape that is even around 0. */
  onSunnySide(draw: () => void): void { this.at(0, 0, 0, draw, this.light, 1); }

  /** Draws with a moved, turned and scaled origin, then restores it. */
  at(x: number, y: number, turn: number, draw: () => void, scaleX = 1, scaleY = scaleX): void {
    this.ctx.save();
    this.ctx.translate(x, y);
    if (turn) this.ctx.rotate(turn);
    this.ctx.scale(scaleX, scaleY);
    const before = this.light;
    if (scaleX < 0) this.light = -before;
    draw();
    this.light = before;
    this.ctx.restore();
  }

  /** Draws only inside a shape, for shading that must not spill over. */
  inside(path: string | Path2D, draw: () => void): void {
    this.ctx.save();
    this.ctx.clip(pathFrom(path));
    draw();
    this.ctx.restore();
  }

  faded(alpha: number, draw: () => void): void {
    const before = this.ctx.globalAlpha;
    this.ctx.globalAlpha = before * alpha;
    draw();
    this.ctx.globalAlpha = before;
  }
}

function withStops(gradient: CanvasGradient, stops: Stop[]): CanvasGradient {
  for (const [position, colour] of stops) gradient.addColorStop(position, colour);
  return gradient;
}

/** The same number always gives the same result, so trees and drifts keep their place. */
export const scatter = (n: number): number => {
  const v = Math.sin(n * 127.1 + 31.7) * 43758.5;
  return v - Math.floor(v);
};

/** A picture kept in memory, for things that do not change between frames. */
export function makeLayer(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): OffscreenCanvas {
  const layer = new OffscreenCanvas(Math.max(1, Math.ceil(width)), Math.max(1, Math.ceil(height)));
  draw(layer.getContext('2d') as unknown as CanvasRenderingContext2D);
  return layer;
}
