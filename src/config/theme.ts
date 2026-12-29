/** Three numbers for red, green and blue, such as "255,214,150". Used for light with soft edges. */
type Rgb = string;

export interface Palette {
  night: boolean;
  /** Snow from far to near. */
  ground: [string, string, string];
  drift: Rgb;
  hollow: Rgb;
  shade: Rgb;
  light: Rgb;
  lane: string;
  edge: string;
  rim: string;
  print: string;
  /** Tree colours and snow colours, from the sunny side to the shadow side. */
  pine: [string, string, string];
  cap: [string, string, string];
  ice: [string, string, string];
  /** Sky from top to horizon. */
  sky: [string, string, string, string];
  hills: [string, string, string];
  cloud: [string, string];
  orb: Rgb;
}

const DAY_ICE: Palette['ice'] = ['#d3f6f4', '#7fcfe0', '#3f97c0'];

export const PALETTES = {
  dusk: {
    night: false,
    ground: ['#ffd3cd', '#ffe9df', '#fff6ec'], drift: '255,252,246', hollow: '232,150,175', shade: '112,44,108', light: '255,214,150',
    lane: '#efb3be', edge: '#c57a9c', rim: '#fffaf4', print: '#8b4576',
    pine: ['#58b592', '#24756c', '#123f4a'], cap: ['#ffffff', '#f3dbe6', '#c9a5cf'], ice: DAY_ICE,
    sky: ['#e8627c', '#ff8f7c', '#ffc48f', '#ffe9bf'], hills: ['#ffd5bd', '#f2a197', '#dd7f92'], cloud: ['#fff3df', '#ffb39a'], orb: '255,236,170',
  },
  morning: {
    night: false,
    ground: ['#fff0cf', '#fbfaf1', '#eff8f4'], drift: '255,255,250', hollow: '142,184,176', shade: '30,74,78', light: '255,226,140',
    lane: '#c2dacf', edge: '#78a697', rim: '#ffffff', print: '#376557',
    pine: ['#7cc070', '#2f7f55', '#15494a'], cap: ['#ffffff', '#f3f4e6', '#b5cfc5'], ice: DAY_ICE,
    sky: ['#6dbbd9', '#a9dadc', '#ffe9b8', '#fff6dc'], hills: ['#d8ead0', '#a9d3b4', '#79b59b'], cloud: ['#ffffff', '#ffe9c8'], orb: '255,246,190',
  },
  lake: {
    night: false,
    ground: ['#cbe8f1', '#e6f6f8', '#f8fefd'], drift: '255,255,255', hollow: '120,180,205', shade: '22,74,112', light: '255,250,225',
    lane: '#b3d8e2', edge: '#5e9ab2', rim: '#ffffff', print: '#28617a',
    pine: ['#58b9a4', '#1f7376', '#0f4252'], cap: ['#ffffff', '#dff0f7', '#a9cfe0'], ice: DAY_ICE,
    sky: ['#58aad9', '#8fcfe7', '#cdeef2', '#f3fcfa'], hills: ['#d3ecf3', '#a9d5e5', '#7fb6d2'], cloud: ['#ffffff', '#d6edf5'], orb: '255,252,225',
  },
  night: {
    night: true,
    ground: ['#5a4b9e', '#7566b3', '#9184cb'], drift: '176,166,232', hollow: '52,38,112', shade: '18,6,54', light: '150,170,255',
    lane: '#54458f', edge: '#33265f', rim: '#a99fe4', print: '#d6cbfa',
    pine: ['#3f8b92', '#1d4d5f', '#0d2536'], cap: ['#dcd4fa', '#a698dc', '#6d5fae'], ice: ['#a9b9f2', '#6479cc', '#37479a'],
    sky: ['#1a1a4a', '#35307c', '#6656ad', '#a08bd0'], hills: ['#8478c4', '#6f61b0', '#4d4290'], cloud: ['#8f83cc', '#4d4494'], orb: '235,238,255',
  },
} satisfies Record<string, Palette>;

export type PaletteName = keyof typeof PALETTES;

/** Colours of a trail that has a wolf trapped in it. */
export const RING_COLOURS = { lane: '#ffcb48', edge: '#d68a1c', rim: '#fff3c2', print: '#94510f' } as const;

export const UI = {
  ink: '#35163d',
  paper: '#fff1ea',
  accent: '#ffc526',
  danger: '#d6322c',
  white: '#ffffff',
} as const;

export const FONTS = { title: 'Grandstander', body: 'Nunito' } as const;
