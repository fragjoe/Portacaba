// Pier B's yard and gate layout, shared by its roads (portmap/index.js's road network) and its container yard.
// Six RTG blocks every 34 m (centres x), 5 rows of 40 ft boxes each (offsets from the centre), the RTGs spanning +-12.5
// so the truck lane at +9.35 is 5.1 m wide (the chassis is 3.6), one-way north in blocks 0, 2, 4 and south in 1, 3, 5.
// Three yard sections along the pier between the root aisle (z -45) and the head lane of the apron loop (z -540), with
// 32 m between them (an RTG is 27 m wide over its sills: it can turn in the gap to change blocks) for the two-way cross
// aisles. Sections 0 and 1 take the outside trucks; section 2, by the berths, is the vessel stack: yard tractors only.
// The berths: ships at x -+167 centred z -414 and -150; three cranes over each,
// on hatches (ship-local bay x) clear of the deckhouse.
import {ROW_PITCH} from '../../models/props.js';

export const PB = {
  blocks: [-85, -51, -17, 17, 51, 85],
  rows: [-2.5, -1.5, -0.5, 0.5, 1.5].map((k) => k * ROW_PITCH), // five rows of boxes, one box width apart
  rtgSpan: 12.5,
  lane: 9.35,
  laneW: 4.6,
  north: (bi) => bi % 2 === 0,
  sections: [[-62, -181], [-213, -366], [-398, -517]],
  outside: [0, 1], // the sections the outside trucks may use
  reefer: (bi, si) => si === 0 && (bi === 2 || bi === 3),
  empty: (bi, si) => si === 0 && bi === 5,
  root: -45,
  aisles: [-197, -382],
  // the empty depot (block 5's place in section 0): two pairs of rows of 20 ft empties either side of a 21.6 m working
  // aisle centred on x 84, the outside trucks' lane down its middle
  emptyX: 84,
  emptyRows: [-15.9, -12.5, 12.5, 15.9],
  // the straddle carriers' three blocks: section 2 of blocks 0-2 (the west half by the berth; blocks 3-5 there stay RTG
  // blocks for the tractors). Each: 4 single rows of 40 ft boxes every 6.5 m about the block's centre (the carrier's
  // legs run in the gaps), 2 high (a carrier lifts 1 over 2), worked from both ends: the aisle at z -382 and the apron
  // loop's head lane; 8 m between the blocks. The carriers shuttle between them and the cranes of the north berth
  // (z -414); the south berth keeps the tractors.
  sc: {section: 2, blocks: [0, 1, 2], offsets: [-9.75, -3.25, 3.25, 9.75], berth: -414},
  // gate B's forecourt, between the ring's north side and the pier, all inside the fence. Gate B is two gates facing
  // east on a lane at z 132 alongside the ring: in at x -100 (2 lanes, the queue ±180 m back to where it leaves the ring
  // at x -330, room for ±14 trucks), out at x 110 (±3 trucks of queue before it, then onto the ring at x 210). Behind the
  // in gate the in road turns north at x -30 and runs straight to pier B's root aisle; the out road comes back south at
  // x 30 and turns east to the out gate. A one-way turn-back at z 10 links them just short of the pier. The truck buffer
  // lot is paved against the in road's west side (in at z 102, out at z 34), the CFS yard against the out road's east
  // side (in at z 42, out at z 72), so a truck turning in or out has the whole width to swing through.
  laneZ: 136, // (the gate lanes run flush against the ring's north side: 129..143)
  gateIn: -100,
  gateOut: 110,
  inX: -30,
  outX: 30,
  backZ: 10,
  lot: {x0: -165, x1: -37, z0: 25, z1: 110},
  cfsYard: {x0: 37, x1: 258, z0: 30, z1: 120},
  head: -540,
  apronX: 112,
  qcX: 136,
  qcLane: 132,
  shipX: 167,
  berths: [-414, -150],
  craneBays: [68.5, 32.5, -3.5],
};
PB.isSC = (bi, si) => si === PB.sc.section && PB.sc.blocks.includes(bi);
PB.sc.rows = PB.sc.blocks.flatMap((bi) => PB.sc.offsets.map((u) => PB.blocks[bi] + u));
/** the bay centres (z) of a yard section */
export const pbBays = ([z0, z1]) => {
  const out = [];
  for (let z = z0 - 8.5; z - 8.5 >= z1; z -= 17) out.push(z);
  return out;
};
