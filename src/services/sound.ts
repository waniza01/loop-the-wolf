import type { GameEvent } from '../core/world';
import { load, save } from './storage';

type SoundName = GameEvent | 'tap';
/** Each sound is a few notes: frequency in hertz, start and length in seconds. */
const SOUNDS: Record<SoundName, { wave: OscillatorType; volume: number; notes: [number, number, number][] }> = {
  step: { wave: 'triangle', volume: 0.05, notes: [[150, 0, 0.05]] },
  hop: { wave: 'sine', volume: 0.14, notes: [[330, 0, 0.08], [520, 0.07, 0.12]] },
  tap: { wave: 'sine', volume: 0.1, notes: [[440, 0, 0.06]] },
  lambHome: { wave: 'triangle', volume: 0.16, notes: [[660, 0, 0.1], [880, 0.1, 0.16]] },
  won: { wave: 'triangle', volume: 0.16, notes: [[523, 0.2, 0.14], [659, 0.34, 0.14], [784, 0.48, 0.14], [1046, 0.62, 0.34]] },
  lost: { wave: 'sawtooth', volume: 0.07, notes: [[260, 0, 0.18], [196, 0.18, 0.2], [131, 0.38, 0.36]] },
};

const KEY = 'loop-the-wolf/sound';

/** Sounds are made by the browser, so there are no files to buy or load. */
class Sound {
  on = load(KEY, true);
  private context: AudioContext | null = null;

  toggle(): void { this.on = !this.on; save(KEY, this.on); }

  play(name: SoundName): void {
    if (!this.on) return;
    try {
      const context = (this.context ??= new AudioContext());
      void context.resume();
      const { wave, volume, notes } = SOUNDS[name];
      for (const [frequency, start, length] of notes) {
        const at = context.currentTime + start;
        const tone = new OscillatorNode(context, { type: wave, frequency });
        const gain = new GainNode(context, { gain: volume });
        gain.gain.setValueAtTime(volume, at);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
        tone.connect(gain).connect(context.destination);
        tone.start(at);
        tone.stop(at + length);
      }
    } catch { this.on = false; }
  }
}

export const sound = new Sound();
