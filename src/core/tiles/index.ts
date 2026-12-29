export interface TileRule {
  readonly symbol: string;
  /** Nobody can enter. */
  readonly solid: boolean;
  /** Footprints stay visible here. */
  readonly keepsPrints: boolean;
  /** Animals keep going straight. */
  readonly slippery: boolean;
}

/** To add a new kind of ground, add one entry here and its drawing in view/. */
export const TILES = {
  snow: { symbol: '.', solid: false, keepsPrints: true, slippery: false },
  tree: { symbol: 'T', solid: true, keepsPrints: false, slippery: false },
  ice: { symbol: '~', solid: false, keepsPrints: false, slippery: true },
  barn: { symbol: 'B', solid: false, keepsPrints: false, slippery: false },
} as const satisfies Record<string, TileRule>;

export type TileKind = keyof typeof TILES;

const BY_SYMBOL = new Map<string, TileKind>(
  (Object.keys(TILES) as TileKind[]).map((kind) => [TILES[kind].symbol, kind]),
);

export const tileFromSymbol = (symbol: string): TileKind => BY_SYMBOL.get(symbol) ?? 'snow';
