import { HUMAN_PACE } from '../src/config/rules';
import { commandSymbol, type Command } from '../src/core/commands';
import { DIRS } from '../src/core/direction';
import type { Board } from '../src/core/level';
import { playOut } from '../src/core/replay';
import { World } from '../src/core/world';

const CHOICES: readonly Command[] = [...DIRS, 'hop', 'wait'];

interface Node { world: World; path: Path | null; score: number }
interface Path { command: Command; before: Path | null; hops: number }

export interface SolveOptions {
  keepPerSquare?: number;
  maxCommands?: number;
  /** Higher values give solutions with fewer hops. */
  hopCost?: number;
  /** Ticks of rest after each step. */
  pace?: number;
}

/** Beam search: tries every command, and keeps the most promising states on each square. */
export function solve(start: World, { keepPerSquare = 5, maxCommands = 75, hopCost = 0, pace = HUMAN_PACE }: SolveOptions = {}): string | null {
  const distances = walkingDistances(start.board);
  let beam: Node[] = [{ world: start, path: null, score: 0 }];
  for (let depth = 0; depth < maxCommands && beam.length > 0; depth++) {
    const bySquare = new Map<number, Node[]>();
    const seen = new Set<number>();
    for (const node of beam) {
      for (const command of CHOICES) {
        if (command === 'hop' && !node.world.canHop) continue;
        if (typeof command === 'number' && start.board.neighbour(node.world.shepherd.cell, command) < 0) continue;
        const world = node.world.clone();
        perform(world, command, pace);
        const path = { command, before: node.path, hops: (node.path?.hops ?? 0) + (command === 'hop' ? 1 : 0) };
        if (world.status === 'won') return trim(start, write(path), pace);
        if (world.status === 'lost') continue;
        const key = fingerprint(world);
        if (seen.has(key)) continue;
        seen.add(key);
        const square = bySquare.get(world.shepherd.cell) ?? [];
        square.push({ world, path, score: rate(world, distances) - hopCost * path.hops });
        bySquare.set(world.shepherd.cell, square);
      }
    }
    beam = [...bySquare.values()].flatMap((nodes) => nodes.sort((a, b) => b.score - a.score).slice(0, keepPerSquare));
  }
  return null;
}

/** The same timing as core/replay.ts, so a solution found here also works there. */
function perform(world: World, command: Command, pace: number): void {
  world.advance(command);
  while (!world.shepherdIsFree && world.status === 'playing') world.advance(null);
  for (let i = 0; i < pace; i++) world.advance(null);
}

function write(path: Path | null): string {
  const symbols: string[] = [];
  for (let p = path; p; p = p.before) symbols.unshift(commandSymbol(p.command));
  return symbols.join('');
}

/** Drops everything after the last step that matters, when the lambs only need time to walk home. */
function trim(start: World, solution: string, pace: number): string {
  let length = solution.length;
  while (length > 0 && playOut(start.clone(), solution.slice(0, length - 1), pace).status === 'won') length--;
  return solution.slice(0, length);
}

function rate(world: World, distances: Int16Array[]): number {
  const { shepherd, board, trail, tick } = world;
  const fromHere = distances[shepherd.cell]!;
  let score = 0;
  let nearestStray = Infinity;
  for (const lamb of world.lambs) {
    if (lamb.home) { score += 1000; continue; }
    const route = trail.follow(lamb.cell, lamb.heading, tick);
    if (!route.ring && route.end === board.barn) score += 700 - route.cells.length;
    else if (!route.ring && route.end === shepherd.cell) score += 300 - 6 * fromHere[board.barn]!;
    else nearestStray = Math.min(nearestStray, fromHere[lamb.cell]!);
  }
  if (nearestStray < Infinity) score -= 8 * nearestStray;
  for (const wolf of world.wolves) {
    const route = trail.follow(wolf.cell, wolf.heading, tick);
    if (route.ring) score += 120;
    else if (route.end === board.barn) score -= 500;
    else if (route.end === shepherd.cell && route.cells.length > 1) score += Math.min(0, 4 * route.cells.length - 60);
    if (world.lambs.some((l) => !l.home && route.cells.includes(l.cell))) score -= 200;
  }
  return score;
}

function fingerprint(world: World): number {
  let hash = 2166136261;
  const mix = (n: number): void => { hash = Math.imul(hash ^ (n + 7), 16777619); };
  mix(world.shepherd.cell);
  mix(world.shepherd.heading);
  mix(world.hopCooldown);
  for (const a of world.actors) { mix(a.home ? -5 : a.cell); mix(a.cooldown); mix(a.waited); }
  for (let cell = 0; cell < world.board.tiles.length; cell++) mix(world.trail.at(cell, world.tick));
  return hash;
}

export function walkingDistances(board: Board): Int16Array[] {
  return board.tiles.map((_, from) => {
    const distance = new Int16Array(board.tiles.length).fill(99);
    distance[from] = 0;
    const queue = [from];
    for (const cell of queue) {
      for (const d of DIRS) {
        const next = board.neighbour(cell, d);
        if (next >= 0 && distance[next] === 99) { distance[next] = distance[cell]! + 1; queue.push(next); }
      }
    }
    return distance;
  });
}
