import type { Brush } from './brush';

const PRINT = 'M19 0C13-9 2-11-6-9C-15-7-15 7-6 9C2 11 13 9 19 0Z';

/** One footprint, pointing right. */
export const drawFootprint = (b: Brush, x: number, y: number, colour: string): void =>
  b.at(x, y, 0, () => b.faded(0.85, () => b.shape(colour, PRINT)));
