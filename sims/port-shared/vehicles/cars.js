// Toy-scale passenger cars for terminal staff parking and forecourt areas.
// Dimensions: 4.6 x 1.75 x 2.0 m (L x H x W), origin bottom centre, nose toward +x.
import * as THREE from 'three';
import {TOY, toyMat} from '../../airport-shared/style.js';
import {tpl, axle, roller, mats, extrude, profile, rb} from '../../airport-shared/gse.js';

const paint = (c, r = 0.45) => toyMat(c, {paint: true, rough: r});

/**
 * Toy-scale sedan car for staff and visitor parking lots (4.6 x 1.75 x 2.0 m, origin bottom centre, nose +x).
 * @returns {{group: THREE.Group, roll: (d: number) => void, length: number, width: number}}
 */
export function buildToyCar({color = TOY.blue} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const L = 4.6;
  const W = 2.0;
  const R = 0.36;
  const body = paint(color, 0.44);
  tpl(`car|${color}`, (P) => {
    P.ext(M.chassis, -2.0, 2.0, 0.28, 0.48, -0.82, 0.82, 0.08);
    P.add(
      body,
      extrude(
        `car-body`,
        () =>
          profile(-2.25, 2.25, 0.32, 1.04, {arches: [[-1.35, R, R + 0.09], [1.35, R, R + 0.09]], rc: [0.14, 0.14, 0.22, 0.12]}, 0.12),
        1.92,
        0.12,
      ),
      0,
      0,
      0,
    );
    // greenhouse cabin
    P.ext(body, -1.25, 0.9, 1.0, 1.7, -0.82, 0.82, 0.22);
    P.ext(M.glass, 0.82, 0.94, 1.12, 1.56, -0.7, 0.7, 0.05);
    P.ext(M.glass, -1.29, -1.17, 1.12, 1.54, -0.68, 0.68, 0.05);
    for (const s of [-1, 1]) {
      P.ext(M.glass, -1.05, 0.68, 1.12, 1.54, s * 0.84 - 0.04, s * 0.84 + 0.04, 0.04);
      P.ext(M.lamp, 2.2, 2.28, 0.56, 0.76, s * 0.66 - 0.18, s * 0.66 + 0.18, 0.04);
      P.ext(M.tail, -2.28, -2.2, 0.58, 0.76, s * 0.66 - 0.18, s * 0.66 + 0.18, 0.04);
    }
    P.add(M.rubber, rb(0.2, 0.24, 1.88, 0.08), 2.24, 0.42, 0);
    P.add(M.rubber, rb(0.2, 0.24, 1.88, 0.08), -2.24, 0.42, 0);
  }, group);
  const wheels = [];
  for (const x of [-1.35, 1.35]) axle(group, wheels, R, 0.24, x, 0.88);
  return {group, length: L, width: W, roll: roller(wheels)};
}
