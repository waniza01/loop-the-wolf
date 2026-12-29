import type Phaser from 'phaser';
import type { Command } from '../core/commands';
import { DOWN, LEFT, RIGHT, UP, type Dir } from '../core/direction';
import type { World } from '../core/world';

const KEYS: Record<string, Dir | 'hop'> = {
  ArrowRight: RIGHT, ArrowDown: DOWN, ArrowLeft: LEFT, ArrowUp: UP,
  KeyD: RIGHT, KeyS: DOWN, KeyA: LEFT, KeyW: UP, Space: 'hop',
};
/** A short tap is one step. Holding longer than this keeps walking. */
const HOLD_MS = 190;
const HOP_MEMORY_MS = 400;

/** Turns keys and touch buttons into commands. A new input device only calls press and release. */
export class Controls {
  private held: Dir[] = [];
  private tapped: Dir | 'hop' | null = null;
  private pressedAt = 0;

  constructor(private readonly onFirstPress: () => void) {}

  listen(keyboard: Phaser.Input.Keyboard.KeyboardPlugin): void {
    keyboard.addCapture(['UP', 'DOWN', 'LEFT', 'RIGHT', 'SPACE']);
    keyboard.on('keydown', (event: KeyboardEvent) => {
      const command = KEYS[event.code];
      if (command !== undefined && !event.repeat) this.press(command);
    });
    keyboard.on('keyup', (event: KeyboardEvent) => {
      const command = KEYS[event.code];
      if (command !== undefined) this.release(command);
    });
  }

  press(command: Dir | 'hop'): void {
    this.onFirstPress();
    this.tapped = command;
    this.pressedAt = performance.now();
    if (command !== 'hop' && !this.held.includes(command)) this.held.push(command);
  }

  release(command: Dir | 'hop'): void { this.held = this.held.filter((d) => d !== command); }

  clear(): void { this.held = []; this.tapped = null; }

  next = (world: World): Command | null => {
    if (!world.shepherdIsFree) return null;
    const age = performance.now() - this.pressedAt;
    const command = this.tapped;
    if (command === 'hop' && !world.canHop) {
      if (age > HOP_MEMORY_MS) this.tapped = null;
      return null;
    }
    this.tapped = null;
    return command ?? (age > HOLD_MS ? (this.held.at(-1) ?? null) : null);
  };
}
