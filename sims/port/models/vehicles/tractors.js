// Portline's road and yard tractors: the terminal tractor (yard truck) and the two road prime movers.
// Toy metres, y up, nose toward +x, right side +z, origin on the ground at the vehicle's centre.
//
//   buildToyTerminalTractor({number})    -> {group, roll, setSteer, fifth}  yard truck, 6.4 m
//   buildToyPrimeMover({livery, number}) -> {group, roll, setSteer, fifth}  road tractor, 7.9 m
//   buildToyRedCabTractor({color, number}) -> {group, roll, setSteer, fifth} road tractor, 8.3 m
import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats, axle, roller, steerer, cab, extrude, profile, rb, cylG, LIVERY, rescale} from '../../core/parts.js';
import {SCALE} from '../../core/scale.js';

const PI = Math.PI;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

// ================================================================ terminal tractor (yard truck)
/** the single-seat yard tractor: a short chassis, an offset cab on the left, a lifting fifth wheel, a beacon, an
 *  exhaust stack behind the cab. Fleet blue with a white cab. */
function terminalTractorRaw({number = '07'} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const R = 0.62;
  tpl(`tt|${number}`, (P) => {
    // chassis and front hood
    P.ext(M.chassis, -3.0, 2.6, 0.55, 1.15, -1.0, 1.0, 0.1);
    P.add(paint(TOY.blue, 0.46), extrude('tt-body', () => profile(-0.4, 3.2, 0.6, 1.9, {arches: [[2.1, R, R + 0.14]], rc: [0.1, 0.3, 0.4, 0.1]}, 0.14), 2.8, 0.14));
    // the offset cab on the left (-z side seen from behind? no: the driver's side, -z)
    P.ext(M.white, -0.5, 1.9, 1.85, 4.05, -1.4, 0.2, 0.22);
    P.ext(M.glass, 1.82, 1.95, 2.55, 3.8, -1.25, 0.05, 0.05);
    P.ext(M.glass, -0.42, 1.6, 2.55, 3.8, -1.45, -1.37, 0.04);
    P.ext(M.glass, -0.42, 1.6, 2.55, 3.8, 0.17, 0.25, 0.04);
    P.ext(M.glass, -0.58, -0.48, 2.55, 3.7, -1.2, 0.0, 0.04);
    P.ext(paint(TOY.blue, 0.46), -0.55, 1.95, 4.0, 4.2, -1.45, 0.25, 0.08);
    P.beacon(0.7, 4.2, -0.6, 0.15);
    // exhaust stack, grab handles
    P.cyl(M.ink, 0.12, 0.12, 2.4, -0.7, 3.0, 0.75, 'y', 12);
    P.cyl(M.steel, 0.14, 0.14, 0.3, -0.7, 4.25, 0.75, 'y', 12);
    // the fifth wheel deck and its plate
    P.ext(M.ink, -3.0, -0.6, 1.1, 1.3, -1.2, 1.2, 0.06);
    P.add(M.steel, cylG(0.95, 0.95, 0.16, 28), -1.6, 1.4, 0);
    P.ext(M.ink, -2.5, -1.6, 1.43, 1.5, -0.12, 0.12, 0.02);
    // lamps, bumper, number
    for (const s of [-1, 1]) P.ext(M.lamp, 3.15, 3.24, 1.15, 1.4, s * 0.95 - 0.2, s * 0.95 + 0.2, 0.04);
    P.ext(M.rubber, 3.1, 3.45, 0.55, 0.95, -1.35, 1.35, 0.14);
    for (const s of [-1, 1]) P.ext(M.tail, -3.06, -2.98, 0.8, 1.0, s * 0.85 - 0.15, s * 0.85 + 0.15, 0.03);
    P.text(`TT-${number}`, {fg: TOY.blue, px: 110}, 0.42, 0.7, 3.25, -1.43, PI);
    P.text(`TT-${number}`, {fg: TOY.blue, px: 110}, 0.36, 2.2, 1.45, 1.42);
  }, group);
  const wheels = [];
  const steer = [];
  axle(group, wheels, R, 0.5, 2.1, 1.2, steer);
  axle(group, wheels, R, 0.6, -1.6, 1.15);
  return {group, roll: roller(wheels), setSteer: steerer(steer), fifth: V3(-1.6, 1.5, 0), length: 6.4};
}

// ================================================================ road truck: prime mover
/** a cab-over road tractor in the box truck's cab, a long chassis with a fifth wheel, 3 axles (6x4) */
function primeMoverRaw({livery = 'kestrel', number = '8812'} = {}) {
  const L = LIVERY[livery] ?? LIVERY.kestrel;
  const M = mats();
  const group = new THREE.Group();
  const R = 0.75;
  tpl(`pm|${livery}|${number}`, (P) => {
    cab(P, {x0: 1.0, x1: 3.95, top: 4.2, W: 3.5, color: L.cab, wheelX: 2.3, wheelR: R, stripe: L.stripe, seam: L.cab === TOY.white ? TOY.shade : TOY.blueDeep});
    P.ext(M.chassis, -3.8, 1.5, 0.95, 1.55, -1.05, 1.05, 0.08);
    // fuel tank, air tanks, the fifth wheel, mudguards
    for (const s of [-1, 1]) P.ext(M.steel, -0.3, 0.9, 0.7, 1.45, s * 1.35 - 0.3, s * 1.35 + 0.3, 0.25);
    P.add(M.ink, cylG(1.0, 1.0, 0.18, 28), -2.3, 1.62, 0);
    P.ext(M.ink, -3.0, -2.3, 1.65, 1.72, -0.14, 0.14, 0.02);
    for (const x of [-1.6, -3.0]) for (const s of [-1, 1]) P.ext(M.ink, x - 0.85, x + 0.85, 1.6, 1.72, s * 1.55 - 0.3, s * 1.55 + 0.3, 0.05);
    // exhaust behind the cab
    P.cyl(M.steel, 0.13, 0.13, 3.0, 0.75, 3.0, 1.35, 'y', 12);
    P.text(number, {fg: L.accent, px: 110}, 0.42, 2.4, 2.1, 1.77);
    P.text(number, {fg: L.accent, px: 110}, 0.42, 2.4, 2.1, -1.77, PI);
  }, group);
  const wheels = [];
  const steer = [];
  axle(group, wheels, R, 0.64, 2.3, 1.4, steer);
  axle(group, wheels, R, 0.64, -1.6, 1.5);
  axle(group, wheels, R, 0.64, -3.0, 1.5);
  return {group, roll: roller(wheels), setSteer: steerer(steer), fifth: V3(-2.3, 1.7, 0), length: 7.9};
}

/** a tall red cab-over road tractor: a high cab with a roof air deflector, a lighter sun visor over a big dark
 *  windshield, a chrome grille with horizontal slats, a grey lower body with the front wheel arch, a deep grey bumper
 *  with square lamps, a grey chassis with a side tank, 3 axles (6x4). Same fifth wheel as buildToyPrimeMover, so it
 *  drops onto the skeletal trailer unchanged. */
function redCabRaw({color = '#d8392f', number = '8812'} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const R = 0.8;
  const red = paint(color, 0.45);
  const redDeep = paint(new THREE.Color(color).multiplyScalar(0.72).getStyle(), 0.5);
  const visor = paint(new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.22).getStyle(), 0.45);
  const grey = paint('#9da1ab', 0.5);
  const greyDeep = paint('#80848f', 0.55);
  const chrome = toyMat('#d9dde6', {rough: 0.25, metal: 0.55});
  const fx = 4.25; // the front face
  const hw = 1.78; // half the cab width
  tpl(`redcab|${color}|${number}`, (P) => {
    // the grey lower body round the front wheel, and the step box behind it
    P.add(grey, extrude('rc-lower', () => profile(0.85, fx + 0.05, 0.62, 2.05, {arches: [[2.7, R, R + 0.18]], rc: [0.12, 0.22, 0.1, 0.1]}, 0.14), 2 * hw + 0.06, 0.14));
    // the red cab: tall, front corners well rounded
    P.add(red, extrude('rc-cab', () => profile(0.9, fx, 1.95, 4.75, {rc: [0.08, 0.1, 0.55, 0.3]}, 0.2), 2 * hw, 0.2));
    // the roof air deflector: a hump rising toward the rear of the roof
    P.add(red, extrude('rc-deflector', () => profile(0.95, 3.1, 4.6, 5.75, {rc: [0.05, 0.05, 1.05, 0.25]}, 0.18), 2 * hw - 0.3, 0.18));
    // the darker band where the cab meets the lower body, the door seam and handle
    P.ext(redDeep, 0.9, fx - 0.05, 1.95, 2.12, -hw - 0.01, hw + 0.01, 0.04);
    for (const s of [-1, 1]) {
      const z0 = s > 0 ? hw - 0.02 : -hw - 0.015;
      const z1 = s > 0 ? hw + 0.015 : -hw + 0.02;
      P.ext(redDeep, 1.55, 1.6, 2.2, 4.45, z0, z1, 0.008);
      P.ext(M.ink, 2.05, 2.4, 2.75, 2.85, s > 0 ? hw - 0.02 : -hw - 0.05, s > 0 ? hw + 0.05 : -hw + 0.02, 0.02);
      // the side window and a small vent below it
      P.ext(M.glass, 2.75, 3.85, 3.2, 4.3, s > 0 ? hw - 0.04 : -hw - 0.03, s > 0 ? hw + 0.03 : -hw + 0.04, 0.08);
      P.ext(M.ink, 3.2, 3.42, 2.45, 2.7, s > 0 ? hw - 0.02 : -hw - 0.03, s > 0 ? hw + 0.03 : -hw + 0.02, 0.02);
      // the big mirror on its arm ahead of the door
      P.bar(M.ink, [fx - 0.35, 4.0, s * (hw - 0.1)], [fx - 0.2, 4.0, s * (hw + 0.42)], 0.08);
      P.ext(M.ink, fx - 0.32, fx - 0.08, 2.9, 4.15, s * (hw + 0.42) - 0.12, s * (hw + 0.42) + 0.12, 0.06);
      P.ext(M.glass, fx - 0.07, fx - 0.04, 3.0, 4.05, s * (hw + 0.42) - 0.09, s * (hw + 0.42) + 0.09, 0.02);
      // the fuel tank and the steps behind the front wheel
      P.cyl(chrome, 0.42, 0.42, 1.5, 0.25, 1.1, s * 1.55, 'x', 20);
      P.ext(greyDeep, 1.05, 1.75, 0.75, 0.86, s > 0 ? hw - 0.3 : -hw - 0.05, s > 0 ? hw + 0.05 : -hw + 0.3, 0.03);
    }
    // the windshield, slightly inset, and the sun visor over it
    P.ext(M.glass, fx - 0.08, fx + 0.035, 3.12, 4.32, -hw + 0.16, hw - 0.16, 0.1);
    P.add(visor, rb(0.95, 0.24, 2 * hw + 0.08, 0.1), fx + 0.12, 4.5, 0, 0, 0, -0.12);
    // the chrome grille: a frame wider at the top, dark inside, 6 horizontal slats
    P.ext(chrome, fx - 0.04, fx + 0.07, 1.65, 3.02, -1.02, 1.02, 0.12);
    P.ext(chrome, fx - 0.04, fx + 0.07, 2.62, 3.02, -1.12, 1.12, 0.12);
    P.ext(M.ink, fx + 0.03, fx + 0.09, 1.78, 2.9, -0.86, 0.86, 0.04);
    for (let k = 0; k < 6; k++) {
      const y = 1.86 + k * 0.18;
      P.ext(chrome, fx + 0.06, fx + 0.12, y, y + 0.08, -0.82, 0.82, 0.03);
    }
    // the deep grey bumper with square lamps at the corners, a lower air dam
    P.ext(grey, fx - 0.35, fx + 0.32, 0.6, 1.62, -hw - 0.08, hw + 0.08, 0.26);
    P.ext(greyDeep, fx + 0.2, fx + 0.34, 0.6, 0.78, -hw + 0.3, hw - 0.3, 0.06);
    for (const s of [-1, 1]) P.ext(toyMat('#f4f1e6', {rough: 0.3, emissive: '#fff4d0'}), fx + 0.28, fx + 0.36, 1.05, 1.38, s > 0 ? hw - 0.75 : -hw + 0.12, s > 0 ? hw - 0.12 : -hw + 0.75, 0.06);
    // the grey chassis behind the cab, the fifth wheel, mudguards over the tandem
    P.ext(greyDeep, -3.8, 1.0, 0.95, 1.5, -1.05, 1.05, 0.08);
    P.add(M.ink, cylG(1.0, 1.0, 0.18, 28), -2.3, 1.62, 0);
    P.ext(M.ink, -3.0, -2.3, 1.65, 1.72, -0.14, 0.14, 0.02);
    for (const x of [-1.6, -3.0]) for (const s of [-1, 1]) P.ext(grey, x - 0.85, x + 0.85, 1.55, 1.72, s * 1.55 - 0.32, s * 1.55 + 0.32, 0.06);
    // the exhaust stack behind the cab, the fleet number under the side window
    P.cyl(chrome, 0.13, 0.13, 3.6, 0.7, 3.4, 1.4, 'y', 12);
    P.text(number, {fg: '#ffffff', px: 110}, 0.38, 3.3, 2.45, hw + 0.03);
    P.text(number, {fg: '#ffffff', px: 110}, 0.38, 3.3, 2.45, -hw - 0.03, PI);
  }, group);
  const wheels = [];
  const steer = [];
  axle(group, wheels, R, 0.66, 2.7, 1.45, steer);
  axle(group, wheels, R, 0.66, -1.6, 1.5);
  axle(group, wheels, R, 0.66, -3.0, 1.5);
  return {group, roll: roller(wheels), setSteer: steerer(steer), fifth: V3(-2.3, 1.7, 0), length: 8.3};
}

/** buildToyTerminalTractor at the page's scale: real size shrinks the 1.35x-built model by 0.78 (see core/parts/rescale.js) */
export function buildToyTerminalTractor(o = {}) {
  const r = terminalTractorRaw(o);
  return SCALE.legacy ? r : rescale(r, 0.78, {vecs: ['fifth']});
}

/** buildToyPrimeMover at the page's scale: real size shrinks the 1.35x-built model by 0.78 (see core/parts/rescale.js) */
export function buildToyPrimeMover(o = {}) {
  const r = primeMoverRaw(o);
  return SCALE.legacy ? r : rescale(r, 0.78, {vecs: ['fifth']});
}

/** buildToyRedCabTractor at the page's scale: real size shrinks the 1.35x-built model by 0.72 (see core/parts/rescale.js) */
export function buildToyRedCabTractor(o = {}) {
  const r = redCabRaw(o);
  return SCALE.legacy ? r : rescale(r, 0.72, {vecs: ['fifth']});
}
