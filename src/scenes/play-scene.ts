import { pixelRatio } from '../config/display';
import { SHEPHERD } from '../config/rules';
import { UI } from '../config/theme';
import { DOWN, LEFT, RIGHT, UP, type Dir } from '../core/direction';
import { Session } from '../core/session';
import type { LossReason } from '../core/world';
import { Controls } from '../input/controls';
import { levelAfter, type Level } from '../levels';
import { progress } from '../services/progress';
import { sound } from '../services/sound';
import { BoardView } from '../view/board-view';
import { fitInside, type Rect } from '../view/ui/rect';
import { colour, Screen } from './screen';

const LOSS_TEXT: Record<LossReason, string> = {
  shepherd: 'The wolf caught you.',
  lamb: 'The wolf reached a lamb.',
  barn: 'The wolf followed your trail into the barn.',
};
/** Room for words beside a centred board, in design pixels. */
const SIDE_WIDTH = 165;
const PAD: [Dir, string, number, number][] = [[UP, '▲', 0, -1], [LEFT, '◀', -1, 0], [DOWN, '▼', 0, 0], [RIGHT, '▶', 1, 0]];

/** Plays one level. The rules live in core/; this only shows them and passes on the input. */
export class PlayScene extends Screen {
  private level!: Level;
  private session!: Session;
  private controls!: Controls;
  private board!: BoardView;
  private counter!: Phaser.GameObjects.Text;
  private meter!: Phaser.GameObjects.Graphics;
  private meterPlace!: Rect;

  constructor() { super('play'); }

  protected override begin(data: { level: Level }): void {
    this.level = data.level;
    this.scenery = this.level.world.palette;
    this.session = new Session(this.level.data);
    this.controls = new Controls(() => { if (this.session.mode === 'ready' || this.session.mode === 'watch') this.start('play'); });
    this.input.addPointer(2);
    const { keyboard } = this.input;
    if (!keyboard) return;
    this.controls.listen(keyboard);
    keyboard.on('keydown-R', () => this.start('play'));
    keyboard.on('keydown-ESC', () => this.scene.start('levels'));
    keyboard.on('keydown-ENTER', () => { if (this.session.mode === 'over') this.goOn(); });
  }

  protected build(width: number, height: number): void {
    const u = this.unit;
    const edge = 16 * u;
    const touch = window.matchMedia('(pointer: coarse)').matches;
    if (width < height * 1.1) this.buildTall(width, height, edge, touch || width < 620 * pixelRatio());
    else if (touch || width < height * 1.5) this.buildWide(width, height, edge, touch);
    else this.buildCentred(width, height);
    if (this.session.mode === 'over') this.showResult();
  }

  /** Phone held upright: board on top, touch buttons below. */
  private buildTall(width: number, height: number, edge: number, touch: boolean): void {
    const u = this.unit;
    this.showBack(edge);
    this.text(width / 2 + 38 * u, 36 * u, this.level.data.name, { size: 23, title: true, align: 'center', origin: [0.5, 0.5], width: width - 130 * u });
    const inner = width - edge * 2;
    const hint = this.text(edge, 68 * u, this.level.data.hint, { size: 16, width: inner });
    const top = 68 * u + hint.height + 10 * u;
    const padHeight = touch ? 156 * u : 0;
    const spare = height - top - padHeight - 116 * u;
    const place = fitInside({ x: edge, y: top, w: inner, h: spare }, BoardView.shape(this.session.world));
    place.y = top;
    this.showBoard(place);
    const row = place.y + place.h + 46 * u;
    this.showStatus({ x: edge, y: row, w: inner * 0.42, h: 0 });
    this.button(edge + inner * 0.59, row, inner * 0.27, 46 * u, 'Restart', () => this.start('play'), { size: 16 });
    this.button(edge + inner * 0.88, row, inner * 0.25, 46 * u, 'Watch', () => this.start('watch'), { size: 16, fill: UI.paper, ink: UI.ink });
    if (touch) this.showPad({ x: edge, y: Math.min(row + 110 * u, height - padHeight), w: inner, h: padHeight });
  }

  /** Computer screens: the board in the middle, words on its left and buttons on its right. */
  private buildCentred(width: number, height: number): void {
    const shape = BoardView.shape(this.session.world);
    // The board may use the full height. Words shrink a little when that leaves them less room.
    const besideBoard = (width - (height - 40 * this.unit) * shape) / 2;
    this.unit = Math.max(pixelRatio(), Math.min(this.unit, besideBoard / (SIDE_WIDTH + 32)));
    const u = this.unit;
    const edge = 16 * u;
    const reserved = SIDE_WIDTH * u + edge * 2;
    const place = fitInside({ x: reserved, y: edge, w: width - reserved * 2, h: height - edge * 2.4 }, shape);
    this.showBoard(place);
    const side = Math.min(place.x - edge * 2, SIDE_WIDTH * 1.4 * u);
    const [left, right] = [place.x - edge - side, place.x + place.w + edge];
    this.showBack(left);
    this.showWords(left, 74 * u, side, 27);
    this.showActions(right, 30 * u, side);
  }

  /** Squarer windows, and phones on their side: words on the left, board on the right. */
  private buildWide(width: number, height: number, edge: number, touch: boolean): void {
    const u = this.unit;
    const side = Math.min(width * (touch ? 0.22 : 0.28), 300 * u);
    const right = touch ? side * 0.62 : 0;
    const place = fitInside({ x: side + edge * 2, y: edge, w: width - side - right - edge * (touch ? 4 : 3), h: height - edge * 2.4 }, BoardView.shape(this.session.world));
    this.showBoard(place);
    this.showBack(edge);
    const y = this.showWords(edge, 74 * u, side, touch ? 22 : 32, !touch);
    this.showActions(edge, y, side, !touch);
    if (touch) this.showPad({ x: edge, y: height - 150 * u, w: width - edge * 2, h: 140 * u });
  }

  private showBack(x: number): void {
    const u = this.unit;
    this.button(x + 38 * u, 36 * u, 76 * u, 44 * u, 'Back', () => this.scene.start('levels'), { size: 16 });
  }

  /** World, level name and hint. Gives back the place below them. */
  private showWords(x: number, top: number, width: number, titleSize: number, withHint = true): number {
    const u = this.unit;
    let y = top;
    y += this.text(x, y, `${this.level.world.title}, level ${this.level.number}`, { size: 14, width }).height + 4 * u;
    y += this.text(x, y, this.level.data.name, { size: titleSize, title: true, width }).height + 8 * u;
    if (withHint) y += this.text(x, y, this.level.data.hint, { size: 17, width }).height + 22 * u;
    return y;
  }

  /** Lambs, the hop bar, the two buttons and the keys. */
  private showActions(x: number, top: number, width: number, withKeys = true): void {
    const u = this.unit;
    this.showStatus({ x, y: top + 14 * u, w: width, h: 0 });
    const y = top + 76 * u;
    const w = (width - 8 * u) / 2;
    this.button(x + w / 2, y, w, 48 * u, 'Restart', () => this.start('play'), { size: 16 });
    this.button(x + w * 1.5 + 8 * u, y, w, 48 * u, 'Watch', () => this.start('watch'), { size: 16, fill: UI.paper, ink: UI.ink });
    if (withKeys) this.text(x, y + 44 * u, 'Arrows walk\nSpace hops, with no footprint\nR restarts', { size: 16, width });
  }

  private showBoard(place: Rect): void {
    this.board = new BoardView(this, place, this.session.world, this.level.world.palette, 16 * this.unit);
  }

  private showStatus({ x, y, w }: Rect): void {
    const u = this.unit;
    this.counter = this.text(x, y - 12 * u, '', { size: 17, origin: [0, 0.5] });
    this.text(x, y + 13 * u, 'Hop', { size: 15, origin: [0, 0.5] });
    this.meterPlace = { x: x + 36 * u, y: y + 8 * u, w: Math.min(w - 40 * u, 110 * u), h: 11 * u };
    this.meter = this.add.graphics();
  }

  private showPad(area: Rect): void {
    const u = this.unit;
    const key = 58 * u;
    const step = key + 6 * u;
    const [cx, cy] = [area.x + step + key / 2, area.y + step + key / 2];
    for (const [dir, arrow, x, y] of PAD) {
      this.holdButton(cx + x * step, cy + y * step, key, key, arrow, () => this.controls.press(dir), () => this.controls.release(dir), { size: 22 });
    }
    const hop = 118 * u;
    this.holdButton(area.x + area.w - hop / 2, area.y + step, hop, key * 2, 'Hop', () => this.controls.press('hop'), () => this.controls.release('hop'), { size: 24, fill: UI.danger });
  }

  override update(time: number, delta: number): void {
    const { session } = this;
    const before = session.mode;
    session.update(Math.min(delta, 120), this.controls.next);
    this.board.render(session.world, session.fraction, time / 1000);
    this.showNumbers();
    if (before !== 'over' && session.mode === 'over') this.finish();
  }

  private showNumbers(): void {
    const { lambs, hopCooldown } = this.session.world;
    const words = `Lambs ${lambs.filter((lamb) => lamb.home).length} of ${lambs.length}`;
    if (this.counter.text !== words) this.counter.setText(words);
    const { x, y, w, h } = this.meterPlace;
    const ready = 1 - hopCooldown / SHEPHERD.hopCooldown;
    this.meter.clear().fillStyle(colour(UI.paper)).fillRoundedRect(x, y, w, h, h / 2);
    if (ready > 0.12) this.meter.fillStyle(colour(UI.danger)).fillRoundedRect(x, y, w * ready, h, h / 2);
  }

  private start(mode: 'play' | 'watch'): void {
    const cardIsOpen = this.session.mode === 'over';
    this.controls.clear();
    this.session.start(mode);
    this.session.world.onEvent = (event) => sound.play(event);
    // Rebuilding would remove a touch button while a finger is still on it.
    if (cardIsOpen) this.rebuild();
  }

  private finish(): void {
    if (!this.session.watched) progress.record(this.level, this.session.stars);
    this.rebuild();
  }

  private goOn(): void {
    const next = levelAfter(this.level);
    if (this.session.world.status !== 'won' || this.session.watched) this.start('play');
    else if (next) this.scene.start('play', { level: next });
    else this.scene.start('levels');
  }

  private showResult(): void {
    const { session, unit: u } = this;
    const { width, height } = this.scale;
    const won = session.world.status === 'won' && !session.watched;
    const [w, h] = [Math.min(width - 32 * u, 360 * u), (won ? 236 : 186) * u];
    const [x, top] = [width / 2, height / 2 - h / 2];
    this.add.graphics().fillStyle(colour(UI.ink), 0.35).fillRect(0, 0, width, height)
      .fillStyle(colour(UI.ink)).fillRoundedRect(x - w / 2, top, w, h, 20 * u);
    this.add.zone(0, 0, width, height).setOrigin(0).setInteractive();
    const title = session.watched ? 'Your turn' : won ? 'All home!' : 'Try again';
    const words = session.watched ? 'Now play it yourself.'
      : won ? `You used ${session.world.steps} steps.` : LOSS_TEXT[session.world.lossReason ?? 'shepherd'];
    this.text(x, top + 20 * u, title, { size: 34, title: true, colour: UI.white, origin: [0.5, 0] });
    if (won) this.stars(x, top + 92 * u, 19, session.stars, '#6b4a75');
    this.text(x, top + h - 104 * u, words, { size: 17, colour: UI.white, align: 'center', origin: [0.5, 0.5], width: w - 40 * u });
    const half = (w - 50 * u) / 2;
    const row = top + h - 48 * u;
    this.button(x - half / 2 - 5 * u, row, half, 52 * u, won ? (levelAfter(this.level) ? 'Next level' : 'All levels') : 'Play', () => this.goOn(), { fill: UI.accent, ink: UI.ink });
    this.button(x + half / 2 + 5 * u, row, half, 52 * u, won ? 'Play again' : 'Watch', () => this.start(won ? 'play' : 'watch'), { fill: UI.paper, ink: UI.ink });
  }
}
