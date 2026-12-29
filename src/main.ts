import '@fontsource/grandstander/latin-800.css';
import '@fontsource/nunito/latin-800.css';
import Phaser from 'phaser';
import { pixelRatio } from './config/display';
import { FONTS, PALETTES } from './config/theme';
import { LevelsScene } from './scenes/levels-scene';
import { MenuScene } from './scenes/menu-scene';
import { PlayScene } from './scenes/play-scene';

/** Real pixels are used for the canvas, so the picture is sharp on phones. */
const screenSize = (): { width: number; height: number; zoom: number } => {
  const dpr = pixelRatio();
  return { width: Math.round(window.innerWidth * dpr), height: Math.round(window.innerHeight * dpr), zoom: 1 / dpr };
};

/** A hidden page can have no size at all. The game cannot draw then, so it waits. */
const hasSize = (): boolean => window.innerWidth > 0 && window.innerHeight > 0;

const untilVisible = (): Promise<void> => new Promise((resolve) => {
  if (hasSize()) return resolve();
  const check = (): void => {
    if (!hasSize()) return;
    window.removeEventListener('resize', check);
    resolve();
  };
  window.addEventListener('resize', check);
});

async function start(): Promise<void> {
  const fonts = Object.values(FONTS).map((font) => document.fonts.load(`800 20px ${font}`));
  await Promise.allSettled([...fonts, untilVisible()]);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: PALETTES.dusk.sky[1],
    banner: false,
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, ...screenSize() },
    scene: [MenuScene, LevelsScene, PlayScene],
  });
  window.addEventListener('resize', () => {
    if (!hasSize()) return;
    const { width, height, zoom } = screenSize();
    game.scale.setZoom(zoom);
    game.scale.resize(width, height);
  });
}

void start();
