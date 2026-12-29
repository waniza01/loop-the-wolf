import { UI } from '../config/theme';
import { Session } from '../core/session';
import { LEVELS } from '../levels';
import { progress } from '../services/progress';
import { sound } from '../services/sound';
import { BoardView } from '../view/board-view';
import { canvasTexture } from '../view/canvas-texture';
import { paintChase } from '../view/landscape-painter';
import { fitInside } from '../view/ui/rect';
import { Screen } from './screen';

const SHOWN_LEVEL = 'meadow/04-ring-the-wolf';
/** The part of the screen at the bottom where the chase runs past. */
const CHASE = 0.2;
/** Height of the title, words and buttons together, in design pixels. */
const WIDE_COLUMN = 480;
const TALL_COLUMN = 340;
/** Height the example board should get in a tall window, as a part of the width. */
const TALL_BOARD = 0.64;

/** The first screen. A level plays itself, so the idea is clear before the first game. */
export class MenuScene extends Screen {
  private readonly shown = LEVELS.find((level) => level.id === SHOWN_LEVEL) ?? LEVELS[0]!;
  private demo!: Session;
  private board!: BoardView;
  private chase!: Phaser.Textures.CanvasTexture;

  constructor() { super('menu'); }

  protected override begin(): void {
    this.demo = new Session(this.shown.data);
    this.demo.start('watch');
    this.input.keyboard?.once('keydown-ENTER', () => this.play());
  }

  protected build(width: number, fullHeight: number): void {
    const height = fullHeight * (1 - CHASE);
    const wide = width > height * 1.15;
    // Words and buttons shrink in low windows, so the example board and the chase keep their space.
    const fitting = wide ? height / WIDE_COLUMN : (height - width * TALL_BOARD) / TALL_COLUMN;
    this.unit = Math.min(this.unit, Math.max(fitting, this.unit * 0.55));
    const u = this.unit;
    this.chase = canvasTexture(this, 'chase', width, fullHeight * CHASE);
    this.add.image(0, height, this.chase.key).setOrigin(0);
    const edge = 22 * u;
    const column = wide ? Math.min(width * 0.36, 380 * u) : width - edge * 2;
    const shape = BoardView.shape(this.demo.world);
    const boardWidth = Math.min(width - column - edge * 3, (height - edge * 2.6) * shape);
    // In a wide window the words and the board stand together in the middle.
    const left = Math.max(edge, (width - column - edge - boardWidth) / 2);
    const centre = wide ? left + column / 2 : width / 2;
    let y = wide ? height * 0.07 : edge;

    const title = this.text(centre, y, wide ? 'Loop\nthe Wolf' : 'Loop the Wolf', { size: wide ? 58 : 44, title: true, align: 'center', origin: [0.5, 0] });
    y += title.height + 10 * u;
    const line = this.text(centre, y, 'Your footprints are the only road. Lead the lambs home, and trap the wolf in a ring.', { size: 17, width: column, align: 'center', origin: [0.5, 0] });
    y += line.height + 18 * u;

    const buttonsHeight = 190 * u;
    const area = wide
      ? { x: left + column + edge, y: edge, w: boardWidth, h: height - edge * 2.6 }
      : { x: edge, y, w: column, h: height - y - buttonsHeight - edge };
    const place = fitInside(area, shape);
    this.board = new BoardView(this, place, this.demo.world, this.shown.world.palette, 18 * u);

    let row = wide ? y + 34 * u : place.y + place.h + 50 * u;
    const w = Math.min(column, 300 * u);
    this.button(centre, row, w, 58 * u, 'Play', () => this.play(), { size: 24, fill: UI.accent, ink: UI.ink });
    row += 66 * u;
    this.button(centre - w * 0.255, row, w * 0.49, 50 * u, 'Levels', () => this.scene.start('levels'));
    this.button(centre + w * 0.255, row, w * 0.49, 50 * u, `Sound ${sound.on ? 'on' : 'off'}`, () => { sound.toggle(); this.rebuild(); });
    this.label(centre, row + 48 * u, `${LEVELS.length} levels, ${progress.total} of ${LEVELS.length * 3} stars`);
  }

  override update(time: number, delta: number): void {
    this.demo.update(delta, () => null);
    if (this.demo.mode === 'over') this.demo.start('watch');
    this.board.render(this.demo.world, this.demo.fraction, time / 1000);
    const { width, height, context } = this.chase;
    context.clearRect(0, 0, width, height);
    paintChase(context, this.scenery, { width, y: height * 0.8, unit: Math.min(height / 142, width / 560), seconds: time / 1000 });
    this.chase.refresh();
  }

  private play(): void { this.scene.start('play', { level: progress.next }); }
}
