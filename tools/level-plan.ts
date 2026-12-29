/** What each generated level should contain. The generator finds a map that fits. */
export interface LevelPlan {
  name: string;
  hint: string;
  size?: [number, number];
  /** Lines of trees across the board, each with one gap. */
  walls?: number;
  trees: number;
  lakes?: number;
  lambs: number;
  /** Lambs and wolves that already walk in a ring of old footprints. */
  lambRings?: number;
  wolfRings?: number;
  wolves?: number;
  /** Wolves that already follow a long trail to a lamb. */
  hunts?: number;
  snowfall?: number;
}

/** File number inside the world folder, then the plan. Missing numbers are hand-made levels. */
export const PLANS: Record<string, Record<number, LevelPlan>> = {
  meadow: {
    2: { name: 'The long way round', hint: 'Find a way between the trees and lead the lamb home.', walls: 2, trees: 5, lambs: 1 },
    3: { name: 'Two bells', hint: 'Two lambs are lost. One long trail can bring them both.', walls: 1, trees: 6, lambs: 2 },
    6: { name: 'Wolf by the path', hint: 'Pass the wolf, ring it, and keep the way home clear.', walls: 1, trees: 5, lambs: 1, wolves: 1 },
    5: { name: 'Two lambs, one wolf', hint: 'Deal with the wolf first, or save the lambs before it wakes.', walls: 1, trees: 6, lambs: 2, wolves: 1 },
  },
  woods: {
    1: { name: 'Round and round', hint: 'This lamb is stuck in a ring. Step across the ring to let it out.', trees: 8, lambs: 0, lambRings: 1, wolves: 1 },
    2: { name: 'Two wolves', hint: 'One ring can hold two wolves, if you lead them in together.', walls: 1, trees: 6, lambs: 1, wolves: 2 },
    3: { name: 'Narrow gates', hint: 'The wolves circle close to the gates. Choose your moment.', walls: 2, trees: 4, lambs: 1, wolfRings: 1, wolves: 1 },
    5: { name: 'The long hunt', hint: 'The wolf has found an old trail. Turn it away before it arrives.', trees: 8, lambs: 1, hunts: 1 },
    7: { name: 'Two rings', hint: 'Open the right ring and leave the other one closed.', walls: 1, trees: 5, lambs: 1, lambRings: 1, wolfRings: 1 },
    8: { name: 'The twins', hint: 'Two wolves and two lambs. Plan your road before you walk.', walls: 1, trees: 6, lambs: 2, wolves: 2 },
  },
  lake: {
    1: { name: 'Thin ice', hint: 'Ice holds no footprints. The lamb slides straight on until it touches snow.', trees: 7, lakes: 1, lambs: 1 },
    2: { name: 'Two on the ice', hint: 'Be on the right line before you step onto the ice.', trees: 7, lakes: 1, lambs: 2 },
    3: { name: 'Wolf on the shore', hint: 'A wolf slides too. Use the ice to gain distance.', trees: 6, lakes: 1, lambs: 1, wolves: 1 },
    4: { name: 'Skating ring', hint: 'A ring on the shore is easy to break by mistake.', trees: 6, lakes: 1, lambs: 1, wolfRings: 1, wolves: 1 },
    5: { name: 'Both shores', hint: 'One lamb on each side. Which one first?', walls: 1, trees: 4, lakes: 1, lambs: 2, wolves: 1 },
    6: { name: 'Cold hunt', hint: 'The wolf is already on its way.', trees: 6, lakes: 1, lambs: 1, hunts: 1 },
    7: { name: 'Two lakes', hint: 'Two lakes, two wolves, and very little snow for a ring.', trees: 5, lakes: 2, lambs: 1, wolves: 2 },
    8: { name: 'The big slide', hint: 'Everything you learned, on ice.', size: [12, 9], trees: 6, lakes: 2, lambs: 2, wolves: 2 },
  },
  night: {
    1: { name: 'Snow is falling', hint: 'New snow covers old footprints. Do not run too far ahead.', trees: 8, lambs: 1, snowfall: 60 },
    2: { name: 'Fading tracks', hint: 'If a lamb loses the trail, walk through it again.', walls: 1, trees: 6, lambs: 2, snowfall: 60 },
    3: { name: 'The ring that stays', hint: 'A wolf in a ring keeps the snow down, so the ring never fades.', walls: 1, trees: 5, lambs: 1, wolves: 1, snowfall: 70 },
    4: { name: 'Night hunt', hint: 'Even the wolf’s trail will fade, but not soon enough.', trees: 7, lambs: 1, hunts: 1, snowfall: 110 },
    5: { name: 'Ice in the dark', hint: 'Ice and falling snow together.', trees: 6, lakes: 1, lambs: 1, wolves: 1, snowfall: 70 },
    6: { name: 'Three circles', hint: 'Three rings in the dark. Only one holds a lamb.', size: [12, 9], trees: 6, lambs: 1, lambRings: 1, wolfRings: 2, snowfall: 90 },
    7: { name: 'Before dawn', hint: 'Two lambs, two wolves, and the snow keeps falling.', size: [12, 9], walls: 1, trees: 6, lambs: 2, wolves: 2, snowfall: 80 },
    8: { name: 'The night pack', hint: 'Three wolves hunt tonight. Bring everyone home.', size: [12, 9], walls: 1, trees: 5, lambs: 2, wolves: 3, snowfall: 90 },
  },
};
