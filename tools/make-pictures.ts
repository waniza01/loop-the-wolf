/** npm run pictures   Draws the README animations with the same code as the game. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createCanvas, GlobalFonts, type Canvas, Path2D, type SKRSContext2D } from '@napi-rs/canvas';
import wawoff2 from 'wawoff2';
import { TICK_MS } from '../src/config/rules';
import { FONTS, PALETTES, UI, type PaletteName } from '../src/config/theme';
import type { LevelData } from '../src/core/level';
import { Replay } from '../src/core/replay';
import { World } from '../src/core/world';
import { BoardPainter, boardHeight } from '../src/view/board-painter';
import { Brush } from '../src/view/brush';
import { LandscapePainter, LOOP_SECONDS, paintChase } from '../src/view/landscape-painter';
import { RESTING } from '../src/view/puppet';
import { drawWolf } from '../src/view/sprites/wolf';
import { saveWebp } from './webp';

// The drawing code is written for browsers. These two parts are missing in Node.
Object.assign(globalThis, { Path2D, OffscreenCanvas: function (width: number, height: number) { return createCanvas(width, height); } });

const ROOT = join(import.meta.dirname, '..');
for (const [alias, name] of [['Title', FONTS.title], ['Body', FONTS.body]] as const) {
  const file = name.toLowerCase();
  const packed = readFileSync(join(ROOT, `node_modules/@fontsource/${file}/files/${file}-latin-800-normal.woff2`));
  GlobalFonts.register(Buffer.from(await wawoff2.decompress(packed)), alias);
}

const FRAME_MS = 40;
const PAUSE_MS = 1200;
const asBrowser = (ctx: SKRSContext2D): CanvasRenderingContext2D => ctx as unknown as CanvasRenderingContext2D;

const PICTURES: Record<string, () => Promise<void> | void> = {
  share: () => sharePicture(),
  icon: () => icon(),
  button: () => playButton(),
  banner: () => banner(),
  play: () => levelPicture('play', 'meadow/04-ring-the-wolf', 'dusk', 720),
  meadow: () => levelPicture('meadow', 'meadow/06-wolf-by-the-path', 'dusk', 440),
  woods: () => levelPicture('woods', 'woods/06-already-hunting', 'morning', 440),
  lake: () => levelPicture('lake', 'lake/02-two-on-the-ice', 'lake', 440),
  night: () => levelPicture('night', 'night/03-the-ring-that-stays', 'night', 440),
};
/** Plays the tested solution of a level from start to end. */
async function levelPicture(name: string, id: string, palette: PaletteName, width: number): Promise<void> {
  const level = JSON.parse(readFileSync(join(ROOT, `src/levels/${id}.json`), 'utf8')) as LevelData;
  const world = World.create(level);
  const states = [world.clone()];
  const replay = new Replay(level.solution);
  while (world.status === 'playing') { world.advance(replay.commandFor(world)); states.push(world.clone()); }
  for (let i = 0; i < 8; i++) { world.advance(null); states.push(world.clone()); }

  const canvas = createCanvas(width, Math.round(boardHeight(world, width)));
  const ctx = asBrowser(canvas.getContext('2d'));
  const painter = new BoardPainter(world, palette, width);
  const playing = (states.length - 1) * TICK_MS;
  await saveWebp(join(ROOT, `docs/${name}.webp`), canvas, Math.ceil((playing + PAUSE_MS) / FRAME_MS), FRAME_MS, 80, (frame) => {
    const time = Math.min(frame * FRAME_MS, playing - 1);
    painter.paint(ctx, states[Math.floor(time / TICK_MS)]!, (time % TICK_MS) / TICK_MS, (frame * FRAME_MS) / 1000);
  });
}

/** The title picture: the chase through the snow. */
async function banner(): Promise<void> {
  const [width, height] = [900, 378];
  const canvas = createCanvas(width, height);
  const ctx = asBrowser(canvas.getContext('2d'));
  const landscape = new LandscapePainter('dusk', width, height);
  const frames = (LOOP_SECONDS * 1000) / FRAME_MS;
  await saveWebp(join(ROOT, 'docs/banner.webp'), canvas, frames, FRAME_MS, 58, (frame) => {
    const seconds = (frame * FRAME_MS) / 1000;
    landscape.paint(ctx, { travel: frame / frames });
    paintChase(ctx, 'dusk', { width, y: height * 0.87, unit: 1.08, seconds });
    ctx.fillStyle = UI.ink;
    ctx.textAlign = 'center';
    ctx.font = '72px Title';
    ctx.fillText('Loop the Wolf', width * 0.36, 88);
    ctx.font = '22px Body';
    ctx.fillText('Your footprints are the only road.', width * 0.36, 124);
  });
}

function savePng(path: string, canvas: Canvas): void {
  writeFileSync(join(ROOT, path), canvas.toBuffer('image/png'));
  console.log(path);
}

/** The picture that chat apps show when someone shares the link. */
function sharePicture(): void {
  const [width, height] = [1200, 630];
  const canvas = createCanvas(width, height);
  const ctx = asBrowser(canvas.getContext('2d'));
  new LandscapePainter('dusk', width, height).paint(ctx, { travel: 0.12 });
  paintChase(ctx, 'dusk', { width, y: height * 0.86, unit: 1.75, seconds: 2.4 });
  ctx.fillStyle = UI.ink;
  ctx.textAlign = 'center';
  ctx.font = '112px Title';
  ctx.fillText('Loop the Wolf', width * 0.4, 150);
  ctx.font = '34px Body';
  ctx.fillText('Your footprints are the only road.', width * 0.4, 206);
  savePng('public/share.png', canvas);
}

/** The small picture in the browser tab: the face of the wolf at sunset. */
function icon(): void {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = asBrowser(canvas.getContext('2d'));
  const b = new Brush(ctx, PALETTES.dusk);
  const { sky } = PALETTES.dusk;
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, 56);
  ctx.clip();
  ctx.fillStyle = b.linear(0, 0, 0, size, [0, sky[0]], [0.55, sky[1]], [1, sky[2]]);
  ctx.fillRect(0, 0, size, size);
  b.glow(size / 2, size * 0.55, size * 0.6, '255,240,190', 0.9);
  b.at(size / 2, size * 1.31, 0, () => drawWolf(b, { ...RESTING, view: 'front', look: 0, seconds: 0.4 }, false), 3.05);
  savePng('public/icon.png', canvas);
}

/** The yellow button on the README page. */
function playButton(): void {
  const [width, height] = [440, 124];
  const canvas = createCanvas(width, height);
  const ctx = asBrowser(canvas.getContext('2d'));
  const b = new Brush(ctx, PALETTES.dusk);
  const face = (y: number, paint: string | CanvasGradient): void => {
    ctx.beginPath();
    ctx.roundRect(4, y, width - 8, height - 18, 34);
    ctx.fillStyle = paint;
    ctx.fill();
  };
  face(12, '#c46f10');
  face(3, b.linear(0, 0, 0, height, [0, '#ffe069'], [0.5, UI.accent], [1, '#f5a623']));
  b.shape(UI.ink, 'M66 32C66 27 71 25 75 28L112 51C116 54 116 58 112 61L75 84C71 87 66 85 66 80Z');
  ctx.fillStyle = UI.ink;
  ctx.font = '50px Title';
  ctx.fillText('Play now', 146, 74);
  savePng('docs/play-button.png', canvas);
}

const only = process.argv[2];
for (const [name, draw] of Object.entries(PICTURES)) if (!only || only === name) await draw();
