/** Phones can have 3 or more real pixels for each screen pixel. Above 2 the eye sees no difference, but drawing gets slow. */
const SHARPEST = 2;

export const pixelRatio = (): number => Math.min(SHARPEST, window.devicePixelRatio || 1);
