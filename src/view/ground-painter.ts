import type { Board } from '../core/level';
import { Brush, makeLayer, scatter } from './brush';

/** Turns squares of the board into places on the picture. */
export interface Grid { size: number; width: number; height: number; x(column: number): number; y(row: number): number }

/** Snow with soft hills, light from the top left, and the frozen lakes. It does not change during a level. */
export function paintGround(b: Brush, board: Board, grid: Grid, detail: number): void {
  const { palette, ctx } = b;
  const { width, height, size } = grid;
  ctx.fillStyle = b.linear(0, 0, width * 0.25, height, [0, palette.ground[0]], [0.5, palette.ground[1]], [1, palette.ground[2]]);
  ctx.fillRect(0, 0, width, height);
  for (let k = 0; k < 16; k++) {
    const [x, y, radius] = [scatter(k) * width, scatter(k + 40) * height, size * (1.1 + scatter(k + 80) * 1.5)];
    b.glow(x + radius * 0.14, y + radius * 0.16, radius * 1.08, palette.hollow, 0.3, 0.3);
    b.glow(x, y, radius, palette.drift, 0.95, 0.26);
  }
  paintIce(b, board, grid, detail);
  b.glow(0, 0, width * 0.8, palette.light, palette.night ? 0.3 : 0.45);
  b.glow(width, height, width * 0.55, palette.shade, 0.16);
}

function paintIce(b: Brush, board: Board, grid: Grid, detail: number): void {
  const cells = board.tiles.flatMap((tile, cell) => (tile === 'ice' ? [{ x: grid.x(board.column(cell)), y: grid.y(board.row(cell)) }] : []));
  if (cells.length === 0) return;
  const { size, width, height } = grid;
  const { ice, shade } = b.palette;
  /** Places where four squares of ice meet. Round shapes alone would leave a hole there. */
  const joints = cells.filter(({ x, y }) => [[1, 0], [0, 1], [1, 1]].every(([dx, dy]) =>
    cells.some((other) => Math.abs(other.x - x - dx! * size) < 1 && Math.abs(other.y - y - dy! * size) < 1)));
  const blob = (brush: Brush, colour: string, grow: number, down = 0): void => {
    for (const { x, y } of cells) brush.oval(colour, x, y + down * size, size * (grow + 0.14), size * grow);
    for (const { x, y } of joints) brush.oval(colour, x + size / 2, y + size / 2, size * 0.3);
  };
  blob(b, `rgba(${shade},.08)`, 0.6, 0.08);
  blob(b, b.palette.rim, 0.62, 0.03);
  blob(b, ice[2], 0.53, -0.02);

  // The colours are painted on a separate layer, so they stay inside the edge of the lake.
  const water = makeLayer(width * detail, height * detail, (ctx) => {
    ctx.scale(detail, detail);
    const brush = new Brush(ctx, b.palette);
    blob(brush, ice[1], 0.5, 0.02);
    ctx.globalCompositeOperation = 'source-atop';
    const [top, bottom] = [Math.min(...cells.map((c) => c.y)) - size, Math.max(...cells.map((c) => c.y)) + size];
    ctx.fillStyle = brush.linear(0, top, width * 0.2, bottom, [0, ice[0]], [0.5, ice[1]], [1, ice[2]]);
    ctx.fillRect(0, 0, width, height);
    cells.forEach(({ x, y }, i) => {
      if (i % 3 === 0) brush.glow(x, y - size * 0.1, size * 0.9, '255,255,255', 0.42, 0.45);
      if (i % 4 === 1) brush.line('rgba(255,255,255,.7)', size * 0.05, new Path2D(`M${x - size * 0.34} ${y + size * 0.16}L${x + size * 0.3} ${y - size * 0.24}M${x - size * 0.1} ${y + size * 0.24}L${x + size * 0.24} ${y + size * 0.03}`));
    });
  });
  b.ctx.drawImage(water, 0, 0, width, height);
}
