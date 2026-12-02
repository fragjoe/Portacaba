// Portline's quay wall: the wall face, cope line, bollards, fender panels, crane rails and lane markings over the
// water (infra/water.js). World frame: x along the quay, quay edge at z = QUAY_Z, quay top y = 0.
//
//   buildToyQuay({x0, x1}) -> {group, tick(t)} quay wall, cope line, fenders, bollards, the crane rails, water;
//                             tick(t) moves the ripples (a pure function of t)
import * as THREE from 'three';
import {TOY, toyMat} from '../../airport-shared/style.js';
import {tpl, mats, sphere} from '../../airport-shared/gse.js';
import {QUAY_Z, WATER, PORT_COLORS, buildToyWater} from './water.js';

const PC = PORT_COLORS;

export function buildToyQuay({x0 = -170, x1 = 170, railZ = [-36, -16]} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const L = x1 - x0;
  const cx = (x0 + x1) / 2;
  const water = buildToyWater();
  group.add(water.group);
  const tick = water.tick;
  tpl(`quay|${x0}|${x1}`, (P) => {
    const conc = toyMat(PC.concrete, {rough: 0.92});
    // the wall face down into the water, the cope beam, the yellow edge line
    P.ext(conc, x0, x1, WATER - 4, 0.02, QUAY_Z - 0.8, QUAY_Z + 0.6, 0.1);
    P.ext(toyMat(PC.cope, {rough: 0.78}), x0, x1, 0.02, 0.07, QUAY_Z + 0.7, QUAY_Z + 1.1, 0.02);
    // bollards every 12 m and the fender panels on the face between them
    for (let x = x0 + 6; x < x1; x += 12) {
      P.cyl(toyMat('#282b30', {rough: 0.65}), 0.32, 0.38, 0.75, x, 0.38, QUAY_Z + 0.25, 'y', 16);
      P.add(toyMat('#282b30', {rough: 0.65}), sphere(0.42), x, 0.78, QUAY_Z + 0.25, 0, 0, 0, 1, 0.45, 1);
      P.ext(toyMat(PC.rubber, {rough: 0.88}), x + 4.2, x + 7.8, WATER - 0.4, -0.5, QUAY_Z - 1.4, QUAY_Z - 0.7, 0.25);
      P.ext(toyMat('#a63c37', {rough: 0.65}), x + 4.4, x + 7.6, -0.62, -0.5, QUAY_Z - 1.42, QUAY_Z - 0.9, 0.04);
    }
    // the crane rails: a concrete beam, a dark rail on it, clamps
    for (const z of railZ) {
      P.ext(toyMat('#96948e', {rough: 0.92}), x0, x1, 0.01, 0.05, z - 0.9, z + 0.9, 0.02);
      P.ext(toyMat(PC.rail, {rough: 0.38, metal: 0.4}), x0, x1, 0.05, 0.2, z - 0.14, z + 0.14, 0.03);
      for (let x = x0 + 2; x < x1; x += 4) P.ext(toyMat(PC.rail, {rough: 0.5}), x - 0.2, x + 0.2, 0.05, 0.14, z - 0.4, z + 0.4, 0.02);
    }
    // the lane markings under the cranes and the hatch-cover strip markings
    for (const z of [-30, -26, -22]) for (let x = x0; x < x1; x += 9) P.ext(toyMat(TOY.lane, {rough: 0.9}), x, x + 4, 0.02, 0.05, z + 1.95, z + 2.15, 0.01);
    P.ext(toyMat(PC.cope, {rough: 0.7}), x0, x1, 0.02, 0.06, railZ[1] + 1.3, railZ[1] + 1.55, 0.01);
    P.ext(toyMat(PC.cope, {rough: 0.7}), x0, x1, 0.02, 0.06, railZ[0] - 1.55, railZ[0] - 1.3, 0.01);
  }, group);
  return {group, length: L, cx, tick};
}
