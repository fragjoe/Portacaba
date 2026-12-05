import * as THREE from 'three';
import {TOY, toyMat, SCALE_CLASS} from '../../core/style.js';
import {tpl, mats, sphere} from '../../core/parts.js';

const H = 1.75; // the figure is built at 1.75 m and scaled per class

/**
 * A chunky toy port worker standing still, also the bench's scale ruler (AGENTS.md section 1b). Built 1.75 m tall,
 * head about 1/5 of H, faceless, hi-vis vest and white helmet. Origin at the feet (y = 0), facing +x.
 * @param {{cls?: 'terminal'|'gse'|'real', scale?: number, vest?: string}} [options]
 * @returns {{group: THREE.Group, height: number, cls: string}}
 */
export function buildToyPerson({cls = 'real', scale = 1, vest = TOY.orange} = {}) {
  const k = ((SCALE_CLASS[cls] ?? SCALE_CLASS.real).human / H) * scale;
  const group = new THREE.Group();
  const M = mats();
  const vestMat = toyMat(vest, {rough: 0.6});
  const skin = toyMat('#d9a98a', {rough: 0.75});
  const cloth = toyMat('#3a4466', {rough: 0.8});
  tpl(`person|${vest}`, (P) => {
    for (const s of [-1, 1]) {
      P.ext(cloth, -0.1, 0.12, 0, 0.88, s * 0.1 - 0.075, s * 0.1 + 0.075, 0.03); // legs
      P.ext(M.ink, -0.1, 0.2, 0, 0.09, s * 0.1 - 0.08, s * 0.1 + 0.08, 0.03); // boots
      P.ext(cloth, -0.06, 0.06, 0.86, 1.4, s * 0.285 - 0.05, s * 0.285 + 0.05, 0.03); // arms
      P.add(skin, sphere(0.055), 0, 0.84, s * 0.285);
    }
    P.ext(vestMat, -0.13, 0.13, 0.85, 1.43, -0.23, 0.23, 0.06); // torso in vest
    P.ext(M.white, 0.12, 0.135, 1.1, 1.14, -0.23, 0.23, 0.005); // reflective band
    P.cyl(skin, 0.05, 0.05, 0.1, 0, 1.46, 0, 'y', 10); // neck
    P.add(skin, sphere(0.165), 0, 1.54, 0);
    P.add(M.white, sphere(0.19), 0, 1.6, 0, 0, 0, 0, 1, 0.58, 1); // helmet
  }, group);
  group.scale.setScalar(k);
  return {group, height: H * k, cls};
}
