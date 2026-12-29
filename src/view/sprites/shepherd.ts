import type { Brush } from '../brush';
import type { Pose, View } from '../puppet';
import { drawEye, drawLegPair, drawShadow, footAt } from './parts';

const CLOAK = 'M-10-70C-28-60-36-30-38-12C-39-5-31-2-24-6C-18-1-10-1-4-5C4 0 12 0 18-5C25-1 36-4 38-12C36-30 28-60 10-70Z';
const HOOD = 'M-31 4C-33-23-14-35 4-34C25-33 34-14 32 5C31 21 18 29 2 29C-16 29-30 21-31 4Z';
const FUR_PUFFS = 18;

export function drawShepherd(b: Brush, pose: Pose): void {
  const { walk, step, drag, seconds, view } = pose;
  const side = view === 'side';
  /** Wind pushes the clothes sideways only in a side view. */
  const wind = side ? drag : pose.look * drag * 0.6;
  const bob = walk * Math.abs(Math.sin(step)) * 5 + Math.sin(seconds * 2.2) * 0.8 * (1 - walk);
  drawShadow(b, 42 - pose.lift * 0.12);
  b.at(0, -pose.lift, wind * 0.07, () => {
    if (side) drawBoots(b, walk, step);
    else drawLegPair(b, walk, step, { apart: 11, top: -14, width: 8.5, length: 12, stride: 12, forward: view === 'front' ? 1 : -1, paint: '#7a3b30', foot: b.linear(-8, 6, 8, 16, [0, '#a85a3a'], [1, '#5d2a2a']) });
    b.at(0, -bob, 0, () => {
      if (side) drawScarfTail(b, drag, seconds);
      const hands = handsAt(pose);
      if (!hands.right.near) drawCrook(b, hands.right.x, wind, seconds);
      drawCloak(b, side ? drag : wind + Math.sin(step) * 0.22 * walk, view);
      drawScarf(b);
      if (hands.left.near) drawFreeArm(b, hands.left.x, pose);
      if (hands.right.near) drawCrook(b, hands.right.x, wind, seconds);
      b.at(1, -85, wind * 0.05 + Math.sin(step) * 0.035 * walk, () => drawHead(b, pose));
      if (view === 'back') drawScarfOnBack(b, drag, seconds);
    });
  }, 1 - pose.bounce * 0.7, 1 + pose.bounce);
}

function drawBoots(b: Brush, walk: number, step: number): void {
  for (const far of [true, false]) {
    const { reach, lift } = footAt(step + (far ? Math.PI : 0));
    const x = reach * 16 * walk + (far ? 8 : -8) * (1 - walk);
    // The toes point down when the foot leaves the snow, and up just before it lands.
    b.at(x, -lift * 11 * walk, -reach * 0.4 * Math.min(1, lift * 2) * walk, () => {
      const leather = far ? '#5d2a2a' : b.linear(-8, -18, 10, 0, [0, '#b8643e'], [1, '#6d2f2a']);
      b.shape(leather, 'M-9-18C-8-21 6-21 7-17L8-9C16-8 19-3 17 0C8 2-4 2-10 0C-12-6-10-12-9-18Z');
      if (!far) b.line('rgba(255,220,180,.5)', 2, 'M-5-15C-6-10-6-7-5-5');
    });
  }
}

/** The loose end of the scarf waves in the wind behind the shepherd. */
function drawScarfTail(b: Brush, drag: number, seconds: number): void {
  const wind = 0.25 + drag;
  const ribbon = (shift: number): Path2D => {
    const path = new Path2D();
    path.moveTo(-8, -63);
    for (let i = 1; i <= 7; i++) {
      const wave = Math.sin(seconds * 9 * wind + i * 0.85 + shift) * i * 1.15 * wind;
      path.lineTo(-8 - i * 6.4 * (0.28 + drag * 0.85), -63 + i * 6.6 * (1 - drag * 0.72) + wave + shift * 3);
    }
    return path;
  };
  b.line('#9c1830', 11, ribbon(1));
  b.line('#d42f3b', 10, ribbon(0));
  b.line('rgba(255,150,130,.55)', 3, ribbon(-0.5));
}

/** Seen from behind, the end of the scarf hangs down the back and flutters. */
function drawScarfOnBack(b: Brush, drag: number, seconds: number): void {
  const wave = (i: number): number => Math.sin(seconds * 7 + i) * (1 + drag * 3) * (i / 4);
  const ribbon = (shift: number): Path2D => new Path2D(`M4-58C${6 + wave(1)}-50 ${2 + wave(2)}-42 ${5 + wave(3) + shift}-34S${1 + wave(4)}-24 ${4 + wave(5) + shift}-18`);
  b.line('#9c1830', 11, ribbon(2));
  b.line('#dd3440', 9.5, ribbon(0));
  b.line('rgba(255,150,130,.5)', 2.6, ribbon(-1.5));
}

function drawCloak(b: Brush, drag: number, view: View): void {
  const sway = -drag * 16;
  b.ctx.save();
  // The hem swings back while the shoulders stay in place.
  b.ctx.transform(1, 0, sway / 66, 1, sway, 0);
  b.shape(b.linear(-32, -66, 34, -2, [0, '#ffe988'], [0.42, '#ffc531'], [0.8, '#ee951c'], [1, '#cf6a14']), CLOAK);
  b.inside(CLOAK, () => {
    b.glow(b.lit(0, 40), -12, 46, '150,44,30', 0.62);
    b.glow(0, -68, 30, '160,58,20', 0.6);
    b.line('rgba(178,84,14,.4)', 3.4, 'M-13-52C-20-34-23-20-23-5');
    b.line('rgba(178,84,14,.34)', 3, 'M12-50C17-34 19-18 18-4');
    b.onSunnySide(() => b.line('rgba(255,250,214,.85)', 5, 'M-24-46C-31-32-34-20-35-11'));
  });
  if (view === 'back') b.line('rgba(178,84,14,.4)', 3, 'M1-56C3-38 2-20 1-5');
  else for (const y of [-46, -32]) b.oval(b.linear(0, y - 3, 0, y + 3, [0, '#c8713a'], [1, '#7a3420']), 2.5, y, 3, 2.8);
  b.ctx.restore();
}

function drawScarf(b: Brush): void {
  b.shape(b.linear(-20, -66, 18, -42, [0, '#ff7d68'], [0.5, '#dd3440'], [1, '#a11a34']), 'M-23-66C-20-54 20-52 24-65C27-54 21-43 8-42C-7-40-24-46-23-66Z');
  b.line('rgba(255,190,170,.5)', 2, 'M-18-57C-8-50 8-49 18-55');
}

/** How far the hands are in front of the body, and out to the side. The right hand holds the crook. */
const REACH = { right: { ahead: 30, out: 31 }, left: { ahead: 5, out: -27 } } as const;

interface Hand { x: number; /** On our side of the body, so it is drawn on top. */ near: boolean }

/** The hands move around the body as it turns, so the crook always stays in the same hand. */
function handsAt({ angle, view }: Pose): { right: Hand; left: Hand } {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  // A side view that looks left is drawn mirrored, so places are mirrored back.
  const mirror = view === 'side' && cos < 0 ? -1 : 1;
  const place = ({ ahead, out }: { ahead: number; out: number }): Hand => ({ x: (ahead * cos - out * sin) * mirror, near: out * cos + ahead * sin > -1 });
  return { right: place(REACH.right), left: place(REACH.left) };
}

const SLEEVE = [[0, '#ffc936'], [1, '#df7f18']] as const;

function drawArm(b: Brush, x: number, y: number): void {
  b.line(b.linear(-14, -56, 14, -34, ...SLEEVE), 14, new Path2D(`M${x * 0.5}-54C${x * 0.73}-50 ${x * 0.9} ${y - 9} ${x * 0.93} ${y - 3}`));
  b.oval(b.radial(b.lit(x, -2), y - 3, 10, [0, '#ff7a66'], [1, '#b8203a']), x, y, 7.6, 7);
}

/** The empty hand swings with the steps. */
function drawFreeArm(b: Brush, x: number, { walk, step, view }: Pose): void {
  // Arms swing against the near leg.
  const swing = -footAt(step).reach * walk;
  if (view === 'side') drawArm(b, x + swing * 13, -33 - Math.abs(swing) * 3);
  else drawArm(b, x, -33 + swing * 4);
}

/** The crook, its lantern and the hand that holds it. */
function drawCrook(b: Brush, x: number, drag: number, seconds: number): void {
  // The hook points away from the body, and looks narrow while it passes in front.
  const width = Math.max(-1, Math.min(1, x / 18)) || 0.05;
  b.at(x - width * 30, 0, 0, () => drawStaff(b, drag, seconds), width, 1);
  drawArm(b, x, -35);
}

function drawStaff(b: Brush, drag: number, seconds: number): void {
  const { night } = b.palette;
  b.line(b.linear(26, 0, 34, 0, [0, '#c98552'], [1, '#7a3f2c']), 6, 'M31 4L30-80C30-101 53-101 52-84');
  b.line('rgba(255,225,180,.55)', 1.6, 'M29-4L28.5-78');
  b.at(52, -84, drag * 0.55 + Math.sin(seconds * 3.1) * 0.09, () => {
    b.ctx.globalCompositeOperation = 'lighter';
    b.glow(0, 16, night ? 92 : 46, '255,176,72', night ? 0.75 : 0.42);
    b.ctx.globalCompositeOperation = 'source-over';
    b.line('#6d3a2a', 2, 'M0 0V7');
    b.shape('#8a4a2c', 'M-7 7H7L5 11H-5Z');
    b.shape(b.radial(0, 17, 10, [0, '#fffbe0'], [0.6, '#ffd45e'], [1, '#f59a2a']), 'M-6 11H6V23H-6Z');
    b.line('#8a4a2c', 1.8, 'M-6 11V23M6 11V23M0 11V23');
    b.shape('#8a4a2c', 'M-8 23H8V26H-8Z');
  });
}

function drawHead(b: Brush, { walk, drag, blink, seconds, view, look }: Pose): void {
  const flutter = Math.sin(seconds * 3) * 0.06;
  const tip = (): void => b.shape(b.linear(-34, -8, 4, 10, [0, '#ffd552'], [1, '#dc8217']), 'M8-9C-8-18-30-14-38 3C-28-2-18 4-8 16Z');
  if (view === 'side') b.at(-15, -22, -drag * 0.45 + flutter, tip);
  // From the front, only the end of the hood shows above the head.
  if (view === 'front') b.at(-2 - look * 10, -30, 0.75 + flutter - drag * 0.2, tip, 0.62);
  b.shape(b.radial(b.lit(0, -12), -18, 60, [0, '#fff0a4'], [0.35, '#ffcf42'], [0.78, '#ee9a20'], [1, '#c9680f']), HOOD);
  b.inside(HOOD, () => {
    b.glow(b.lit(0, 30), 24, 34, '150,50,20', 0.5);
    b.onSunnySide(() => b.line('rgba(255,252,225,.9)', 4.5, 'M-26-6C-24-20-12-29 2-30'));
  });
  if (view === 'back') {
    b.line('rgba(170,80,12,.45)', 2.6, 'M1-32C3-14 3 8 1 26');
    b.at(3, -20, -1.15 + flutter * 2 + drag * 0.15, tip, 0.85);
  } else b.at(view === 'side' ? 0 : (look - 1) * 7 + 1, 0, 0, () => drawFace(b, walk, blink));
}

function drawFace(b: Brush, walk: number, blink: number): void {
  for (let i = 0; i < FUR_PUFFS; i++) {
    const angle = (i / FUR_PUFFS) * Math.PI * 2;
    const inShadow = i > 1 && i < 9;
    b.oval(inShadow ? '#ecc5bd' : '#fff6e8', 7 + Math.cos(angle) * 22.5, 3 + Math.sin(angle) * 21, 5.6);
  }
  b.oval(b.radial(b.lit(7, -6), -3, 29, [0, '#ffe9d2'], [0.5, '#fbc8a0'], [1, '#dc8b70']), 7, 4, 20, 18.6);
  b.glow(-4, 11, 9, '242,92,92', 0.62);
  b.glow(20, 11, 8, '242,92,92', 0.55);
  b.shape(b.linear(0, -18, 0, -3, [0, '#8a4424'], [1, '#5a2418']), 'M-13-2C-13-15 0-18 10-16.6C20-15 26-9 27-2C23-7 18-9 14-12.4C10-8.6 3-8-2-10.4C-5-6.6-9-3.6-13-2Z');
  for (const [x, side] of [[-0.6, -1], [14.6, 1]] as const) {
    drawEye(b, { x, y: 5, width: 5.6, height: 7, iris: ['#b5793a', '#4d2614'], look: 0.9, blink });
    const [corner, top] = [1.4 + blink * 4.6, -3 + blink * 8];
    b.line('#5a2620', 1.5, new Path2D(`M${x - 5} ${corner}C${x - 2.4} ${top} ${x + 2.4} ${top} ${x + 5} ${corner}M${x + side * 5} ${corner}l${side * 1.9} -1.5`));
  }
  b.oval('#ec9079', 7.6, 11.2, 2.3, 1.7);
  b.oval('rgba(255,240,225,.8)', 7.1, 10.7, 0.8, 0.5);
  if (walk > 0.4) {
    b.shape('#8e2a35', 'M3 14.6C6 15.8 10 15.8 13 14.4C12.4 19.4 4.8 19.8 3 14.6Z');
    b.shape('#ff9a94', 'M5.4 17.4C7.2 16.6 9.6 16.6 11.2 17.1C9.6 18.8 7 18.9 5.4 17.4Z');
  } else b.line('#93373a', 1.8, 'M3 14.6C5.6 17.4 10.4 17.4 13.2 14.4');
}
