export const RIGHT = 0;
export const DOWN = 1;
export const LEFT = 2;
export const UP = 3;
export const NONE = -1;

export type Dir = 0 | 1 | 2 | 3;
export type MaybeDir = Dir | typeof NONE;

export const DIRS: readonly Dir[] = [RIGHT, DOWN, LEFT, UP];
export const DX = [1, 0, -1, 0] as const;
export const DY = [0, 1, 0, -1] as const;

export const opposite = (d: Dir): Dir => ((d + 2) % 4) as Dir;
