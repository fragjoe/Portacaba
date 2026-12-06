// Portline's gate complex: fixed infrastructure at the terminal's road entrance/exit.
//
//   buildToyGate({lanes}) -> {group, setBarrier(i, k)}  lanes: [{z, dir: +1 | -1, label}] along x, gate line x = 0
import * as THREE from 'three';
import {TOY, toyMat} from '../../core/style.js';
import {tpl, mats, textTex, decalMat} from '../../core/parts.js';
import {logoPlate} from '../../core/logos.js';
import {pick} from '../../core/scale.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

/** the in/out gate: a blue canopy over the lanes on round columns, a white kiosk with glass on each island, a barrier
 *  arm per lane, an OCR portal (camera frame) 18 m before the gate line on each lane, a weighbridge plate under the
 *  canopy, lane arrows and the gate sign. Lanes run along x; dir +1 = eastbound (+x). */
export function buildToyGate({lanes = [{z: -2, dir: 1, label: 'OUT 1'}, {z: 2, dir: 1, label: 'OUT 2'}], name = 'GATE 2'} = {}) {
  const M = mats();
  const group = new THREE.Group();
  // real size lowers the vertical layout (canopy, kiosk, OCR portal, barrier) to the real trucks' clearance; the lane widths are
  // layout (world/) and stay. Legacy page: ky = 1.
  const ky = pick(0.75, 1);
  const zs = lanes.map((l) => l.z);
  const z0 = Math.min(...zs) - 3.2;
  const z1 = Math.max(...zs) + 3.2;
  const islands = [z0, ...lanes.slice(0, -1).map((l, i) => (l.z + lanes[i + 1].z) / 2), z1];
  tpl(`gate|${ky}|${lanes.map((l) => l.z + ':' + l.dir).join(',')}`, (P) => {
    const ext = (mat, x0, x1, y0, y1, z0, z1, r) => P.ext(mat, x0, x1, y0 * ky, y1 * ky, z0, z1, r);
    const bar = (mat, p, q, t) => P.bar(mat, [p[0], p[1] * ky, p[2]], [q[0], q[1] * ky, q[2]], t);
    const blue = paint(TOY.blue, 0.46);
    // the canopy, its fascia with the sign, the columns
    ext(M.white, -6, 6, 7.4, 8.2, z0 - 1, z1 + 1, 0.3);
    ext(blue, -6.1, 6.1, 8.1, 9.4, z0 - 1.1, z1 + 1.1, 0.35);
    // the gate's name and the operator's logo (white on the blue fascia), reading left to right from either side
    for (const s of [-1, 1]) {
      const zc = (z0 + z1) / 2;
      P.text(name, {fg: '#ffffff', px: 120}, 0.8, s * 6.12, 8.75 * ky, zc + s * 2.2, s * PI / 2);
      logoPlate(P, 'white', 0.62, s * 6.12, 8.72 * ky, zc - s * 1.9, s * PI / 2);
    }
    for (const z of islands) {
      // the island kerb, the kiosk, the columns
      ext(toyMat('#e9edf8', {rough: 0.9}), -9, 9, 0, 0.3, z - 0.9, z + 0.9, 0.12);
      for (const x of [-4.8, 4.8]) P.cyl(M.white, 0.3, 0.3, 7.4 * ky, x, 3.9 * ky, z, 'y', 14);
      ext(M.white, -1.4, 1.4, 0.3, 3.2, z - 0.75, z + 0.75, 0.25);
      ext(M.glass, -1.42, 1.42, 1.5, 2.8, z - 0.6, z + 0.6, 0.12);
      ext(blue, -1.5, 1.5, 3.15, 3.4, z - 0.85, z + 0.85, 0.08);
    }
    // the barrier posts: on the island at each lane's -z side, at the lane's entry end
    lanes.forEach((l, i) => ext(toyMat('#f6f8fd', {rough: 0.5}), 7 * l.dir - 0.4, 7 * l.dir + 0.4, 0.3, 1.6, islands[i] - 0.2, islands[i] + 0.6, 0.15));
    for (const l of lanes) {
      // the weighbridge plate, the lane arrow, the OCR portal before the gate
      ext(toyMat('#aab6dc', {rough: 0.6, metal: 0.2}), -9, 9, 0.02, 0.07, l.z - 1.9, l.z + 1.9, 0.03);
      const ax = -l.dir * 14;
      P.add(decalMat(textTex(l.dir > 0 ? '→' : '←', {fg: '#ffffff', px: 140})), new THREE.PlaneGeometry(3.4, 2.4), ax, 0.06, l.z, -PI / 2, 0, 0);
      const ox = -l.dir * 20;
      for (const s of [-1, 1]) bar(M.white, [ox, 0, l.z + s * 2.6], [ox, 6.4, l.z + s * 2.6], 0.35);
      ext(M.white, ox - 0.35, ox + 0.35, 6.2, 6.8, l.z - 2.9, l.z + 2.9, 0.12);
      for (const dz of [-1.2, 0, 1.2]) ext(M.ink, ox - 0.5, ox + 0.3, 5.7, 6.2, l.z + dz - 0.22, l.z + dz + 0.22, 0.08);
      P.text('OCR', {fg: TOY.blue, px: 110}, 0.38, ox + l.dir * -0.37, 6.5 * ky, l.z, l.dir > 0 ? -PI / 2 : PI / 2);
    }
  }, group);
  // barrier arms: pivot at the post, arm across the lane
  const arms = lanes.map((l, i) => {
    const pivot = new THREE.Group();
    // the post on the island on the lane's -z side
    pivot.position.set(7.0 * l.dir, 1.35 * ky, islands[i] + 0.2);
    group.add(pivot);
    tpl('gate-arm', (P) => {
      P.ext(toyMat('#f6f8fd', {rough: 0.45}), -0.12, 0.12, -0.1, 0.1, 0, 5.4, 0.05);
      for (let k = 0; k < 4; k++) P.ext(toyMat('#e5484d', {rough: 0.5}), -0.13, 0.13, -0.11, 0.11, 0.6 + k * 1.3, 1.2 + k * 1.3, 0.04);
    }, pivot);
    return pivot;
  });
  const setBarrier = (i, k) => {
    if (arms[i]) arms[i].rotation.x = -clamp(k, 0, 1) * PI * 0.47;
  };
  lanes.forEach((_, i) => setBarrier(i, 0));
  return {group, setBarrier, islands, z0, z1};
}
