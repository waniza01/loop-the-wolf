import { describe, expect, it } from 'vitest';
import { DOWN, DX, DY, LEFT, RIGHT, UP, type Dir } from '../src/core/direction';
import { Puppet } from '../src/view/puppet';
import { footAt } from '../src/view/sprites/parts';

describe('feet', () => {
  const phases = Array.from({ length: 60 }, (_, i) => (i / 60) * Math.PI * 2);

  it('swing forward in the air and stay behind the body on the snow', () => {
    for (const phase of phases) {
      const [now, next] = [footAt(phase), footAt(phase + 0.01)];
      if (now.lift > 0.05) expect(next.reach).toBeGreaterThan(now.reach);
      if (now.lift === 0 && next.lift === 0) expect(next.reach).toBeLessThanOrEqual(now.reach);
    }
  });
});

describe('characters', () => {
  /** Walks from the middle in one direction, after walking in another. */
  const walk = (first: Dir, then: Dir): Puppet => {
    const puppet = new Puppet(0, 3);
    let [x, y, seconds] = [0, 0, 0];
    for (const heading of [first, then]) {
      for (let frame = 0; frame < 40; frame++) {
        x += DX[heading] * 0.05;
        y += DY[heading] * 0.05;
        puppet.update({ x, y, lift: 0, heading }, 1 / 60, (seconds += 1 / 60));
      }
    }
    return puppet;
  };

  it.each<Dir>([RIGHT, DOWN, LEFT, UP])('look where they walk after coming from direction %i', (first) => {
    expect(walk(first, RIGHT)).toMatchObject({ view: 'side' });
    expect(walk(first, RIGHT).flip).toBeGreaterThan(0);
    expect(walk(first, LEFT)).toMatchObject({ view: 'side' });
    expect(walk(first, LEFT).flip).toBeLessThan(0);
    expect(walk(first, DOWN).view).toBe('front');
    expect(walk(first, UP).view).toBe('back');
  });
});
