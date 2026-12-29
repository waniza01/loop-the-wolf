import type { Canvas } from '@napi-rs/canvas';
import sharp from 'sharp';

/** Draws every frame in order and saves them as one looping picture with full, soft colours. */
export async function saveWebp(path: string, canvas: Canvas, frames: number, delay: number, quality: number, draw: (frame: number) => void): Promise<void> {
  const { width, height } = canvas;
  const film = Buffer.alloc(width * height * 3 * frames);
  let at = 0;
  for (let frame = 0; frame < frames; frame++) {
    draw(frame);
    const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
    for (let i = 0; i < data.length; i += 4) {
      film[at++] = data[i]!;
      film[at++] = data[i + 1]!;
      film[at++] = data[i + 2]!;
    }
  }
  const { size } = await sharp(film, { raw: { width, height: height * frames, channels: 3, pageHeight: height }, limitInputPixels: false })
    .webp({ quality, effort: 4, loop: 0, delay: Array<number>(frames).fill(delay) })
    .toFile(path);
  console.log(`${path}: ${frames} frames, ${Math.round(size / 1024)} KB`);
}
