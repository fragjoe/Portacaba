// Grab Ship Unloader spec: palette (by colour role), GSU_SPEC dimensions/pivots, and the pure geometry helpers
// shared by frame/boom/ropes/index (boom-local -> world point, forestay knee, circle-to-circle tangent).
// @reference Konecranes AGD (Advanced Grab Drive) grab unloader, size class 1 (outreach 30-33 m, rail span
//   11-20 m, backreach 0-20 m) [AGD]; deployed 3/4 posture + catwalk/trolley-rail from a Bristol Port photo
//   (Konecranes case study) [AGD-foto]; front-view portal/boom proportions from TAKRAF GSU (generic class,
//   NOT Konecranes AGD) [GEN]; stowed angle, apex height, reeving layout and lift heights are Tahap-2
//   derivations against the repo's Supramax bulk carrier, [EST] (see .claude/work/grab-ship-unloader/spec.md).
import {PORT} from '../../../core/style.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const PAL = {
  body: '#8e4a3f', // structure: portal, legs, girder, boom, apex [AGD-foto] (desaturated red, S 39% L 40%)
  house: '#c8c6bf', // structure: machinery house & cabin walls
  steel: PORT.structure.steel, // structure: catwalks, stringers, cheek plates, hopper
  dark: PORT.structure.steelDark, // structure: bogies, wheel frames, hopper interior, drums
  wire: PORT.structure.wire, // structure: wire rope
  rubber: PORT.ground.rubber, // structure: bogie buffers
  rail: PORT.signal.work, // signal: handrails & toe-boards (small area)
  cope: PORT.signal.cope, // signal: buffer strip, storm-pin flag
  beacon: PORT.signal.beacon, // signal: aviation lights (apex, boom tip)
  grab: '#d6a22c', // signal: grab (buildClamshellAttachment default)
};

/** GSU_SPEC: the single source of all GSU dimensions/pivots. @scale real (k = 1), see spec.js header. */
export const GSU_SPEC = {
  railSpan: 14.0, // [EST] mid-low of [AGD] 11-20; not an option, see spec.md 1.4
  outreachRange: [30, 33], // [AGD]
  backreachRange: [10, 20], // [EST] (narrowed from [AGD] 0-20 so the machine house fits)
  zWR: -7.0, zLR: 7.0, // [EST] waterside / landside rail
  legBaseX: 7.0, legTopX: 4.2, legHalfT: 0.45, // [EST]+[GEN] A-leg footprint/taper/thickness
  girderBot: 21.6, girderTop: 24.6, girderHalfW: 1.0, girderInnerX: 1.5, girderOuterX: 2.5, // [EST]
  trolleyRailY: 21.8, // [EST]
  hinge: {x: 0, y: 24.8, z: -7.6}, // [EST] boom pin, raised above girderTop (Pilar 4.1 fix)
  boomLen: 36.0, tipSheaveS: 35.0, // [EST] = outreach + 4 / + 3
  boomDepthRoot: 3.0, boomDepthTip: 1.8, boomChordBotO: -3.2, // [EST] chord bottom flat at girderBot level
  boomStowDeg: 85, // [EST] no AGD stowed photo; derived from ship clearance (spec.md 4.1)
  apex: {x: 2.0, y: 36.0, z: -3.0}, lightMastY: 40.0, // [EST]+[AGD-foto] "small apex triangle"
  forestayS: 22.0, forestayX: 2.0, forestayO: -0.99, // [EST] lug on boom top chord, s from pin
  // [EST] 4 identical winches [AGD]. Phase 3.4: the F rope's outbound run (drum -> deflector -> G_u -> tip) runs
  // at |x| = Ffwd and its return run (tip -> T_F -> grab) at |x| = Fret, through a tip sheave centred at F and
  // tilted about the boom axis by tipSkew (fleet 0.2 m). Without it the return diagonal crosses its own
  // outbound run in one plane once the boom passes ~53 deg (found in the 3.4 rope sweep).
  ropeX: {F: 0.4, Ffwd: 0.5, Fret: 0.3, R: 0.85}, boomHoistX: 2.6, tipSkew: Math.asin(0.1 / 0.65),
  sheave: {
    trolley: {r: 0.5, y: 21.2},
    boomTip: {r: 0.65, y: 22.35},
    // Phase 3.4: a rope descending from the drum leaves a deflector at its BOTTOM (the wrap is under the
    // sheave), so the centres sit one radius above the level runs (23.00 for F, 21.70 for R). The 3.3 values
    // (22.35 / 21.2) put the level runs on the deflector tops, which made each rope cross itself.
    deflectorF: {r: 0.65, y: 23.65, z: 8.0},
    deflectorR: {r: 0.5, y: 22.2, z: 8.0},
    guF: {r: 0.5, y: 23.5, z: -8.2, s: 0.6, o: -1.3},
    tipO: -2.45,
    apex: {r: 0.6},
    drum: {r: 0.6, y: 26.4, zF: 13.0, zR: 14.6, zBoom: 7.5},
  }, // [EST]
  zHopper: -3.1, zRaisePark: -5.6, ztMin: -39.0, // [EST]
  zGirderWS: -7.4, hopperZone: [-6.1, -0.1], zOverShip: -12.0, // [EST] girder end, hopper footprint, ship side
  headMax: 19.2, headMin: -9.88, headTravelMin: 18.0, headHopperMin: 17.02, // [EST] lift heights, spec.md 1.6
  headCoaming: 13.4, // [EST] grab may open in the hold only below the coaming-clear head height
  stormPin: {yUp: 0.67, yIn: 0.05, len: 1.3, barrel: 0.9, rod: 0.95, lMin: 0.95}, // [EST] spec.md 4.6 (tip -0.60 when in)
  railClampX: 4.4, // [EST] between the two bogies of a rail (the 3.3 spot x 8.6 was inside the bogie frame)
  grabScale: 1.35, // [EST] see spec.md 4.5
  wheel: {d: 0.63, pitch: 1.2}, // [EST] 4 per bogie corner, 16 total
};

/**
 * World (y, z) of a point at distance s from the boom pin and offset o perpendicular to the boom axis
 * (boom-local x unaffected), for boom-raise angle theta (rad, 0 = working/horizontal). Pure helper reused
 * by ropes/index now and by the kinematics agent's per-frame rope/forestay update later.
 */
export function boomPoint(s, o, theta, hinge = GSU_SPEC.hinge) {
  const sinT = Math.sin(theta), cosT = Math.cos(theta);
  return {
    y: hinge.y + s * sinT + o * cosT,
    z: hinge.z - s * cosT + o * sinT,
  };
}

/**
 * The knee K of a 2-link forestay (A -> K -> B, link lengths l1, l2) in the (z, y) plane: the intersection of
 * circle(A, l1) and circle(B, l2) on the given side (+1 = upper/landside, matching spec.md 4.2).
 */
export function forestayKnee(A, B, l1, l2, side = 1) {
  const dz = B.z - A.z, dy = B.y - A.y;
  const d = Math.hypot(dz, dy) || 1e-6;
  const a = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mz = A.z + (a * dz) / d, my = A.y + (a * dy) / d;
  const rz = (-dy / d) * h, ry = (dz / d) * h;
  return {z: mz + side * rz, y: my + side * ry};
}

/**
 * The external tangent line between circle1(c1, r1) and circle2(c2, r2) in the (z, y) plane, on the given
 * side (+1/-1 picks one of the two external tangents). Both tangent-point radii share direction n, so
 * n . (c2 - c1) = r1 - r2 (Aturan Emas 8: rope continuity through sheave tangent points).
 */
export function circleTangent(c1, r1, c2, r2, side = 1) {
  const dz = c2.z - c1.z, dy = c2.y - c1.y;
  const L = Math.hypot(dz, dy) || 1e-6;
  const phi = Math.atan2(dy, dz);
  const gamma = Math.acos(clamp((r1 - r2) / L, -1, 1));
  const psi = phi + side * gamma;
  const nz = Math.cos(psi), ny = Math.sin(psi);
  const p1 = {z: c1.z + r1 * nz, y: c1.y + r1 * ny};
  const p2 = {z: c2.z + r2 * nz, y: c2.y + r2 * ny};
  return {p1, p2, length: Math.hypot(p2.z - p1.z, p2.y - p1.y)};
}

export {PI, clamp};
