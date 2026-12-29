import { ACTOR_KINDS, ACTORS, type ActorKind } from './actors';
import { DIRS, DX, DY } from './direction';
import { TILES, tileFromSymbol, type TileKind } from './tiles';

/** The shape of a level file in src/levels. */
export interface LevelData {
  name: string;
  hint: string;
  /** One text row per board row. See core/tiles and core/actors for the symbols. */
  map: string[];
  /** Footprints that exist at the start: column, row, then the walked path. */
  trails?: [number, number, string][];
  /** Footprints vanish after this many ticks. Leave out for no snowfall. */
  snowfall?: number;
  /** A tested way to win, used by the tests and by "Watch". */
  solution: string;
}

export const SHEPHERD_SYMBOL = 'H';

/** The parts of a level that never change while it is played. */
export class Board {
  readonly width: number;
  readonly height: number;
  readonly tiles: TileKind[];
  readonly barn: number;
  readonly start: number;
  readonly animals: { kind: ActorKind; cell: number }[] = [];
  readonly snowfall: number;
  /** neighbours[cell * 4 + dir], or -1 when that way is blocked. */
  readonly neighbours: Int16Array;

  constructor(readonly data: LevelData) {
    const { map } = data;
    this.width = map[0]!.length;
    this.height = map.length;
    if (map.some((row) => row.length !== this.width)) throw new Error(`${data.name}: rows differ in length`);
    const symbols = [...map.join('')];
    this.tiles = symbols.map(tileFromSymbol);
    this.barn = this.tiles.indexOf('barn');
    this.start = symbols.indexOf(SHEPHERD_SYMBOL);
    this.snowfall = data.snowfall ?? 0;
    symbols.forEach((symbol, cell) => {
      const kind = ACTOR_KINDS.find((k) => ACTORS[k].symbol === symbol);
      if (kind) this.animals.push({ kind, cell });
    });
    if (this.barn < 0 || this.start < 0) throw new Error(`${data.name}: needs a barn and a shepherd`);
    this.neighbours = new Int16Array(symbols.length * 4).fill(-1);
    symbols.forEach((_, cell) => {
      for (const d of DIRS) {
        const x = this.column(cell) + DX[d];
        const y = this.row(cell) + DY[d];
        if (x < 0 || y < 0 || x >= this.width || y >= this.height) continue;
        const next = y * this.width + x;
        if (!TILES[this.tiles[next]!].solid) this.neighbours[cell * 4 + d] = next;
      }
    });
  }

  column = (cell: number): number => cell % this.width;
  row = (cell: number): number => Math.floor(cell / this.width);
  neighbour(cell: number, d: number): number { return this.neighbours[cell * 4 + d]!; }
  isSlippery(cell: number): boolean { return TILES[this.tiles[cell]!].slippery; }
  keepsPrints(cell: number): boolean { return TILES[this.tiles[cell]!].keepsPrints; }
  distance(a: number, b: number): number {
    return Math.abs(this.column(a) - this.column(b)) + Math.abs(this.row(a) - this.row(b));
  }
}
