import type { Brush } from '../brush';

/** Fur colours, from the sunny back to the shadow below, then the far legs and the light fur. */
export interface Coat { top: string; middle: string; low: string; far: string; pale: string; paleLow: string }
const DAY_COAT: Coat = { top: '#8f7cba', middle: '#5c4688', low: '#33214f', far: '#3b2756', pale: '#e6d9f2', paleLow: '#b8a3d2' };
const NIGHT_COAT: Coat = { top: '#7d72b8', middle: '#4a3f86', low: '#251c50', far: '#1d1642', pale: '#c9c2ee', paleLow: '#8d84c4' };

export const coatFor = (b: Brush): Coat => (b.palette.night ? NIGHT_COAT : DAY_COAT);

/** An eye around 0,0 that looks right. dizzyAt is the time for a turning swirl, or null for a normal eye. */
export function drawWolfEye(b: Brush, coat: Coat, blink: number, dizzyAt: number | null): void {
  if (dizzyAt !== null) {
    const swirl = new Path2D();
    swirl.moveTo(0, 0);
    for (let i = 1; i < 26; i++) swirl.lineTo(Math.cos(i * 0.62 + dizzyAt * 5) * i * 0.27, Math.sin(i * 0.62 + dizzyAt * 5) * i * 0.27);
    b.oval('#fff6d2', 0, 0, 8, 7.6);
    b.line('#3b1f4c', 1.8, swirl);
    return;
  }
  b.at(0, 0, 0, () => {
    b.oval('#fff3b8', 0, 0, 8, 6.6);
    b.oval(b.radial(2, 1, 6, [0, '#ffd23c'], [1, '#e07a12']), 2, 0.4, 5.4, 5.6);
    b.oval('#1a0a1c', 3, 0.4, 2, 4.4);
    b.oval('#fff', b.lit(2.4, -1.4), -2, 1.6);
    b.shape(coat.middle, 'M-10-8C-2-12 6-9 11-1C5-5-3-5-10-3Z');
  }, 1, Math.max(0.1, 1 - blink));
}

export function drawDizzyStars(b: Brush, seconds: number, x: number): void {
  for (let k = 0; k < 4; k++) {
    const angle = seconds * 4 + (k * Math.PI) / 2;
    b.at(x + Math.cos(angle) * 34, -122 + Math.sin(angle) * 10, angle, () => {
      b.glow(0, 0, 13, '255,214,90', 0.7);
      b.shape('#fff0a8', 'M0-8C1-2 2-1 8 0C2 1 1 2 0 8C-1 2-2 1-8 0C-2-1-1-2 0-8Z');
    });
  }
}
