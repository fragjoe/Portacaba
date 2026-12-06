// Pier B's yard and gate layout, shared by its roads (portmap/index.js's road network) and its container yard.
// Six RTG blocks every 34 m (centres x), 5 rows of 40 ft boxes each (offsets from the centre), the RTGs spanning +-12.5
// so the truck lane at +9.35 is 5.1 m wide (the chassis is 3.6), one-way north in blocks 0, 2, 4 and south in 1, 3, 5.
// Three yard sections along the pier between the root aisle (z -45) and the head lane of the apron loop (z -540), with
// 32 m between them (an RTG is 27 m wide over its sills: it can turn in the gap to change blocks) for the two-way cross
// aisles. Sections 0 and 1 take the outside trucks; section 2, by the berths, is the vessel stack: yard tractors only.
// The berths: ships at x -+167 centred z -414 and -150; three cranes over each,
// on hatches (ship-local bay x) clear of the deckhouse.
import {BOX} from '../../models/props.js';
import {buildToyTerminalTractor, buildToyPrimeMover, buildToyTerminalChassis, buildToySkeletalTrailer, straddleHalfWidth} from '../../models/vehicles.js';

// The yard grid follows the container (core/scale.js): a bay is one 40 ft box plus 1 m along z, a row one box width plus 0.3 m
// across x. Six rows fill the RTG span between its legs and the truck lane (the old 1.35x boxes left room for five), so the same
// footprint holds more boxes.
const BAY = BOX.L40 + 1.0;
const ROW_P = BOX.W + 0.3;
const ROWS_N = 6;
const ROW_LAST = 6.7 - BOX.W / 2; // the row beside the truck lane (its edge 0.35 m short of the lane at +7.05)
const ROWS = Array.from({length: ROWS_N}, (_, k) => ROW_LAST - (ROWS_N - 1 - k) * ROW_P);
const GAUGE = 30.48; // STS rail gauge, m
const SC_PITCH = 4.2; // straddle rows: the carrier's legs (+-straddleHalfWidth) clear the neighbouring boxes

export const PB = {
  blocks: [-85, -51, -17, 17, 51, 85],
  bay: BAY,
  rowPitch: ROW_P,
  rows: ROWS,
  rowsCenter: ROWS.reduce((a, b) => a + b, 0) / ROWS_N,
  rowsWidth: ROWS_N * ROW_P,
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
  emptyRows: [-(12.5 + ROW_P), -12.5, 12.5, 12.5 + ROW_P],
  emptyStep: BOX.L20 + 0.6, // 20 ft empties along z
  // the straddle carriers' three blocks: section 2 of blocks 0-2 (the west half by the berth; blocks 3-5 there stay RTG
  // blocks for the tractors). Each: 4 single rows of 40 ft boxes every 6.5 m about the block's centre (the carrier's
  // legs run in the gaps), 2 high (a carrier lifts 1 over 2), worked from both ends: the aisle at z -382 and the apron
  // loop's head lane; 8 m between the blocks. The carriers shuttle between them and the cranes of the north berth
  // (z -414); the south berth keeps the tractors.
  sc: {section: 2, blocks: [0, 1, 2], pitch: SC_PITCH, offsets: [-1.5, -0.5, 0.5, 1.5].map((k) => k * SC_PITCH), legX: straddleHalfWidth(), berth: -414},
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
  // the quay-crane rails (x, mirrored): the waterside rail stays 4 m inside the quay edge, the landside one is one gauge in
  // (real 30.48 m; the old layout had 20 m). The cranes stand midway; their working lane runs 4 m landward of centre and the
  // pass lane 1 m seaward.
  rail: {water: 146, land: 146 - GAUGE},
  gauge: GAUGE,
  qcX: 146 - GAUGE / 2,
  qcLane: 146 - GAUGE / 2 - 4,
  shipX: 167,
  berths: [-414, -150],
  craneBays: [68.5, 32.5, -3.5],
};
PB.isSC = (bi, si) => si === PB.sc.section && PB.sc.blocks.includes(bi);
PB.sc.rows = PB.sc.blocks.flatMap((bi) => PB.sc.offsets.map((u) => PB.blocks[bi] + u));
/** the bay centres (z) of a yard section */
export const pbBays = ([z0, z1]) => {
  const out = [];
  for (let z = z0 - BAY / 2; z - BAY / 2 >= z1; z -= BAY) out.push(z);
  return out;
};

let _off = null;
/** how far the box's centre sits behind the tractor's centre on a coupled truck: 'tractor' (yard tractor + terminal chassis) or
 *  'road' (prime mover + skeletal trailer); from the builders' own coupling data, so it follows the scale */
export function boxOffset(kind) {
  if (!_off) {
    const f = (tt, ch) => -(tt.fifth.x - ch.kingpin + ch.boxX);
    _off = {tractor: f(buildToyTerminalTractor(), buildToyTerminalChassis()), road: f(buildToyPrimeMover({livery: 'kestrel'}), buildToySkeletalTrailer())};
  }
  return _off[kind];
}
