import type { Brush } from '../brush';
import type { Pose } from '../puppet';
import { drawLegPair, drawShadow, fluff } from './parts';
import { drawDizzyStars, drawWolfEye, type Coat } from './wolf-coat';

const TAIL = 'M-7-5C-21 8-24 32-11 50C-5 58 5 58 11 50C24 32 21 8 7-5Z';
const HEAD_SIZE = 1.2;
const CHEST = fluff(0, -44, 17, 20, 9, 1.22);

/** The wolf walking towards us or away from us. */
export function drawTurnedWolf(b: Brush, coat: Coat, pose: Pose, trapped: boolean): void {
  const { walk, step, seconds, view, look } = pose;
  const front = view === 'front';
  const rise = -Math.abs(Math.sin(step)) * 6 * walk;
  const sway = Math.sin(step) * 0.05 * walk;
  const swish = Math.sin(step + 0.8) * 0.32 * walk + Math.sin(seconds * 2.2) * 0.12;
  drawShadow(b, 44, 5);
  const leg = { width: 6.4, length: 26, stride: 15, foot: coat.low, forward: front ? 1 : -1 } as const;
  drawLegPair(b, walk, step, { ...leg, apart: 18, top: -30 + rise * 0.5, paint: coat.far, foot: coat.far, start: 2.2 });
  drawLegPair(b, walk, step, { ...leg, apart: 10.5, top: -27 + rise * 0.5, paint: b.linear(0, -6, 0, 28, [0, coat.middle], [1, coat.low]) });
  b.at(0, rise, sway, () => {
    const head = (): void => b.at(look * 12, -80 + Math.sin(step * 2 + 0.7) * 2.2 * walk, look * 0.08 - sway, () => {
      if (front) drawFace(b, coat, pose, trapped);
      else drawBackOfHead(b, coat);
    }, HEAD_SIZE);
    if (front) {
      // The tail shows behind the body, on one side and then the other.
      b.at(6, -44, -1.95 + swish, () => drawTail(b, coat), 0.95);
      drawTorso(b, coat);
      b.shape(b.linear(0, -64, 0, -22, [0, coat.pale], [1, coat.paleLow]), CHEST);
      head();
    } else {
      head();
      drawTorso(b, coat);
      b.at(0, -52, swish - look * 0.4, () => drawTail(b, coat));
    }
  }, 1 - pose.bounce * 0.6, 1 + pose.bounce);
  if (trapped) drawDizzyStars(b, seconds, 0);
}

function drawTorso(b: Brush, coat: Coat): void {
  const torso = 'M-25-40C-27-62-14-71 0-71C14-71 27-62 25-40C24-25 13-19 0-19C-13-19-24-25-25-40Z';
  b.shape(b.linear(-14, -68, 12, -20, [0, coat.top], [0.45, coat.middle], [1, coat.low]), torso);
  b.inside(torso, () => b.glow(16, -26, 26, '20,8,50', 0.4));
  b.line('rgba(214,198,250,.55)', 2.6, 'M-21-50C-20-60-14-66-6-68');
}

function drawTail(b: Brush, coat: Coat): void {
  b.shape(b.linear(-14, 0, 14, 40, [0, coat.top], [0.5, coat.middle], [1, coat.low]), TAIL);
  b.inside(TAIL, () => {
    b.glow(0, 58, 34, '240,232,252', 1);
    b.glow(0, 60, 24, '240,232,252', 1);
    b.line('rgba(224,210,252,.75)', 4, 'M-7-2C-19 10-21 30-12 45');
  });
  b.line('rgba(30,14,60,.35)', 1, TAIL);
}

/** A pair of things that mirror each other, such as ears and eyes. */
function onBothSides(b: Brush, x: number, y: number, draw: () => void): void {
  for (const side of [-1, 1]) b.at(side * x, y, 0, draw, -side, 1);
}

const HEAD = 'M-23-1C-26-16-15-25 0-25C15-25 26-16 23-1C21 8 15 13 11 16C7 21 4 23 0 23C-4 23-7 21-11 16C-15 13-21 8-23-1Z';

function drawSkull(b: Brush, coat: Coat, inner: string): void {
  onBothSides(b, 14, -17, () => {
    b.shape(b.linear(-8, -24, 8, 4, [0, coat.top], [1, coat.middle]), 'M-10 5C-13-8-9-21-4-28C5-19 10-8 11 4Z');
    b.shape(inner, 'M-5 3C-8-7-5-14-3-19C2-13 5-5 6 3Z');
  });
  b.shape(b.linear(-6, -26, 6, 20, [0, coat.top], [0.5, coat.middle], [1, coat.low]), HEAD);
}

function drawBackOfHead(b: Brush, coat: Coat): void {
  drawSkull(b, coat, coat.far);
  b.line('rgba(214,198,250,.5)', 2.6, 'M-16-14C-11-21-4-23 2-23');
}

function drawFace(b: Brush, coat: Coat, { blink, seconds, look }: Pose, trapped: boolean): void {
  drawSkull(b, coat, '#c98bb0');
  b.shape(b.linear(0, -2, 0, 22, [0, coat.pale], [1, coat.paleLow]), 'M-23-2L-31 8L-22 9L-24 16L-13 15C-9 20-5 23 0 23C5 23 9 20 13 15L24 16L22 9L31 8L23-2C15-4 9 2 6-4C4-9-4-9-6-4C-9 2-15-4-23-2Z');
  b.at(look * 7, 0, 0, () => {
    onBothSides(b, 10.5, -5, () => b.at(0, 0, 0, () => drawWolfEye(b, coat, blink, trapped ? seconds : null), 0.86));
    b.oval(b.radial(-2, 7, 13, [0, '#ffffff'], [1, coat.pale]), 0, 11, 9.5, 8.4);
    b.oval(b.radial(-1, 4, 7, [0, '#6b5570'], [1, '#170a1c']), 0, 6.4, 5.6, 4.2);
    b.oval('rgba(255,255,255,.75)', -1.6, 4.8, 1.7, 1);
    b.shape('#fff', 'M-6 15.4L-4.4 19.6L-2.6 16.2ZM6 15.4L4.4 19.6L2.6 16.2Z');
    b.line('#2a1434', 1.9, 'M0 10V13.6C-1 16.8-5 17-7.6 14.4M0 13.6C1 16.8 5 17 7.6 14.4');
  });
}
