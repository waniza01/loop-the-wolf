import type { PaletteName } from '../config/theme';

export interface WorldInfo { id: string; title: string; about: string; palette: PaletteName }

/** The order here is the order in the game. Each id is a folder with level files. */
export const WORLDS: readonly WorldInfo[] = [
  { id: 'meadow', title: 'Snowy Meadow', about: 'Learn to lead and to ring', palette: 'dusk' },
  { id: 'woods', title: 'Wolf Woods', about: 'Old trails, rings and hunts', palette: 'morning' },
  { id: 'lake', title: 'Frozen Lake', about: 'Ice holds no footprints', palette: 'lake' },
  { id: 'night', title: 'Night Pack', about: 'Falling snow hides your trail', palette: 'night' },
];
