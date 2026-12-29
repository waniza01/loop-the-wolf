import type Phaser from 'phaser';
import type { PaletteName } from '../config/theme';
import type { World } from '../core/world';
import { BoardPainter, boardHeight } from './board-painter';
import { canvasTexture } from './canvas-texture';
import type { Rect } from './ui/rect';

/** Shows a world on the screen, inside a frame with round corners. */
export class BoardView {
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly painter: BoardPainter;

  constructor(scene: Phaser.Scene, area: Rect, world: World, palette: PaletteName, private readonly corner: number) {
    this.texture = canvasTexture(scene, 'board', area.w, area.h);
    this.painter = new BoardPainter(world, palette, this.texture.width);
    scene.add.graphics()
      .fillStyle(0x2a0f33, 0.22).fillRoundedRect(area.x, area.y + corner * 0.75, area.w, area.h, corner)
      .fillStyle(0xffffff, 0.9).fillRoundedRect(area.x - corner * 0.3, area.y - corner * 0.3, area.w + corner * 0.6, area.h + corner * 0.6, corner * 1.3);
    scene.add.image(area.x, area.y, this.texture.key).setOrigin(0);
  }

  static shape(world: World): number { return 1 / boardHeight(world, 1); }

  render(world: World, fraction: number, seconds: number): void {
    const { width, height, context } = this.texture;
    context.save();
    context.clearRect(0, 0, width, height);
    context.beginPath();
    context.roundRect(0, 0, width, height, this.corner);
    context.clip();
    this.painter.paint(context, world, fraction, seconds);
    context.restore();
    this.texture.refresh();
  }
}
