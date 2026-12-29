import type Phaser from 'phaser';

/** A picture that the painters draw on and Phaser shows. An older one with the same name is replaced. */
export function canvasTexture(scene: Phaser.Scene, key: string, width: number, height: number): Phaser.Textures.CanvasTexture {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  return scene.textures.createCanvas(key, Math.round(width), Math.round(height))!;
}
