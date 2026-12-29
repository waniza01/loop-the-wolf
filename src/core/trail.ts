import { NONE, opposite, type Dir, type MaybeDir } from './direction';
import type { Board } from './level';

/** The footprints on the board. Each square remembers only the newest direction. */
export class Trail {
  private constructor(
    private readonly board: Board,
    private readonly dirs: Int8Array,
    private readonly times: Int32Array,
  ) {}

  static forBoard(board: Board): Trail {
    const size = board.tiles.length;
    return new Trail(board, new Int8Array(size).fill(NONE), new Int32Array(size));
  }

  clone(): Trail { return new Trail(this.board, this.dirs.slice(), this.times.slice()); }

  lay(cell: number, dir: Dir, now: number): void {
    if (!this.board.keepsPrints(cell)) return;
    this.dirs[cell] = dir;
    this.times[cell] = now;
  }

  /** Paws and hooves keep an old print from being covered by snowfall. */
  refresh(cell: number, now: number): void { this.times[cell] = now; }

  at(cell: number, now: number): MaybeDir {
    const life = this.board.snowfall;
    if (life && now - this.times[cell]! > life) return NONE;
    return this.dirs[cell] as MaybeDir;
  }

  laidAt(cell: number): number { return this.times[cell]!; }

  /**
   * The direction an animal leaves a square, or NONE at a dead end.
   * Two prints that point at each other are a dead end, not a ring.
   */
  exit(cell: number, heading: Dir, now: number): MaybeDir {
    if (this.board.isSlippery(cell)) return this.board.neighbour(cell, heading) < 0 ? NONE : heading;
    const dir = this.at(cell, now);
    if (dir === NONE) return NONE;
    const next = this.board.neighbour(cell, dir);
    return next < 0 || this.at(next, now) === opposite(dir) ? NONE : dir;
  }

  /** Follows the prints from a square. Stops at a dead end, the barn, or when the route repeats. */
  follow(from: number, heading: Dir, now: number): Route {
    const cells: number[] = [];
    const seen = new Map<number, number>();
    let cell = from;
    let dir = heading;
    for (;;) {
      const key = cell * 4 + (this.board.isSlippery(cell) ? dir : 0);
      const repeat = seen.get(key);
      if (repeat !== undefined) return { cells, ring: cells.slice(repeat), end: cell };
      if (cell === this.board.barn) return { cells, ring: null, end: cell };
      seen.set(key, cells.length);
      cells.push(cell);
      const exit = this.exit(cell, dir, now);
      if (exit === NONE) return { cells, ring: null, end: cell };
      dir = exit;
      cell = this.board.neighbour(cell, dir);
    }
  }
}

export interface Route {
  cells: number[];
  /** The closed loop the route ends in, or null. */
  ring: number[] | null;
  end: number;
}
