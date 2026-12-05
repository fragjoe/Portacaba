// Portline's towed chassis and trailers: the terminal chassis (yard) and the road skeletal trailer.
// Toy metres, y up, nose toward +x, origin at the deck centre on the ground; the kingpin at +x.
//
//   buildToyTerminalChassis() -> {group, roll, kingpin, deckY, len, boxX}  12.8 m (real), 16.8 m on a legacy-scale page
//   buildToySkeletalTrailer() -> {group, roll, kingpin, deckY, len, boxX}  13.1 m (real), 17.2 m on a legacy-scale page
// Real size shrinks only the horizontal layout (x along the frame by KX, z across it by KZ): deck height, tyres and the
// thickness of the members already are real. A legacy-scale page (core/scale.js) keeps KX = KZ = 1.
import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats, axle, roller} from '../../core/parts.js';
import {BOX} from '../props.js';
import {SCALE} from '../../core/scale.js';

/** horizontal factors: frame length and width to the ISO container's (12.192 / 16, 2.438 / 3.4) */
const factors = () => (SCALE.legacy ? {kx: 1, kz: 1} : {kx: 0.762, kz: 0.717});

const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

/** the terminal chassis: a flat steel frame with 4 corner guides (cones) that seat a 40 ft box, a gooseneck front on
 *  the tractor's fifth wheel, one rear bogie. Origin at the deck centre on the ground; the kingpin at +x. */
export function buildToyTerminalChassis() {
  const M = mats();
  const {kx, kz} = factors();
  const group = new THREE.Group();
  const L = 16.8;
  const deckY = BOX.DECK;
  tpl(`tchassis|${kx}`, (P) => {
    const ext = (mat, x0, x1, y0, y1, z0, z1, r) => P.ext(mat, x0 * kx, x1 * kx, y0, y1, z0 * kz, z1 * kz, r);
    for (const s of [-1, 1]) ext(M.chassis, -L / 2, L / 2 - 2.2, 0.9, 1.3, s * 0.65 - 0.2, s * 0.65 + 0.2, 0.06);
    // the gooseneck up over the fifth wheel
    ext(M.chassis, L / 2 - 2.6, L / 2, 1.3, 1.55, -0.9, 0.9, 0.08);
    for (let k = 0; k < 6; k++) ext(M.chassis, -L / 2 + 0.6 + k * 2.9, -L / 2 + 0.9 + k * 2.9, 1.0, 1.32, -1.65, 1.65, 0.05);
    // side rails and the deck guides
    for (const s of [-1, 1]) ext(paint(TOY.blue, 0.5), -L / 2, L / 2 - 2.5, 1.22, 1.48, s * 1.6 - 0.12, s * 1.6 + 0.12, 0.05);
    for (const xs of [-1, 1]) for (const s of [-1, 1]) {
      const x = xs > 0 ? L / 2 - 2.55 : -L / 2 + 0.25;
      ext(M.yellow, x - 0.25, x + 0.25, 1.3, 2.05, s * 1.7 - 0.12, s * 1.7 + 0.12, 0.05);
    }
    ext(M.ink, -L / 2 - 0.1, -L / 2 + 0.15, 0.6, 1.2, -1.6, 1.6, 0.05);
    for (const s of [-1, 1]) ext(M.tail, -L / 2 - 0.14, -L / 2 - 0.08, 0.8, 1.0, s * 1.3 - 0.15, s * 1.3 + 0.15, 0.03);
  }, group);
  const wheels = [];
  axle(group, wheels, 0.55, 0.5, (-L / 2 + 2.2) * kx, 1.35 * kz);
  axle(group, wheels, 0.55, 0.5, (-L / 2 + 3.5) * kx, 1.35 * kz);
  return {group, roll: roller(wheels), kingpin: (L / 2 - 1.2) * kx, deckY, len: L * kx, boxX: -1.0 * kx};
}

/** the skeletal container trailer: two main beams, cross members, a gooseneck, 8 twistlocks, landing legs, 3 axles */
export function buildToySkeletalTrailer() {
  const M = mats();
  const {kx, kz} = factors();
  const group = new THREE.Group();
  const L = 17.2;
  const deckY = BOX.DECK;
  tpl(`skel|${kx}`, (P) => {
    const ext = (mat, x0, x1, y0, y1, z0, z1, r) => P.ext(mat, x0 * kx, x1 * kx, y0, y1, z0 * kz, z1 * kz, r);
    for (const s of [-1, 1]) ext(M.chassis, -L / 2, L / 2 - 0.2, 1.05, 1.45, s * 0.55 - 0.16, s * 0.55 + 0.16, 0.05);
    ext(M.chassis, L / 2 - 3.2, L / 2, 1.42, 1.7, -0.9, 0.9, 0.08);
    for (const x of [-L / 2 + 0.3, -L / 2 + 6.4, 0.5, L / 2 - 3.2]) ext(paint(TOY.white, 0.5), x - 0.18, x + 0.18, 1.2, 1.5, -1.7, 1.7, 0.05);
    for (const x of [-L / 2 + 0.3, L / 2 - 3.2]) for (const s of [-1, 1]) ext(M.steel, x - 0.14, x + 0.14, 1.5, 1.62, s * 1.55 - 0.14, s * 1.55 + 0.14, 0.03);
    // landing legs
    for (const s of [-1, 1]) {
      ext(M.ink, 3.9, 4.2, 0.2, 1.1, s * 0.85 - 0.12, s * 0.85 + 0.12, 0.04);
      ext(M.ink, 3.7, 4.4, 0.0, 0.18, s * 0.85 - 0.3, s * 0.85 + 0.3, 0.04);
    }
    // rear bumper and lamps
    ext(M.ink, -L / 2 - 0.12, -L / 2 + 0.12, 0.55, 0.85, -1.6, 1.6, 0.05);
    for (const s of [-1, 1]) ext(M.tail, -L / 2 - 0.16, -L / 2 - 0.1, 0.9, 1.1, s * 1.35 - 0.16, s * 1.35 + 0.16, 0.03);
    for (const x of [-L / 2 + 1.6, -L / 2 + 2.9, -L / 2 + 4.2]) for (const s of [-1, 1]) ext(M.ink, x - 0.7, x + 0.7, 1.32, 1.46, s * 1.5 - 0.35, s * 1.5 + 0.35, 0.04);
  }, group);
  const wheels = [];
  for (const x of [-L / 2 + 1.6, -L / 2 + 2.9, -L / 2 + 4.2]) axle(group, wheels, 0.55, 0.55, (x) * kx, 1.42 * kz);
  return {group, roll: roller(wheels), kingpin: (L / 2 - 1.3) * kx, deckY, len: L * kx, boxX: -0.3 * kx};
}
