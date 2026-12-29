/** npm run difficulty -- night   Shows which levels a slow player can still win. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LevelData } from '../src/core/level';
import { World } from '../src/core/world';
import { solve } from './solver';

/** A slow player rests this many ticks after every step. The tested solutions rest 1. */
const PACES = [2, 3];
const world = process.argv[2]!;
const folder = join(import.meta.dirname, '../src/levels', world);
for (const file of readdirSync(folder).sort()) {
  const level = JSON.parse(readFileSync(join(folder, file), 'utf8')) as LevelData;
  const results = PACES.map((pace) => [0, 12].some((hopCost) => solve(World.create(level), { keepPerSquare: 12, pace, hopCost }) !== null));
  console.log(`${world} ${file.slice(0, 2)} ${results.map((ok, i) => `pace ${PACES[i]}: ${ok ? 'yes' : 'NO '}`).join('  ')}  ${level.name}`);
}
