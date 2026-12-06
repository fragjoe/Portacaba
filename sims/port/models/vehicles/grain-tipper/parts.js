// Static geometry of the grain tipper, one function per tpl (see index.js for the group tree), plus the palette and the spec numbers.
// Bed-local coordinates: origin at the rear hinge (world -3.925, 1.27), +x forward. World coordinates for the chassis (spec 1.3).
import * as THREE from 'three';
import {PORT, toyMat} from '../../../core/style.js';
import {mats, cg, sphere, extrude} from '../../../core/parts.js';

const mt = (c, o = {}) => toyMat(c, {rough: 0.6, ...o});

export const PAL = {
  body: PORT.structure.steel, // structure
  bodyInner: '#4a525c', // structure
  tarp: '#3b4046', // structure
  bow: PORT.structure.wire, // structure
  chassis: PORT.structure.steelDark, // structure
  trim: '#2a2d31', // structure
  cab: '#e9eaec', // livery
  accent: '#2f5d8a', // livery
  tyre: PORT.ground.rubber, // ground
  rim: '#aeb4bd', // structure
  cylBarrel: '#2b2f35', // structure
  cylRod: '#c3c8cf', // structure
  grain: '#c9a96a', // cargo
  tail: PORT.signal.beacon, // signal
  amber: PORT.signal.work, // signal
  chevron: PORT.signal.cope, // signal
};

export const GRAIN_TIPPER_SPEC = {
  axles: {a1: 2.875, a2: 0.885, a3: -1.425, a4: -2.875},
  tyreR: 0.5378,
  tyreW: 0.315,
  trackF: 1.025,
  trackR: 0.915,
  dualHalf: 0.175,
  pivot: {x: -3.925, y: 1.27},
  B: {x: 1.245, y: 1.13},
  T: {x: 5.83, y: 1.45},
  cylClosed: 1.72,
  stageLen: 1.5,
  stageStroke: 1.08,
  tipMax: (49 * Math.PI) / 180,
  steerMax: (32 * Math.PI) / 180,
  aSteer: [5.025, 3.035],
  gate: {x: -0.23, y: 1.81},
  bowY: 1.84,
  bowX0: 5.54,
  bowPitch: 1.124,
  bowPitchOpen: 0.12,
  rollR: 0.04,
  length: 8.64,
  width: 2.55,
  height: 3.51,
  wheelbase: 4.3,
};
const S = GRAIN_TIPPER_SPEC;

const paintM = (c, rough = 0.5) => toyMat(c, {paint: true, rough, clearcoat: 0.1});
const R = S.tyreR;
const A = S.axles;
const PI = Math.PI;
const dbls = new Map();
/** a double-sided opaque material (tarp cloth, open tubes, fender arcs) */
const dbl = (c, {rough = 0.85, metal = 0} = {}) => {
  const k = `${c}|${rough}|${metal}`;
  if (!dbls.has(k)) dbls.set(k, new THREE.MeshStandardMaterial({color: c, roughness: rough, metalness: metal, side: THREE.DoubleSide}));
  return dbls.get(k);
};
/** an open arc around the z axis, radius r, width w, over the top (theta 0 = straight up), half-angle a */
const arcG = (r, w, a) =>
  cg(`gt-arc|${r}|${w}|${a}`, () => {
    const g = new THREE.CylinderGeometry(r, r, w, 22, 1, true, PI - a, 2 * a);
    g.rotateX(PI / 2);
    return g;
  });
const tubeG = (r, h) => cg(`gt-tube|${r}|${h}`, () => new THREE.CylinderGeometry(r, r, h, 24, 1, true));
/** the bow arc: height y(z) over the chord +-1.225 with sagitta s */
const arcY = (s, z, half = 1.225) => {
  const Rr = (half * half + s * s) / (2 * s);
  return Math.sqrt(Math.max(0, Rr * Rr - z * z)) - (Rr - s);
};

// ================================================================ chassis, cab and fixed running gear (world coordinates)
export function chassisParts(P, {drive, cab, accent}) {
  const M = mats();
  const frame = mt(PAL.chassis, {rough: 0.7, metal: 0.25});
  const trim = mt(PAL.trim, {rough: 0.72});
  const alu = mt(PAL.bow, {rough: 0.45, metal: 0.45});
  const cabM = paintM(cab, 0.5);
  const acc = paintM(accent, 0.55);
  const steel = mt(PAL.rim, {rough: 0.45, metal: 0.4});
  const amber = toyMat(PAL.amber, {rough: 0.4, emissive: PAL.amber});
  // frame F958 rails, subframe, cross members
  P.pair(frame, -3.895, 4.2, 0.84, 1.15, 0.34, 0.43, 0);
  P.pair(frame, -3.925, 1.375, 1.15, 1.31, 0.3, 0.47, 0);
  for (const x of [3.95, 3.2, 2.0, 0.6, -0.5, -2.15, -3.1, -3.8]) P.sharp(frame, x - 0.05, x + 0.05, 0.88, 1.1, -0.34, 0.34);
  // cab CP14 (day cab, low roof): shell, visor, front fascia, bumper
  P.ext(cabM, 2.325, 4.175, 1.3, 3.0, -1.15, 1.15, 0.1);
  P.ext(cabM, 4.17, 4.3, 2.85, 2.97, -1.05, 1.05, 0.03);
  P.sharp(trim, 4.1, 4.2, 1.0, 1.35, -1.0, 1.0);
  P.sharp(trim, 4.175, 4.245, 1.35, 1.95, -0.8, 0.8);
  P.ext(trim, 4.2, 4.445, 0.55, 1.0, -1.12, 1.12, 0.05);
  P.pair(frame, 4.0, 4.25, 0.8, 0.98, 0.34, 0.43, 0);
  // glass: windscreen in two panes, door glass both sides
  P.sharp(M.glass, 4.165, 4.195, 2.05, 2.85, -1.0, -0.03);
  P.sharp(M.glass, 4.165, 4.195, 2.05, 2.85, 0.03, 1.0);
  P.pair(M.glass, 3.05, 3.78, 2.0, 2.78, 1.14, 1.168, 0);
  // mudguards over the bogie, fenders over the steered axles, fuel tank right
  const fend = dbl(PAL.trim, {rough: 0.7});
  for (const s of [-1, 1]) {
    for (const x of [A.a1, A.a2]) P.add(fend, arcG(0.66, 0.46, 1.25), x, R, s * S.trackF);
    P.ext(trim, -3.625, -0.675, 1.2, 1.235, s > 0 ? 0.55 : -1.27, s > 0 ? 1.27 : -0.55, 0);
    P.ext(trim, -3.625, -0.675, 0.86, 1.235, s > 0 ? 1.24 : -1.27, s > 0 ? 1.27 : -1.24, 0);
  }
  P.cyl(alu, 0.33, 0.33, 0.9, -0.35, 0.85, 0.8, 'x', 24);
  // axles, springs, differentials, bogie beams
  for (const x of [A.a1, A.a2]) {
    P.cyl(frame, 0.055, 0.055, 1.7, x, R, 0, 'z', 14);
    P.pair(frame, x - 0.55, x + 0.55, 0.76, 0.82, 0.44, 0.56, 0);
  }
  for (const x of [A.a3, A.a4]) {
    P.cyl(frame, 0.075, 0.075, 1.5, x, R, 0, 'z', 14);
    P.add(frame, sphere(0.2), x, R, 0);
  }
  P.pair(frame, -3.0, -1.25, 0.7, 0.78, 0.44, 0.56, 0);
  // rear hinge brackets with the tipper pin, front trunnion bracket for the cylinder
  P.pair(frame, -4.055, -3.795, 1.15, 1.3, 0.455, 0.5, 0);
  P.cyl(steel, 0.035, 0.035, 1.2, S.pivot.x, S.pivot.y, 0, 'z', 12);
  P.sharp(frame, 1.1, 1.4, 0.9, 1.0, -0.34, 0.34);
  P.pair(frame, 1.17, 1.32, 0.95, 1.28, 0.1, 0.14, 0);
  P.cyl(steel, 0.035, 0.035, 0.34, S.B.x, S.B.y, 0, 'z', 12);
  // cab: door seams, handle, accent line, grille slats, headlamps
  P.pair(trim, 2.975, 2.987, 1.36, 2.8, 1.15, 1.162, 0);
  P.pair(trim, 3.85, 3.862, 1.36, 2.8, 1.15, 1.162, 0);
  P.pair(trim, 2.975, 3.862, 2.8, 2.812, 1.15, 1.162, 0);
  P.pair(trim, 2.975, 3.862, 1.36, 1.372, 1.15, 1.162, 0);
  P.pair(trim, 3.15, 3.3, 2.1, 2.14, 1.15, 1.19, 0);
  P.pair(acc, 2.33, 4.17, 1.62, 1.7, 1.14, 1.168, 0);
  for (const y of [1.5, 1.65, 1.8]) P.sharp(alu, 4.245, 4.255, y, y + 0.03, -0.7, 0.7);
  P.pair(M.lamp, 4.175, 4.23, 1.42, 1.62, 0.84, 1.1, 0);
  // boarding: folding step at the bumper end (S1), two cab steps (S2, S3) on a step housing, three-point grab bars
  P.pair(alu, 4.075, 4.275, 0.34, 0.38, 1.0, 1.3, 0);
  P.pair(trim, 4.2, 4.26, 0.38, 0.58, 1.02, 1.06, 0);
  P.pair(trim, 3.6, 3.84, 0.74, 1.3, 1.15, 1.2, 0);
  P.pair(alu, 3.625, 3.825, 0.7, 0.74, 1.05, 1.25, 0);
  P.pair(alu, 3.595, 3.795, 1.06, 1.1, 1.08, 1.25, 0);
  for (const s of [-1, 1]) {
    P.bar(steel, [3.875, 1.1, s * 1.22], [3.875, 2.5, s * 1.22], 0.035, 0);
    P.bar(steel, [2.975, 1.5, s * 1.22], [2.975, 2.4, s * 1.22], 0.035, 0);
    for (const [x, y] of [[3.875, 1.15], [3.875, 2.45], [2.975, 1.55], [2.975, 2.35]]) P.sharp(steel, x - 0.015, x + 0.015, y - 0.015, y + 0.015, s > 0 ? 1.14 : -1.22, s > 0 ? 1.22 : -1.14);
    // wide-angle mirrors: arms, housing, dark mirror glass
    P.bar(trim, [4.0, 2.45, s * 1.15], [4.0, 2.45, s * 1.25], 0.03, 0);
    P.bar(trim, [4.0, 2.7, s * 1.15], [4.0, 2.7, s * 1.25], 0.03, 0);
    P.ext(trim, 3.9, 4.0, 2.3, 2.85, s > 0 ? 1.2 : -1.45, s > 0 ? 1.45 : -1.2, 0.02);
    P.sharp(M.glass, 3.885, 3.91, 2.32, 2.83, s > 0 ? 1.22 : -1.43, s > 0 ? 1.43 : -1.22);
    // air intake (right) and exhaust (left) behind the cab
    P.cyl(s > 0 ? alu : trim, 0.07, 0.07, 1.9, 2.26, 2.35, s * 1.0, 'y', 16);
  }
  P.cyl(alu, 0.1, 0.1, 0.06, 2.26, 3.3, 1.0, 'y', 16);
  for (const z of [-0.4, 0, 0.4]) P.sharp(amber, 4.0, 4.04, 3.0, 3.05, z - 0.05, z + 0.05);
  // dashboard and steering wheel (behind the dark glass)
  P.ext(trim, 3.95, 4.15, 1.8, 2.12, -1.05, 1.05, 0.04);
  P.add(trim, new THREE.TorusGeometry(0.19, 0.018, 8, 20), 3.82, 2.12, drive === 'rhd' ? 0.55 : -0.55, 0, PI / 2, 0);
  // fuel tank straps, battery box and SCR tank on the left
  for (const x of [-0.6, -0.1]) P.cyl(steel, 0.335, 0.335, 0.04, x, 0.85, 0.8, 'x', 24);
  P.sharp(trim, -0.8, -0.3, 0.6, 1.1, -0.9, -0.46);
  P.cyl(alu, 0.2, 0.2, 0.55, -0.05, 0.83, -0.7, 'y', 20);
  // rear: underrun bar with chevrons, mud flaps, tail lamps (everything behind the hinge stays below y 0.95)
  P.sharp(trim, -3.85, -3.75, 0.45, 0.6, -1.15, 1.15);
  P.pair(trim, -3.85, -3.75, 0.6, 0.84, 0.65, 0.7, 0);
  for (let k = 0; k < 6; k += 2) P.sharp(mt(PAL.chevron), -3.865, -3.845, 0.46, 0.59, -1.1 + k * 0.37, -0.92 + k * 0.37);
  P.pair(trim, -3.66, -3.64, 0.3, 0.86, 0.6, 1.2, 0);
  P.pair(M.tail, -3.93, -3.885, 0.75, 0.95, 1.0, 1.15, 0);
}

// ================================================================ wheels (axis z; single = steered axles, dual = twin tyres)
const tyreG = () =>
  cg('gt-tyre', () => {
    const w = S.tyreW / 2;
    const pts = [[0.286, -0.14], [0.34, -w], [0.5, -0.15], [R, -0.1], [R, -0.065], [0.525, -0.055], [R, -0.045], [R, 0.045], [0.525, 0.055], [R, 0.065], [R, 0.1], [0.5, 0.15], [0.34, w], [0.286, 0.14]];
    const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 40);
    g.rotateX(PI / 2);
    return g;
  });
export function wheelParts(P, dual) {
  const tyre = mt(PAL.tyre, {rough: 0.85});
  for (const z of dual ? [-S.dualHalf, S.dualHalf] : [0]) {
    P.add(tyre, tyreG(), 0, 0, z);
      const rim = mt(PAL.rim, {rough: 0.45, metal: 0.4});
    const dark = mt(PAL.trim, {rough: 0.7});
    P.cyl(rim, 0.275, 0.275, 0.2, 0, 0, z, 'z', 28);
    P.cyl(rim, 0.2, 0.2, 0.22, 0, 0, z, 'z', 24);
    P.cyl(dark, 0.07, 0.07, 0.24, 0, 0, z, 'z', 16);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * PI * 2;
      P.cyl(dark, 0.017, 0.017, 0.235, Math.cos(a) * 0.15, Math.sin(a) * 0.15, z, 'z', 8);
    }
  }
}

// ================================================================ body (bed-local)
const grainShape = () => {
  const s = new THREE.Shape();
  s.moveTo(-0.1, 0.18);
  s.lineTo(4.99, 0.18);
  s.lineTo(5.45, 1.5);
  s.lineTo(-0.1, 1.5);
  s.closePath();
  return s;
};
const wallShape = () => {
  const s = new THREE.Shape();
  s.moveTo(-0.18, 0.1);
  s.lineTo(5.019, 0.1);
  s.lineTo(5.63, 1.78);
  s.lineTo(-0.18, 1.78);
  s.closePath();
  return s;
};
const headShape = () => {
  const s = new THREE.Shape();
  s.moveTo(4.932, 0.04);
  s.lineTo(4.997, 0.04);
  s.lineTo(5.63, 1.78);
  s.lineTo(5.565, 1.78);
  s.closePath();
  return s;
};
export function bedParts(P, {body, bowHeight, tarp, cargo}) {
  const steel = mt(body, {rough: 0.62, metal: 0.2});
  const inner = mt(PAL.bodyInner, {rough: 0.7, metal: 0.2});
  const rail = mt(PAL.bow, {rough: 0.4, metal: 0.5});
  const frame = mt(PAL.chassis, {rough: 0.7, metal: 0.25});
  const wall = extrude('gt-wall', wallShape, 0.06, 0);
  for (const s of [-1, 1]) P.add(steel, wall, 0, 0, s * 1.245);
  P.add(steel, extrude('gt-head', headShape, 2.43, 0), 0, 0, 0);
  P.sharp(steel, -0.18, 4.997, 0.1, 0.17, -1.215, 1.215);
  P.sharp(inner, -0.18, 4.99, 0.17, 0.18, -1.215, 1.215);
  P.pair(frame, -0.18, 4.99, 0.04, 0.1, 0.325, 0.445, 0);
  // slideKAP rails on the wall tops and across the front
  P.pair(rail, -0.18, 5.62, 1.78, S.bowY, 1.18, 1.275, 0);
  P.sharp(rail, 5.5, 5.66, 1.78, S.bowY, -1.18, 1.18);
  if (cargo) P.add(mt(PAL.grain, {rough: 0.95}), extrude('gt-grain', grainShape, 2.4, 0), 0, 0, 0);
  // closing cloth in front of bow 0
  P.add(dbl(tarp, {rough: 0.9}), clothArc(bowHeight), S.bowX0, S.bowY, 0, 0, 0, 0, 0.08, 1, 1);
  // external ribs, headboard ribs, cylinder lug and pin
  for (const x of [0.4, 1.3, 2.2, 3.1, 4.0]) P.pair(steel, x - 0.03, x + 0.03, 0.14, 1.74, 1.275, 1.295, 0);
  for (const s of [-1, 1]) P.bar(steel, [5.034, 0.1, s * 0.45], [5.63, 1.74, s * 0.45], 0.05, 0);
  P.pair(steel, 5.52, 5.88, 1.38, 1.52, 0.07, 0.1, 0);
  P.cyl(rail, 0.035, 0.035, 0.26, S.T.x, S.T.y, 0, 'z', 12);
  // hinge ears, gusset, rear cross member, tailgate hinge arms
  P.pair(frame, -0.13, 0.13, -0.13, 0.16, 0.505, 0.55, 0);
  P.pair(frame, -0.13, 0.13, 0.12, 0.16, 0.445, 0.55, 0);
  P.sharp(frame, -0.185, -0.1, 0.04, 0.18, -1.275, 1.275);
  P.pair(rail, -0.265, -0.17, 1.7, 1.86, 1.17, 1.23, 0);
}
export function tailgateParts(P, {body}) {
  P.sharp(mt(body, {rough: 0.62, metal: 0.2}), -0.015, 0.04, -1.72, -0.02, -1.265, 1.265);
  const steel = mt(body, {rough: 0.62, metal: 0.2});
  const rail = mt(PAL.bow, {rough: 0.4, metal: 0.5});
  for (const y of [-0.45, -0.95, -1.45]) P.sharp(steel, -0.04, -0.015, y - 0.04, y + 0.04, -1.2, 1.2);
  for (const z of [-0.8, -0.4, 0, 0.4, 0.8]) P.sharp(steel, -0.04, -0.015, -1.68, -0.06, z - 0.025, z + 0.025);
  for (const z of [-1.1, 1.1]) P.cyl(rail, 0.038, 0.038, 0.3, 0, 0, z, 'z', 14);
  P.cyl(rail, 0.03, 0.03, 2.5, 0, 0, 0, 'z', 10);
  P.pair(mt(PAL.trim), -0.04, 0.06, -1.76, -1.66, 1.2, 1.26, 0);
}

// ================================================================ slideKAP: bows, cloth panels and the roll cover
export function bowParts(P, {bowHeight}) {
  const bar = mt(PAL.bow, {rough: 0.4, metal: 0.5});
  const N = 14;
  for (let j = 0; j < N; j++) {
    const z0 = -1.225 + (2.45 * j) / N;
    const z1 = -1.225 + (2.45 * (j + 1)) / N;
    P.bar(bar, [0, arcY(bowHeight, z0) - 0.032, z0], [0, arcY(bowHeight, z1) - 0.032, z1], 0.05, 0); // corners of the tilted bar stay under the cloth
  }
  for (const s of [-1, 1]) P.sharp(bar, -0.075, 0.075, 0, 0.06, s > 0 ? 1.18 : -1.27, s > 0 ? 1.27 : -1.18);
}
/** a cloth strip from x = 0 to 1 over the arch with side skirts; scaled along x between two bows */
const clothArc = (bowHeight) =>
  cg(`gt-cloth|${bowHeight}`, () => {
    // the edge rides over the slider shoes (top 0.06 over the rail) on a 0.065 shoulder, then drops as a side skirt
    const SH = 0.065;
    const prof = [[-1.29, -0.05], [-1.29, SH]];
    for (let j = 0; j <= 14; j++) {
      const z = -1.225 + (2.45 * j) / 14;
      prof.push([z, Math.max(SH, arcY(bowHeight, z))]);
    }
    prof.push([1.29, SH], [1.29, -0.05]);
    const pos = [];
    const idx = [];
    prof.forEach(([z, y]) => pos.push(0, y, z, 1, y, z));
    for (let j = 0; j < prof.length - 1; j++) {
      const a = j * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
export function panelParts(P, {bowHeight, tarp}) {
  P.add(dbl(tarp, {rough: 0.9}), clothArc(bowHeight));
}
/** half width of the rear roller: where the arch is still 4 mm above the roller top (2 r over the rail), so its ends never
 *  poke out of the tarp outline; 1.06-1.14 m for bows 0.3-0.6 (inside the bow shoes at 1.18) */
export const rollHalf = (bowHeight, half = 1.225) => {
  const Rr = (half * half + bowHeight * bowHeight) / (2 * bowHeight);
  const y = 2 * S.rollR + 0.004 + Rr - bowHeight;
  return Math.min(1.15, Math.sqrt(Rr * Rr - y * y));
};
/** spring roller of the rear cover, axis z, centred on the group origin */
export function rollParts(P, {bowHeight}) {
  const h = rollHalf(bowHeight);
  P.cyl(mt(PAL.bow, {rough: 0.4, metal: 0.5}), S.rollR, S.rollR, 2 * h, 0, 0, 0, 'z', 14);
  P.sharp(mt(PAL.trim, {rough: 0.7}), S.rollR - 0.004, S.rollR + 0.002, -0.006, 0.006, -h, h); // seam strip shows the turn
}
/** rear cover cloth in the plane x = 0, from y = 0 (roller tangent, roller centre height) up to 4 mm under the arch; it is
 *  scaled in y about its foot, so the top never rises above the arch at any roll state */
export function clothParts(P, {bowHeight, tarp}) {
  const g = cg(`gt-flap|${bowHeight}`, () => {
    const pos = [];
    const idx = [];
    const N = 16;
    const h = rollHalf(bowHeight);
    for (let j = 0; j <= N; j++) {
      const z = -h + (2 * h * j) / N;
      const top = Math.max(0, arcY(bowHeight, z) - S.rollR - 0.004);
      pos.push(0, 0, z, 0, top, z);
      if (j < N) idx.push(2 * j, 2 * j + 2, 2 * j + 1, 2 * j + 1, 2 * j + 2, 2 * j + 3);
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    q.setIndex(idx);
    q.computeVertexNormals();
    return q;
  });
  P.add(dbl(tarp, {rough: 0.9}), g);
}

// ================================================================ Hyva FE cylinder stages (local +y, base pin at the origin)
export function cylParts(P, i) {
  const rad = [0.1, 0.0845, 0.0745, 0.0645, 0.0545][i];
  const m = dbl(i ? PAL.cylRod : PAL.cylBarrel, i ? {rough: 0.35, metal: 0.5} : {rough: 0.6, metal: 0.3});
  P.add(m, tubeG(rad, S.stageLen), 0, 0.12 + S.stageLen / 2, 0);
  const dark = mt(PAL.trim, {rough: 0.7});
  if (i === 0) {
    P.cyl(dark, 0.08, 0.08, 0.18, 0, 0, 0, 'z', 16);
    P.sharp(dark, -0.06, 0.06, 0, 0.14, -0.09, 0.09);
    P.cyl(dark, 0.1, 0.1, 0.04, 0, 0.14, 0, 'y', 20);
  }
  if (i < 4) P.cyl(m, rad + 0.012, rad + 0.012, 0.06, 0, 1.59, 0, 'y', 20);
  else {
    P.cyl(dark, 0.05, 0.05, 0.17, 0, 1.635, 0, 'y', 14);
    P.cyl(dark, 0.06, 0.06, 0.13, 0, 1.72, 0, 'z', 16); // eye 0.13 wide fits between the body lugs (inner faces z +-0.07)
  }
}
