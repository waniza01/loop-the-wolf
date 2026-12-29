import type { Brush } from '../brush';
import type { Pose } from '../puppet';
import { drawShadow, footAt } from './parts';
import { coatFor, drawDizzyStars, drawWolfEye, type Coat } from './wolf-coat';
import { drawTurnedWolf } from './wolf-turned';

const BODY = 'M-45-44C-42-64-14-63 6-65C20-68 36-64 38-48C39-32 27-22 14-24C2-27-8-34-20-31C-33-27-49-28-45-44Z';
const TAIL = 'M7-8C-8-24-34-27-55-9C-65 0-60 9-50 8C-60 14-40 17-32 14C-18 16-2 13 7 7Z';
const SIZE = 0.82;

export function drawWolf(b: Brush, pose: Pose, trapped: boolean): void {
  const { walk, step, drag, seconds } = pose;
  const coat = coatFor(b);
  b.at(0, -pose.lift, 0, () => {
    if (pose.view !== 'side') return drawTurnedWolf(b, coat, pose, trapped);
    drawShadow(b, 64, 8);
    const rise = -Math.abs(Math.sin(step * 0.5 + 0.4)) * 7 * walk;
    const pitch = Math.cos(step) * 0.055 * walk;
    drawLeg(b, coat, pose, { x: -22, offset: 0.7, back: true, far: true });
    drawLeg(b, coat, pose, { x: 27, offset: 3.1, back: false, far: true });
    b.at(0, rise, pitch, () => {
      b.at(-40, -47, -0.62 * (1 - walk) + 0.16 * walk + Math.sin(step - 0.8) * 0.2 * walk + Math.sin(seconds * 2) * 0.07, () => drawTail(b, coat));
      // Longest when the front paws reach forward and the back paws push.
      const stretch = Math.cos(step - 0.2) * walk;
      b.at(0, 0, 0, () => drawBody(b, coat), 1 + stretch * 0.055 - pose.bounce * 0.6, 1 - stretch * 0.04 + pose.bounce);
      drawLeg(b, coat, pose, { x: -29, offset: 0, back: true, far: false });
      drawLeg(b, coat, pose, { x: 20, offset: 2.4, back: false, far: false });
      b.at(39, -71, -drag * 0.07 + Math.sin(step + 0.9) * 0.07 * walk + Math.sin(seconds * 1.8) * 0.02, () => drawHead(b, coat, pose, trapped));
    });
    if (trapped) drawDizzyStars(b, seconds, 48);
  }, SIZE);
}

interface Leg { x: number; offset: number; back: boolean; far: boolean }

function drawLeg(b: Brush, coat: Coat, { walk, step }: Pose, { x, offset, back, far }: Leg): void {
  const { reach, lift } = footAt(step + offset);
  b.at(x, -35, (-reach * 0.82 + (back ? 0.05 : -0.05)) * walk, () => {
    const fur = far ? coat.far : b.linear(-8, -8, 8, 20, [0, coat.middle], [1, coat.low]);
    b.shape(fur, 'M-9.5-9C-12 5-8 13-4 19H5C10 10 11-1 9.5-9Z');
    // The knee folds while the paw swings forward.
    b.at(0.5, 16, lift * 1.05 * walk, () => {
      b.shape(fur, 'M-4.8-3C-4.6 8-3.6 12-3.6 16C-3.6 20.4 9.6 20.6 9.4 16.4C8.4 13 4.6 12.6 4.2 8L4.8-3Z');
      if (!far) b.shape('rgba(230,217,242,.35)', 'M-3.4 14C-3.4 20 9 20 9 16.6C6 14.6 0 14-3.4 14Z');
    });
  });
}

function drawTail(b: Brush, coat: Coat): void {
  b.shape(b.linear(-10, -22, -16, 16, [0, coat.top], [0.5, coat.middle], [1, coat.low]), TAIL);
  b.inside(TAIL, () => b.glow(-62, 2, 32, '236,226,250', 0.95));
}

function drawBody(b: Brush, coat: Coat): void {
  b.shape(b.linear(-8, -66, 2, -22, [0, coat.top], [0.45, coat.middle], [1, coat.low]), BODY);
  b.inside(BODY, () => b.glow(-34, -30, 24, '20,8,50', 0.4));
  b.line('rgba(214,198,250,.7)', 3, 'M-38-54C-26-61-8-61 8-62');
  b.shape(b.linear(18, -64, 34, -22, [0, coat.middle], [0.4, coat.pale], [1, coat.paleLow]), 'M12-58C22-46 28-48 40-60C46-44 42-32 34-25L31-31L27-21L22-29L16-22C10-34 8-46 12-58Z');
}

function drawHead(b: Brush, coat: Coat, { drag, blink, seconds }: Pose, trapped: boolean): void {
  b.at(8, -17, 0.14, () => b.shape(coat.far, 'M-8 4C-8-10-3-20 2-25C8-17 11-6 10 4Z'));
  b.shape(b.linear(0, -26, 6, 20, [0, coat.top], [0.5, coat.middle], [1, coat.low]), 'M-20 7C-25-13-9-26 8-24C20-23 26-15 30-9C41-7 53-3 55 3C56 9 48 12 37 12C25 16 9 21-5 16C-15 14-19 12-20 7Z');
  b.at(-7, -17, -0.16 - drag * 0.12, () => {
    b.shape(b.linear(-8, -24, 8, 4, [0, coat.top], [1, coat.middle]), 'M-10 7C-11-8-6-21-1-28C7-18 11-6 11 5Z');
    b.shape('#c98bb0', 'M-5 4C-6-6-3-14 0-19C4-12 6-4 6 3Z');
  });
  b.shape(b.linear(0, 0, 10, 18, [0, coat.pale], [1, coat.paleLow]), 'M-13 13L-22 9L-15 6L-21 0C-8 5 4-2 15 1C28 4 44 1 55 3C55 9 47 11.6 37 12C25 16 9 21-5 16Z');
  b.oval(b.radial(b.lit(52, -1), -3, 8, [0, '#6b5570'], [1, '#170a1c']), 52, -0.5, 6.4, 5);
  b.oval('rgba(255,255,255,.75)', b.lit(52, -2), -2.6, 1.9, 1.2);
  b.line('#2a1434', 2, 'M52 6C42 11.5 31 11 22 7.6');
  b.shape('#fff', 'M41 9.6L43.6 15L45.6 8.7ZM31 10.4L33 14.6L35 10.6Z');
  b.at(15, -6, 0.08, () => drawWolfEye(b, coat, blink, trapped ? seconds : null));
  b.line(coat.far, 3.4, 'M5-15C11-15 18-12 23-7');
}
