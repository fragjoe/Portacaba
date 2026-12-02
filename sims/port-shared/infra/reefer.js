// Portline's reefer rack: fixed two-level plug-in gantry for refrigerated container stacks.
//
//   buildToyReeferRack({bays}) -> {group}
import * as THREE from 'three';
import {toyMat} from '../../airport-shared/style.js';
import {tpl, mats} from '../../airport-shared/gse.js';

/** a two-level steel gantry along x with walkways and ladders, plug panels with cables down to each reefer box */
export function buildToyReeferRack({bays = 5, pitch = 17} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const L = bays * pitch;
  tpl(`reefer|${bays}`, (P) => {
    const steel = toyMat('#8fb0f7', {paint: true, rough: 0.5});
    for (let i = 0; i <= bays; i++) {
      const x = -L / 2 + i * pitch;
      for (const z of [-1.0, 1.0]) P.bar(steel, [x, 0, z], [x, 8.2, z], 0.4);
    }
    for (const y of [3.7, 7.6]) {
      P.ext(toyMat('#d5ddf5', {rough: 0.8}), -L / 2, L / 2, y - 0.15, y + 0.1, -1.3, 1.3, 0.05);
      for (const z of [-1.3, 1.3]) P.ext(steel, -L / 2, L / 2, y + 1.0, y + 1.1, z - 0.05, z + 0.05, 0.02);
    }
    for (let i = 0; i < bays * 2; i++) {
      const x = -L / 2 + pitch / 4 + (i * pitch) / 2;
      for (const s of [-1, 1]) for (const y of [2.4, 6.2]) {
        P.ext(M.white, x - 0.5, x + 0.5, y - 0.4, y + 0.4, s * 1.45 - 0.1, s * 1.45 + 0.1, 0.06);
        P.ext(toyMat('#22b35f', {emissive: '#22b35f'}), x - 0.15, x + 0.15, y + 0.1, y + 0.25, s * 1.56 - 0.02, s * 1.56 + 0.02, 0.02);
      }
    }
    P.bar(M.ink, [L / 2 + 0.6, 0, 0], [L / 2 + 0.6, 7.7, 0], 0.18);
  }, group);
  return {group, length: L};
}
