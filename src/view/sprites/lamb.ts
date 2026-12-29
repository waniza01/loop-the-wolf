import type { Brush } from '../brush';
import type { Pose } from '../puppet';
import { drawEye, drawLegPair, drawShadow, fluff, footAt } from './parts';

const BODY = fluff(-1, -35, 28, 19, 11);
/** The body seen from the front or the back: rounder and shorter. */
const ROUND_BODY = fluff(0, -34, 23, 20, 10);
const BACK_OF_HEAD = fluff(1.5, -4, 13, 14, 8, 1.2);
const TOPKNOT = fluff(2, -17, 12, 7, 7);
const TAIL = fluff(-3, 0, 7, 6, 6);
const CURLS = [
  'M-20-42c2-7 12-6 11 1c-1 4-6 4-6 0', 'M-4-47c2-7 12-6 11 1c-1 4-6 4-6 0',
  'M-13-28c2-6 11-5 10 1c-1 4-6 3-5 0', 'M5-31c2-6 11-5 10 1c-1 4-6 3-5 0',
];
/** All feet push off together at the bottom of the hop. The back legs start a little earlier than the front legs. */
const PUSH = Math.PI * 1.5;
/** Place, point in the leg cycle, and whether the leg is on the far side. */
const LEGS = [[-13, PUSH + 0.9, true], [18, PUSH - 0.9, true], [-21, PUSH + 0.5, false], [10, PUSH - 0.5, false]] as const;

export function drawLamb(b: Brush, pose: Pose): void {
  if (pose.view === 'side') drawFromSide(b, pose);
  else drawTurned(b, pose);
}

function drawFromSide(b: Brush, pose: Pose): void {
  const { walk, step, drag, seconds } = pose;
  const hop = Math.abs(Math.sin(step)) * 12 * walk;
  drawShadow(b, 40 - hop * 0.8, 4);
  for (const [x, offset, far] of LEGS) {
    const { reach, lift } = footAt(step * 2 + offset);
    b.at(x, -20 - hop * 0.55 - lift * 4 * walk, -reach * 0.62 * walk, () => {
      b.shape(far ? '#4c2b46' : b.linear(-4, 0, 4, 18, [0, '#90637a'], [1, '#53304c']), 'M-4.4-4H4.4L3.8 13H-3.8Z');
      b.shape('#301a30', 'M-4.2 12H4.2L5 19C2 20.4-2 20.4-5 19Z');
    });
  }
  b.at(0, -hop, Math.cos(step) * 0.09 * walk, () => {
    drawWool(b, walk, seconds);
    drawBell(b, walk, step, drag);
    b.at(27, -57, -drag * 0.1 + Math.sin(seconds * 1.7) * 0.035, () => drawHead(b, pose));
  }, 1 - pose.bounce * 0.7, 1 + pose.bounce + Math.sin(seconds * 2.4) * 0.012);
}

/** Walking towards us or away from us. */
function drawTurned(b: Brush, pose: Pose): void {
  const { walk, step, drag, seconds, view, look } = pose;
  const front = view === 'front';
  const hop = Math.abs(Math.sin(step)) * 11 * walk;
  drawShadow(b, 34 - hop * 0.6, 4);
  const leg = { width: 4.6, length: 15, stride: 11, foot: '#301a30', forward: front ? 1 : -1 } as const;
  drawLegPair(b, walk, step * 2, { ...leg, apart: 13, top: -21 - hop * 0.6, paint: '#4c2b46', start: Math.PI / 2 });
  drawLegPair(b, walk, step * 2, { ...leg, apart: 8, top: -17 - hop * 0.6, paint: b.linear(-4, 0, 4, 16, [0, '#90637a'], [1, '#53304c']) });
  b.at(0, -hop, Math.sin(step) * 0.05 * walk, () => {
    const head = (): void => b.at(look * 9, (front ? -53 : -58) + Math.sin(step * 2) * 1.6 * walk, look * 0.06, () => drawHead(b, pose));
    if (!front) head();
    b.shape(b.radial(-10, -50, 58, [0, '#ffffff'], [0.42, '#fff7f0'], [0.72, '#f2d3d8'], [1, '#c497ba']), ROUND_BODY);
    b.inside(ROUND_BODY, () => b.glow(5, -10, 32, '160,96,150', 0.4, 0.6));
    for (const [x, y] of [[-20, -3], [6, -9], [-9, 11]] as const) b.at(x, y, 0, () => b.line('rgba(206,152,182,.6)', 2, CURLS[3]!));
    if (front) {
      b.line('#d42f3b', 6, 'M-14-40C-7-32 7-32 14-40');
      b.at(look * 4, -33, Math.sin(step * 2) * 0.3 * walk, () => drawBellBody(b));
      head();
    } else b.at(0, -33 + drag * 2, Math.PI / 2 + Math.sin(seconds * 11) * 0.3 * (0.35 + walk), () => b.shape(b.radial(-5, -4, 14, [0, '#fff'], [1, '#dcb2c6']), TAIL), -1.25);
  }, 1 - pose.bounce * 0.7, 1 + pose.bounce + Math.sin(seconds * 2.4) * 0.012);
}

function drawWool(b: Brush, walk: number, seconds: number): void {
  b.at(-31, -38, Math.sin(seconds * 11) * 0.22 * (0.35 + walk), () =>
    b.shape(b.radial(b.lit(-3, -2), -4, 14, [0, '#fff'], [1, '#e3bccb']), TAIL));
  b.shape(b.radial(b.lit(-1, -12), -52, 64, [0, '#ffffff'], [0.42, '#fff7f0'], [0.72, '#f2d3d8'], [1, '#c497ba']), BODY);
  b.inside(BODY, () => b.glow(b.lit(0, 6), -10, 34, '160,96,150', 0.4, 0.6));
  for (const curl of CURLS) b.line('rgba(206,152,182,.6)', 2, curl);
}

function drawBell(b: Brush, walk: number, step: number, drag: number): void {
  b.line('#d42f3b', 6, 'M12-40C17-33 26-31 33-35');
  b.at(25, -31, drag * 0.5 + Math.sin(step * 2) * 0.35 * walk, () => drawBellBody(b));
}

function drawBellBody(b: Brush): void {
  b.oval(b.radial(b.lit(0, -2), 3, 8, [0, '#fff6bd'], [0.5, '#ffc531'], [1, '#c4760f']), 0, 5, 5.6, 5.4);
  b.line('#8a4a10', 1.6, 'M0 6V9');
}

/** look moves the eyes, nose and ears, so the head turns smoothly from the side to the front. */
function drawHead(b: Brush, { walk, step, blink, view, look }: Pose): void {
  const middle = 1.5;
  const near = Math.abs(look);
  const flap = 0.18 + Math.sin(step * 2 + 0.6) * 0.28 * walk;
  b.at(middle - 13 + near * 1.5, -6, -flap, () => {
    b.shape('#6b4159', 'M4-3C-8-9-23-3-25 7C-15 12-1 9 4-3Z');
    if (view !== 'back') b.shape('#f0a0a6', 'M0-1C-8-4-18 0-20 5C-12 8-3 6 0-1Z');
  });
  b.at(middle + 13 + near * 0.5, -7, flap, () => {
    b.shape('#5b354c', 'M-4-3C6-8 17-3 18 6C10 10-1 7-4-3Z');
    if (view !== 'back') b.shape('#dc8a96', 'M-1-1C5-4 12-1 14 4C8 6 1 4-1-1Z');
  }, 1.3 - near * 0.3);
  b.shape(b.radial(b.lit(1.5, -4.5), -8, 32, [0, '#a77791'], [0.5, '#7b4e68'], [1, '#472544']), 'M-13-6C-14-19 15-20 16-5C18 5 14 17 5 18C-6 19-13 8-13-6Z');
  if (view === 'back') b.shape(b.radial(-5, -12, 30, [0, '#ffffff'], [0.55, '#fbe8e6'], [1, '#d3a6c0']), BACK_OF_HEAD);
  else {
    const eyes = middle + look * 1.6;
    b.at(middle - 7.5 + look * 6, 0, 0, () => {
      b.oval('rgba(255,205,196,.3)', 7, 10.5, 8.4, 6.4);
      b.shape('#ff9aa4', 'M3.8 7.4C5.6 6.2 9.4 6.2 11.2 7.4C10.6 10 8.6 11.2 7.5 11.6C6.4 11.2 4.4 10 3.8 7.4Z');
      b.line('#34162c', 1.7, 'M7.5 11.6V13C6 15.4 3.4 15 2.6 13.6M7.5 13C9 15.4 11.6 15 12.4 13.6');
    });
    b.glow(eyes - 9.1, 8, 7, '255,120,130', 0.4);
    b.glow(eyes + 10.9, 7, 6, '255,120,130', 0.35);
    drawEye(b, { x: eyes - 6.5, y: -0.6, width: 5.2, height: 6.6, iris: ['#6e4030', '#26121c'], look, blink });
    drawEye(b, { x: eyes + 6.5, y: -0.8, width: 5.1 - near * 0.3, height: 6.5, iris: ['#6e4030', '#26121c'], look, blink });
  }
  b.shape(b.radial(b.lit(2, -5), -23, 24, [0, '#ffffff'], [0.6, '#fff1ea'], [1, '#dcb2c6']), TOPKNOT);
}
