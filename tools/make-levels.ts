/**
 * npm run levels                  makes missing levels and missing solutions, in every world
 * npm run levels -- night         only one world
 *
 * To add your own level: draw the map in a new file, set "solution" to "", and run this.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Board, type LevelData } from '../src/core/level';
import { playOut } from '../src/core/replay';
import { World } from '../src/core/world';
import { sketch } from './generator';
import { PLANS, type LevelPlan } from './level-plan';
import { solve, walkingDistances } from './solver';

const ROOT = join(import.meta.dirname, '../src/levels');
const SECONDS_PER_LEVEL = 7;

function makeWorld(world: string): void {
  const folder = join(ROOT, world);
  mkdirSync(folder, { recursive: true });
  for (const file of readdirSync(folder)) addSolution(join(folder, file));
  let target = 0;
  for (const [number, plan] of Object.entries(PLANS[world]!)) {
    const prefix = number.padStart(2, '0');
    const existing = readdirSync(folder).find((file) => file.startsWith(prefix));
    if (existing) {
      const level = JSON.parse(readFileSync(join(folder, existing), 'utf8')) as LevelData;
      target = measure(new Board(level), level.solution);
      continue;
    }
    const found = search(plan, Number(number), target);
    if (!found) { console.log(`${world} ${prefix} NOT FOUND ${plan.name}`); continue; }
    target = found.difficulty;
    save(join(folder, `${prefix}-${slug(plan.name)}.json`), found.level);
    console.log(`${world} ${prefix} difficulty ${found.difficulty}, ${found.tried} maps tried, ${plan.name}`);
  }
}

function addSolution(path: string): void {
  const level = JSON.parse(readFileSync(path, 'utf8')) as LevelData;
  if (level.solution && playOut(World.create(level), level.solution).status === 'won') return;
  const solution = nicestSolution(level);
  if (!solution) { console.log(`NO SOLUTION FOUND for ${path}`); return; }
  save(path, { ...level, solution });
  console.log(`solved ${level.name}: ${solution}`);
}

/** Solves with several settings and keeps the shortest result. */
function nicestSolution(level: LevelData): string | undefined {
  const length = (solution: string): number => solution.length + 3 * hopsIn(solution);
  return [12, 5, 0]
    .map((hopCost) => solve(World.create(level), { keepPerSquare: 14, hopCost }))
    .filter((solution) => solution !== null)
    .sort((a, b) => length(a) - length(b))[0];
}

const hopsIn = (solution: string): number => solution.split('*').length - 1;

/** Tries random maps for a few seconds and keeps the best one that is harder than the level before. */
function search(plan: LevelPlan, number: number, target: number): { level: LevelData; difficulty: number; tried: number } | null {
  const stopAt = Date.now() + SECONDS_PER_LEVEL * 1000;
  let best: { level: LevelData; difficulty: number; tried: number } | null = null;
  let tried = 0;
  for (let seed = number * 100_000; Date.now() < stopAt || (!best && Date.now() < stopAt + 8000); seed++) {
    const draft = sketch(plan, seed);
    if (!draft) continue;
    const level = { ...draft, solution: '' };
    const board = new Board(level);
    if (!everythingIsReachable(board)) continue;
    tried++;
    const solution = solve(World.create(board));
    if (!solution || !isInteresting(board, solution) || !isFair(board)) continue;
    const difficulty = measure(board, solution);
    const isBetter = !best || distanceFrom(target, difficulty) < distanceFrom(target, best.difficulty);
    if (isBetter) best = { level: { ...level, solution }, difficulty, tried };
  }
  return best && { ...best, tried };
}

/** The best level is a little harder than the one before it. An easier one is a poor choice. */
const distanceFrom = (target: number, difficulty: number): number =>
  difficulty < target ? (target - difficulty) * 3 : Math.abs(difficulty - (target + 8));

function everythingIsReachable(board: Board): boolean {
  const from = walkingDistances(board)[board.start]!;
  return from[board.barn]! < 99 && board.animals.every((a) => from[a.cell]! < 99);
}

/** Slow players rest this many ticks after each step, and must still be able to win. */
const SLOW_PACES = [2, 3];
const isFair = (board: Board): boolean =>
  SLOW_PACES.every((pace) => solve(World.create(board), { pace }) !== null);

/** A wolf must matter: the way to win without wolves must fail here. Ice must be used by a lamb. */
function isInteresting(board: Board, solution: string): boolean {
  if (board.animals.some((a) => a.kind === 'wolf')) {
    const peaceful = solve(World.create({ ...board.data, map: board.data.map.map((row) => row.replaceAll('w', '.')) }), { keepPerSquare: 2 });
    if (!peaceful || playOut(World.create(board), peaceful).status === 'won') return false;
  }
  if (!board.tiles.includes('ice')) return true;
  const world = World.create(board);
  let slid = false;
  const watch = world.advance.bind(world);
  world.advance = (command) => { watch(command); slid ||= world.lambs.some((l) => l.move !== null && board.isSlippery(l.move.from)); };
  playOut(world, solution);
  return slid;
}

function measure(board: Board, solution: string): number {
  const count = (kind: string): number => board.animals.filter((a) => a.kind === kind).length;
  return solution.length + 6 * hopsIn(solution) + 8 * count('wolf') + 5 * count('lamb') + (board.snowfall ? 6 : 0);
}

const slug = (name: string): string => name.toLowerCase().replace(/[^a-z]+/g, '-');

function save(path: string, level: LevelData): void {
  const row = (value: unknown): string => JSON.stringify(value);
  const lines = Object.entries(level).map(([key, value]) =>
    Array.isArray(value) ? `  "${key}": [\n${value.map((v) => `    ${row(v)}`).join(',\n')}\n  ]` : `  "${key}": ${row(value)}`);
  writeFileSync(path, `{\n${lines.join(',\n')}\n}\n`);
}

const only = process.argv[2];
for (const world of Object.keys(PLANS)) if (!only || only === world) makeWorld(world);
