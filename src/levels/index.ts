import type { LevelData } from '../core/level';
import { WORLDS, type WorldInfo } from './worlds';

export interface Level { id: string; world: WorldInfo; number: number; data: LevelData }

// Every JSON file in a world folder becomes a level. A new level needs no code.
const files = import.meta.glob<LevelData>('./*/*.json', { eager: true, import: 'default' });

export const LEVELS: readonly Level[] = WORLDS.flatMap((world) =>
  Object.keys(files)
    .filter((path) => path.startsWith(`./${world.id}/`))
    .sort()
    .map((path, i) => ({ id: path.slice(2, -5), world, number: i + 1, data: files[path]! })),
);

export const levelsOf = (world: WorldInfo): Level[] => LEVELS.filter((level) => level.world === world);
export const levelAfter = (level: Level): Level | undefined => LEVELS[LEVELS.indexOf(level) + 1];
export { WORLDS } from './worlds';
