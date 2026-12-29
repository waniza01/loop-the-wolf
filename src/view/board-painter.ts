import { STRIDE } from '../config/motion';
import { PALETTES, RING_COLOURS, type Palette, type PaletteName } from '../config/theme';
import type { Move } from '../core/actors';
import { DOWN, DX, DY, LEFT, NONE, RIGHT, UP, type Dir } from '../core/direction';
import type { World } from '../core/world';
import { Brush, makeLayer, scatter } from './brush';
import { drawFootprint } from './footprint';
import { paintGround, type Grid } from './ground-painter';
import { Puppet, RESTING, type Target } from './puppet';
import { drawLamb } from './sprites/lamb';
import { SceneryStamps } from './sprites/scenery';
import { drawShepherd } from './sprites/shepherd';
import { drawWolf } from './sprites/wolf';

/** Room above the first row, so tall trees are not cut off. In squares. */
const HEADROOM = 0.55;
const HOP_HEIGHT = 78;
const LEAST_FRESH = 0.25;

export const boardHeight = (world: World, width: number): number =>
  (width / world.board.width) * (world.board.height + HEADROOM);

interface Mover { cell: number; heading: Dir; move: Move | null }

/** Draws a world, frame after frame. It reads the game state and never changes it. */
export class BoardPainter {
  private readonly palette: Palette;
  private readonly grid: Grid;
  private readonly ground: OffscreenCanvas;
  private readonly stamps: SceneryStamps;
  private puppets = new Map<number, Puppet>();
  private lastTick = 0;
  private lastSeconds: number | null = null;

  /** detail is the number of real pixels for one unit of width. */
  constructor(world: World, paletteName: PaletteName, width: number, detail = 1) {
    this.palette = PALETTES[paletteName];
    const size = width / world.board.width;
    this.grid = {
      size, width, height: boardHeight(world, width),
      x: (column) => (column + 0.5) * size,
      y: (row) => (row + 0.62 + HEADROOM) * size,
    };
    this.ground = makeLayer(width * detail, this.grid.height * detail, (ctx) => {
      ctx.scale(detail, detail);
      paintGround(new Brush(ctx, this.palette), world.board, this.grid, detail);
    });
    this.stamps = new SceneryStamps(this.palette, (size / 100) * detail);
  }

  /** fraction is how much of the present tick has passed, from 0 to 1. */
  paint(ctx: CanvasRenderingContext2D, world: World, fraction: number, seconds: number): void {
    if (world.tick < this.lastTick) this.puppets.clear();
    const elapsed = this.lastSeconds === null ? 0 : Math.max(0, seconds - this.lastSeconds);
    this.lastTick = world.tick;
    this.lastSeconds = seconds;

    const b = new Brush(ctx, this.palette);
    ctx.drawImage(this.ground, 0, 0, this.grid.width, this.grid.height);
    this.paintTrail(b, world);
    this.paintStanding(b, world, world.tick + fraction, elapsed, seconds);
    this.paintAir(b, world, seconds);
  }

  private paintTrail(b: Brush, world: World): void {
    const { board, trail, tick } = world;
    const { grid, palette } = this;
    const { size } = grid;
    const ringed = new Set(world.wolves.flatMap((wolf) => world.ringOf(wolf) ?? []));
    const prints = board.tiles.flatMap((_, cell) => {
      const dir = trail.at(cell, tick);
      if (dir === NONE) return [];
      const age = board.snowfall ? (tick - trail.laidAt(cell)) / board.snowfall : 0;
      return [{
        dir: dir as Dir, x: grid.x(board.column(cell)), y: grid.y(board.row(cell)),
        reach: board.keepsPrints(board.neighbour(cell, dir)) ? 1 : 0.55,
        colours: ringed.has(cell) ? RING_COLOURS : palette, fresh: 1 - age * (1 - LEAST_FRESH),
      }];
    });
    // A bright rim, a dark edge and then the floor make the path look pressed into the snow.
    for (const [part, thick, down] of [['rim', 0.76, 0.045], ['edge', 0.66, -0.02], ['lane', 0.56, 0.03]] as const) {
      for (const { dir, x, y, reach, colours, fresh } of prints) {
        const from = y + down * size;
        b.faded(fresh, () => b.line(colours[part], size * thick, new Path2D(`M${x} ${from}L${x + DX[dir] * size * reach} ${from + DY[dir] * size * reach}`)));
      }
    }
    for (const { dir, x, y, colours, fresh } of prints) {
      b.faded(fresh, () => b.at(x, y, (dir * Math.PI) / 2, () => {
        drawFootprint(b, 14, -12, colours.print);
        drawFootprint(b, 62, 12, colours.print);
      }, size / 100));
    }
  }

  /** Trees, barn, animals and shepherd, from far to near. */
  private paintStanding(b: Brush, world: World, now: number, elapsed: number, seconds: number): void {
    const { board } = world;
    const queue: { row: number; draw: () => void }[] = [];
    const stand = (column: number, row: number, draw: () => void, flip = 1): void => {
      const unit = this.grid.size / 100;
      queue.push({ row, draw: () => b.at(this.grid.x(column), this.grid.y(row) + this.grid.size * 0.18, 0, draw, unit * flip, unit) });
    };
    const puppetFor = (id: number, mover: Mover, stride: number): Puppet => {
      let puppet = this.puppets.get(id);
      if (!puppet) this.puppets.set(id, (puppet = new Puppet(id, stride)));
      return puppet.update(targetOf(world, mover, now), elapsed, seconds);
    };

    board.tiles.forEach((tile, cell) => {
      if (tile === 'tree') stand(board.column(cell), board.row(cell), () => this.stamps.stampTree(b, cell, seconds));
    });
    stand(board.column(board.barn), board.row(board.barn), () => {
      this.stamps.stampBarn(b);
      const safe = world.lambs.filter((lamb) => lamb.home && !isMoving(lamb, now));
      safe.forEach((_, i) => b.at((i - (safe.length - 1) / 2) * 24 - 4, 5, 0, () => drawLamb(b, { ...RESTING, seconds }), 0.5));
    });
    world.actors.forEach((actor, i) => {
      if (actor.home && !isMoving(actor, now)) return;
      // Animals look where they last went. Before their first step, they watch the shepherd.
      const heading = actor.move ? lookAt(world, actor.move.from, actor.cell) : lookAt(world, actor.cell, world.shepherd.cell);
      const puppet = puppetFor(i + 1, { ...actor, heading }, STRIDE[actor.kind]);
      stand(puppet.x, puppet.y + 0.01, () => {
        if (actor.kind === 'lamb') drawLamb(b, puppet);
        else drawWolf(b, puppet, world.ringOf(actor) !== null);
      }, puppet.flip);
    });
    const shepherd = puppetFor(0, world.shepherd, STRIDE.shepherd);
    stand(shepherd.x, shepherd.y + 0.02, () => drawShepherd(b, shepherd), shepherd.flip);
    queue.sort((first, second) => first.row - second.row).forEach(({ draw }) => draw());
  }

  /** Sparkles on the snow, and falling snow where the level has it. */
  private paintAir(b: Brush, world: World, seconds: number): void {
    const { width, height, size } = this.grid;
    for (let k = 0; k < 12; k++) {
      const shine = Math.max(0, Math.sin(seconds * 1.4 + k * 2.3)) * 0.9;
      b.at(scatter(k + 60) * width, scatter(k + 70) * height, 0, () =>
        b.faded(shine, () => b.shape('#fff', 'M0-7C.8-1.6 1.6-.8 7 0C1.6 .8 .8 1.6 0 7C-.8 1.6-1.6 .8-7 0C-1.6-.8-.8-1.6 0-7Z')), size / 130);
    }
    if (!world.board.snowfall) return;
    for (let k = 0; k < 52; k++) {
      const drift = Math.sin(seconds * 0.9 + k) * size * 0.22;
      const fall = (scatter(k + 200) + seconds * (0.045 + scatter(k + 300) * 0.06)) % 1;
      b.oval('rgba(255,255,255,.8)', scatter(k + 100) * width + drift, fall * height, size * (0.022 + scatter(k + 400) * 0.036));
    }
  }
}

const isMoving = ({ move }: Mover, now: number): boolean => move !== null && now < move.startedAt + move.duration;

/** Where the rules want a character at this moment. The puppet then moves there smoothly. */
function targetOf({ board }: World, { cell, heading, move }: Mover, now: number): Target {
  const [x, y] = [board.column(cell), board.row(cell)];
  if (!move || now >= move.startedAt + move.duration) return { x, y, lift: 0, heading };
  const part = (now - move.startedAt) / move.duration;
  const [fromX, fromY] = [board.column(move.from), board.row(move.from)];
  return { x: fromX + (x - fromX) * part, y: fromY + (y - fromY) * part, lift: move.leap ? Math.sin(part * Math.PI) * HOP_HEIGHT : 0, heading: headingOf(x - fromX, y - fromY) };
}

const lookAt = ({ board }: World, from: number, to: number): Dir =>
  headingOf(board.column(to) - board.column(from), board.row(to) - board.row(from));

const headingOf = (dx: number, dy: number): Dir =>
  Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? LEFT : RIGHT) : dy < 0 ? UP : DOWN;
