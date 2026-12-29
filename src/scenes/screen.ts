import Phaser from 'phaser';
import { pixelRatio } from '../config/display';
import { FONTS, PALETTES, UI, type PaletteName } from '../config/theme';
import { sound } from '../services/sound';
import { canvasTexture } from '../view/canvas-texture';
import { LandscapePainter } from '../view/landscape-painter';

export interface TextStyle { size: number; colour?: string; title?: boolean; width?: number; align?: 'left' | 'center' | 'right'; origin?: [number, number] }
export interface ButtonStyle { size?: number; fill?: string; ink?: string; corner?: number }

export const colour = (hex: string): number => Phaser.Display.Color.HexStringToColor(hex).color;
const clamp = Phaser.Math.Clamp;

/** Base for every screen. It draws the sky, and builds the screen again when the window changes size. */
export abstract class Screen extends Phaser.Scene {
  /** One design pixel in real pixels. Multiply every size by this. */
  protected unit = 1;
  /** The place shown behind the screen. */
  protected scenery: PaletteName = 'dusk';
  protected horizon = 0.82;

  create(data: object): void {
    this.begin(data);
    this.rebuild();
    this.scale.on('resize', this.rebuild, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.rebuild, this));
  }

  /** Runs once when the screen opens. */
  protected begin(_data: object): void { /* optional */ }
  /** Places everything. It can run many times, so keep game state out of it. */
  protected abstract build(width: number, height: number): void;

  protected rebuild(): void {
    const { width, height } = this.scale;
    const dpr = pixelRatio();
    const shortSide = Math.min(width, height) / dpr;
    // Words and buttons grow slowly on phones and small windows, and keep growing on big screens.
    this.unit = dpr * clamp(shortSide / 400, 0.78, Math.max(1.35, shortSide / 590));
    this.children.removeAll(true);
    this.drawBackdrop(width, height);
    this.build(width, height);
  }

  protected text(x: number, y: number, words: string, style: TextStyle): Phaser.GameObjects.Text {
    const { size, colour: ink = PALETTES[this.scenery].night ? UI.white : UI.ink, title = false, width, align = 'left', origin = [0, 0] } = style;
    return this.add.text(x, y, words, {
      fontFamily: `${title ? FONTS.title : FONTS.body}, "Trebuchet MS", sans-serif`,
      fontStyle: '800',
      fontSize: `${Math.round(size * this.unit)}px`,
      color: ink,
      align,
      lineSpacing: size * this.unit * 0.12,
      ...(width && { wordWrap: { width } }),
    }).setOrigin(...origin);
  }

  /** Small words on a light plate, easy to read in front of the scenery. */
  protected label(x: number, y: number, words: string): void {
    const text = this.text(x, y, words, { size: 15, colour: UI.ink, origin: [0.5, 0.5] });
    const [w, h] = [text.width + 24 * this.unit, text.height + 8 * this.unit];
    const plate = this.add.graphics().fillStyle(colour(UI.paper), 0.92).fillRoundedRect(x - w / 2, y - h / 2, w, h, h / 2);
    this.children.moveBelow(plate, text);
  }

  /** x and y are the centre of the button. */
  protected button(x: number, y: number, w: number, h: number, words: string, onPress: () => void, style: ButtonStyle = {}): Phaser.GameObjects.Container {
    const { zone, group } = this.pad(x, y, w, h, words, style);
    zone.on('pointerup', () => { sound.play('tap'); onPress(); });
    return group;
  }

  /** A button that reports press and release, for walking with touch. */
  protected holdButton(x: number, y: number, w: number, h: number, words: string, onDown: () => void, onUp: () => void, style: ButtonStyle = {}): void {
    const { zone } = this.pad(x, y, w, h, words, style);
    zone.on('pointerdown', onDown).on('pointerup', onUp).on('pointerout', onUp);
  }

  private pad(x: number, y: number, w: number, h: number, words: string, style: ButtonStyle): { zone: Phaser.GameObjects.Zone; group: Phaser.GameObjects.Container } {
    const { size = 18, fill = UI.ink, ink = UI.white, corner = 12 } = style;
    const box = this.add.graphics().fillStyle(colour(fill)).fillRoundedRect(-w / 2, -h / 2, w, h, corner * this.unit);
    const label = this.text(0, 0, words, { size, colour: ink, align: 'center', origin: [0.5, 0.5] });
    const zone = this.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true });
    const group = this.add.container(x, y, [box, label, zone]);
    zone.on('pointerover', () => group.setAlpha(0.88)).on('pointerout', () => group.setAlpha(1).setScale(1));
    zone.on('pointerdown', () => group.setScale(0.95)).on('pointerup', () => group.setScale(1));
    return { zone, group };
  }

  /** Draws a row of three stars around a centre point. */
  protected stars(x: number, y: number, size: number, earned: number, empty: string): Phaser.GameObjects.Graphics {
    const shape = this.add.graphics();
    for (let i = 0; i < 3; i++) {
      const [cx, cy, r] = [x + (i - 1) * size * 2.3 * this.unit, y, size * this.unit];
      const points = Array.from({ length: 10 }, (_, k) => {
        const angle = (k * Math.PI) / 5 - Math.PI / 2;
        const reach = k % 2 ? r * 0.46 : r;
        return new Phaser.Math.Vector2(cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach);
      });
      shape.fillStyle(colour(i < earned ? UI.accent : empty)).fillPoints(points, true);
    }
    return shape;
  }

  private drawBackdrop(width: number, height: number): void {
    const backdrop = canvasTexture(this, 'backdrop', width, height);
    new LandscapePainter(this.scenery, width, height).paint(backdrop.context, { horizon: this.horizon, trees: 0.8 });
    backdrop.refresh();
    this.add.image(0, 0, backdrop.key).setOrigin(0);
  }
}
