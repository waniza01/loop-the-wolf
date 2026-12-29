import { describe, expect, it } from 'vitest';
import type { LevelData } from '../src/core/level';
import { playOut } from '../src/core/replay';
import { World } from '../src/core/world';

const level = (map: string[], more: Partial<LevelData> = {}): LevelData => ({ name: 'test', hint: '', map, solution: '', ...more });
const play = (map: string[], commands: string, more?: Partial<LevelData>, ticks = 400): World =>
  playOut(World.create(level(map, more)), commands, undefined, ticks);

describe('footprints', () => {
  it('lead a lamb to the barn', () => {
    expect(play(['Hl...B'], 'RRRRR').status).toBe('won');
  });
  it('do nothing for a lamb you did not walk through', () => {
    expect(play(['H....B', '...l..'], 'RRRRR').lambs[0]!.home).toBe(false);
  });
  it('are not left by a hop', () => {
    const world = play(['H.....B'], '*');
    expect(world.shepherd.cell).toBe(2);
    expect(world.trail.at(0, world.tick)).toBe(-1);
  });
  it('fade under falling snow', () => {
    const world = play(['H.....B'], 'RR', { snowfall: 30 }, 100);
    expect(world.trail.at(0, world.tick)).toBe(-1);
  });
  it('are not left on ice, and a lamb slides straight across it', () => {
    const world = play(['Hl~~~.B'], 'RRRRRR');
    expect(world.trail.at(3, world.tick)).toBe(-1);
    expect(world.status).toBe('won');
  });
});

describe('the wolf', () => {
  it('follows the trail and catches a shepherd who stops', () => {
    const world = play(['H.....', '..w..B'], 'RRRR');
    expect([world.status, world.lossReason]).toEqual(['lost', 'shepherd']);
  });
  it('stays in a closed ring', () => {
    const map = ['.....B', '.w....', '......', 'H.....'];
    const world = play(map, '', { trails: [[1, 1, 'RDLU']] }, 1000);
    expect(world.status).toBe('playing');
    expect(world.ringOf(world.wolves[0]!)).toHaveLength(4);
  });
  it('keeps its ring open under falling snow', () => {
    const map = ['.....B', '.w....', '......', 'H.....'];
    const world = play(map, '', { trails: [[1, 1, 'RDLU']], snowfall: 40 }, 1000);
    expect(world.ringOf(world.wolves[0]!)).toHaveLength(4);
  });
  it('loses the game when it reaches the barn', () => {
    const world = play(['w...B', '.....', 'H....'], '', { trails: [[0, 0, 'RRRR']] });
    expect(world.lossReason).toBe('barn');
  });
});
