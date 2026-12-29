import { LEVELS, type Level } from '../levels';
import { load, save } from './storage';

const KEY = 'loop-the-wolf/stars';
const stars = load<Record<string, number>>(KEY, {});

export const progress = {
  starsFor: (level: Level): number => stars[level.id] ?? 0,
  record(level: Level, earned: number): void {
    if (earned <= progress.starsFor(level)) return;
    stars[level.id] = earned;
    save(KEY, stars);
  },
  get total(): number { return LEVELS.reduce((sum, level) => sum + progress.starsFor(level), 0); },
  /** The first level that is not won yet. */
  get next(): Level { return LEVELS.find((level) => !stars[level.id]) ?? LEVELS[0]!; },
};
