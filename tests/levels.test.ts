import { describe, expect, it } from 'vitest';
import { playOut } from '../src/core/replay';
import { World } from '../src/core/world';
import { LEVELS, levelsOf, WORLDS } from '../src/levels';

describe.each(LEVELS.map((level) => [level.id, level] as const))('%s', (_id, { data }) => {
  it('can be won at a human pace', () => {
    expect(playOut(World.create(data), data.solution).status).toBe('won');
  });
  it('is not won by standing still', () => {
    expect(playOut(World.create(data), '', undefined, 1500).status).not.toBe('won');
  });
  it('has a name and a hint', () => {
    expect(data.name && data.hint).toBeTruthy();
  });
});

it('every world has levels', () => {
  for (const world of WORLDS) expect(levelsOf(world).length).toBeGreaterThanOrEqual(6);
});
