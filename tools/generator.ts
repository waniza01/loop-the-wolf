import type { LevelData } from '../src/core/level';
import { DX, DY, RIGHT, type Dir } from '../src/core/direction';
import { commandSymbol } from '../src/core/commands';
import type { LevelPlan } from './level-plan';

type Random = () => number;
type Spot = [number, number];

export const randomFrom = (seed: number): Random => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Draws one random map for a plan, or null when the pieces do not fit. */
export function sketch(plan: LevelPlan, seed: number): Omit<LevelData, 'solution'> | null {
  const random = randomFrom(seed);
  const [width, height] = plan.size ?? [11, 8];
  const map = Array.from({ length: height }, () => Array<string>(width).fill('.'));
  const trails: [number, number, string][] = [];
  const upTo = (n: number): number => Math.floor(random() * n);
  const free = (x: number, y: number): boolean => map[y]?.[x] === '.' && !trailCells.has(y * width + x);
  const trailCells = new Set<number>();

  const place = (symbol: string, keepFrom: Spot[] = [], distance = 0): Spot | null => {
    for (let attempt = 0; attempt < 60; attempt++) {
      const x = upTo(width);
      const y = 1 + upTo(height - 2);
      if (!free(x, y) || keepFrom.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < distance)) continue;
      map[y]![x] = symbol;
      return [x, y];
    }
    return null;
  };

  const layRing = (symbol: string): boolean => {
    for (let attempt = 0; attempt < 40; attempt++) {
      const w = 1 + upTo(2);
      const h = 1 + upTo(2);
      const x = upTo(width - w);
      const y = upTo(height - h);
      const path = 'R'.repeat(w) + 'D'.repeat(h) + 'L'.repeat(w) + 'U'.repeat(h);
      const cells = walk(x, y, path, width);
      if (cells.some((c) => !free(c % width, Math.floor(c / width)))) continue;
      cells.forEach((c) => trailCells.add(c));
      trails.push([x, y, path]);
      map[y]![x] = symbol;
      return true;
    }
    return false;
  };

  /** A winding trail that takes a wolf to a lamb. */
  const layHunt = (): boolean => {
    for (let attempt = 0; attempt < 60; attempt++) {
      let x = upTo(width);
      let y = upTo(height);
      const start: Spot = [x, y];
      const used = new Set<number>();
      let path = '';
      let dir = upTo(4) as Dir;
      while (path.length < 22 && free(x, y) && !used.has(y * width + x)) {
        used.add(y * width + x);
        const onward = (d: number): boolean => free(x + DX[d]!, y + DY[d]!) && !used.has((y + DY[d]!) * width + x + DX[d]!);
        const turns = ([dir, (dir + 1) % 4, (dir + 3) % 4] as Dir[]).filter(onward);
        if (turns.length === 0) break;
        dir = turns.includes(dir) && random() < 0.72 ? dir : turns[upTo(turns.length)]!;
        path += commandSymbol(dir);
        x += DX[dir];
        y += DY[dir];
      }
      if (path.length < 17) continue;
      walk(...start, path, width).forEach((c) => trailCells.add(c));
      trails.push([...start, path]);
      map[start[1]]![start[0]] = 'w';
      map[y]![x] = 'l';
      return true;
    }
    return false;
  };

  for (let i = 0; i < (plan.lakes ?? 0); i++) {
    const w = plan.lakes === 1 ? 5 + upTo(3) : 3 + upTo(2);
    const h = 2 + upTo(3);
    const left = 1 + upTo(width - w - 1);
    const top = 1 + upTo(height - h - 1);
    for (let y = top; y < top + h; y++) {
      const inset = h > 2 && (y === top || y === top + h - 1) ? 1 : 0;
      for (let x = left + inset; x < left + w - inset; x++) map[y]![x] = '~';
    }
  }
  for (let i = 0; i < (plan.walls ?? 0); i++) {
    const x = plan.walls === 1 ? 3 + upTo(width - 6) : (i === 0 ? 3 : width - 5) + upTo(2);
    const gap = 1 + upTo(height - 3);
    const gapSize = 1 + upTo(2);
    for (let y = 0; y < height; y++) if (y < gap || y >= gap + gapSize) map[y]![x] = 'T';
  }
  for (let i = 0; i < (plan.hunts ?? 0); i++) if (!layHunt()) return null;
  for (let i = 0; i < (plan.wolfRings ?? 0); i++) if (!layRing('w')) return null;
  for (let i = 0; i < (plan.lambRings ?? 0); i++) if (!layRing('l')) return null;

  const barn = place('B');
  const shepherd = barn && place('H', [barn], 3);
  if (!barn || !shepherd) return null;
  for (let i = 0; i < plan.lambs; i++) if (!place('l', [barn, shepherd], 5)) return null;
  for (let i = 0; i < (plan.wolves ?? 0); i++) if (!place('w', [barn, shepherd], 3)) return null;
  for (let i = 0; i < plan.trees; i++) {
    // Most trees stand at the edge, so the middle stays open for rings.
    const edge = random() < 0.7;
    const x = edge && random() < 0.5 ? (random() < 0.5 ? 0 : width - 1) : upTo(width);
    const y = edge && x > 0 && x < width - 1 ? (random() < 0.5 ? 0 : height - 1) : upTo(height);
    if (free(x, y)) map[y]![x] = 'T';
  }
  return {
    name: plan.name,
    hint: plan.hint,
    map: map.map((row) => row.join('')),
    ...(trails.length > 0 && { trails }),
    ...(plan.snowfall && { snowfall: plan.snowfall }),
  };
}

function walk(x: number, y: number, path: string, width: number): number[] {
  const cells: number[] = [];
  for (const symbol of path) {
    cells.push(y * width + x);
    const d = 'RDLU'.indexOf(symbol) + RIGHT;
    x += DX[d]!;
    y += DY[d]!;
  }
  return cells;
}
