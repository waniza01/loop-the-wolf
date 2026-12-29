import { UI } from '../config/theme';
import { levelsOf, WORLDS, type Level } from '../levels';
import { progress } from '../services/progress';
import type { WorldInfo } from '../levels/worlds';
import { Screen } from './screen';

const PER_ROW = 4;

/** Every level, grouped by world. All are open, so nobody gets stuck. */
export class LevelsScene extends Screen {
  constructor() { super('levels'); }

  protected build(width: number, height: number): void {
    const u = this.unit;
    const edge = 18 * u;
    const top = 74 * u;
    this.button(edge + 44 * u, 38 * u, 88 * u, 46 * u, 'Back', () => this.scene.start('menu'));
    this.text(width / 2, 38 * u, 'Levels', { size: 32, title: true, origin: [0.5, 0.5] });

    const columns = width > height * 1.1 ? 2 : 1;
    const rows = WORLDS.length / columns;
    const total = Math.min(width - edge * 2, columns * 470 * u);
    const cellWidth = (total - edge * (columns - 1)) / columns;
    const cellHeight = Math.min((height - top - edge) / rows, 250 * u);
    WORLDS.forEach((world, i) => {
      const x = (width - total) / 2 + (i % columns) * (cellWidth + edge);
      this.drawWorld(world, x, top + Math.floor(i / columns) * cellHeight, cellWidth, cellHeight);
    });
  }

  private drawWorld(world: WorldInfo, x: number, y: number, width: number, height: number): void {
    const u = this.unit;
    const heading = this.text(x, y, world.title, { size: 21, title: true });
    this.text(x + width, y + heading.height, world.about, { size: 14, origin: [1, 1] });
    const top = y + heading.height + 6 * u;
    const gap = 8 * u;
    const w = (width - gap * (PER_ROW - 1)) / PER_ROW;
    const h = Math.min((y + height - top - 12 * u) / 2 - gap, 82 * u);
    levelsOf(world).forEach((level, i) => {
      this.drawLevel(level, x + (i % PER_ROW) * (w + gap) + w / 2, top + Math.floor(i / PER_ROW) * (h + gap) + h / 2, w, h);
    });
  }

  private drawLevel(level: Level, x: number, y: number, w: number, h: number): void {
    const earned = progress.starsFor(level);
    const button = this.button(x, y, w, h, String(level.number), () => this.scene.start('play', { level }), {
      size: 22, fill: earned ? UI.ink : UI.paper, ink: earned ? UI.white : UI.ink,
    });
    const label = button.getAt<Phaser.GameObjects.Text>(1);
    label.setY(-h * 0.14);
    this.stars(x, y + h * 0.27, 7, earned, earned ? '#6b4a75' : '#f0b3b4');
  }
}
