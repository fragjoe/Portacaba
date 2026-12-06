// Toy trees (instanced), the chain-link fence and the city blocks behind the port. @scale real

import * as THREE from 'three';
import {rbox} from '../../../core/style.js';
import {Kit, cached, mats, once, rcyl, thaw} from './kit.js';

const TAU = PI * 2;
const PI = Math.PI;
const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();

// ================================================================================================ trees, fences, city
const TREE = {trunkH: 2.7, trunkR: 0.2, crown: [2.0, 2.55, 2.0], bush: [1.8, 1.15, 1.8]};
const treeGeo = once(() => ({
  trunk: rcyl(TREE.trunkR, TREE.trunkR * 0.75, TREE.trunkH + 0.6, 0.05, 12).clone().translate(0, (TREE.trunkH + 0.6) / 2, 0),
  crown: new THREE.SphereGeometry(1, 32, 22).scale(...TREE.crown).translate(0, TREE.trunkH + TREE.crown[1] * 0.92, 0),
  bush: new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, PI / 2).scale(...TREE.bush),
}));
function buildToyTree({size = 1, kind = 'tree'} = {}) {
  const M = mats();
  const G = treeGeo();
  const g = new THREE.Group();
  g.name = kind;
  const add = (geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  if (kind === 'bush') add(G.bush, M.greenDeep);
  else {
    add(G.trunk, M.trunk);
    add(G.crown, M.green);
  }
  g.scale.setScalar(size);
  return g;
}
/** many trees at once: [{x, z, size = 1, kind = 'tree' | 'bush', rot = 0}] -> one Group of instanced meshes */
function buildToyTrees(list) {
  const M = mats();
  const G = treeGeo();
  const g = new THREE.Group();
  g.name = 'trees';
  const trees = list.filter((t) => (t.kind ?? 'tree') === 'tree');
  const bushes = list.filter((t) => t.kind === 'bush');
  const inst = (geo, mat, items) => {
    if (!items.length) return;
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    items.forEach((t, i) => im.setMatrixAt(i, mat4(t.x, 0, t.z, 0, t.rot ?? 0, 0, t.size ?? 1, t.size ?? 1, t.size ?? 1)));
    im.castShadow = im.receiveShadow = true;
    im.computeBoundingSphere();
    g.add(im);
  };
  inst(G.trunk, M.trunk, trees);
  inst(G.crown, M.green, trees);
  inst(G.bush, M.greenDeep, bushes);
  return g;
}
function buildToyFence({length = 30} = {}) {
  const M = mats();
  const n = Math.max(1, Math.round(length / 3));
  const step = length / n;
  const frozen = cached(`fence|${n}|${step.toFixed(3)}`, () => {
    const K = new Kit();
    const H = 2.4;
    for (let k = 0; k <= n; k++) K.box(M.post, 0.2, H + 0.1, 0.2, -length / 2 + k * step, (H + 0.1) / 2, 0, 0.07);
    K.box(M.post, length + 0.1, 0.12, 0.12, 0, H, 0, 0.05);
    K.box(M.post, length + 0.1, 0.12, 0.12, 0, 0.18, 0, 0.05);
    for (let k = 0; k < n; k++) K.box(M.pane, step - 0.2, H - 0.32, 0.05, -length / 2 + (k + 0.5) * step, H / 2 + 0.09, 0, 0.02);
    return K.freeze();
  });
  const g = thaw(frozen);
  g.name = 'fence';
  return g;
}
function buildToyCityBlock({w = 24, d = 18, floors = 5, seed = 1} = {}) {
  const M = mats();
  const fh = 3.3;
  const H = floors * fh + 1.4;
  const frozen = cached(`city|${w}|${d}|${floors}`, () => {
    const K = new Kit();
    K.box(M.white, w, H, d, 0, H / 2, 0, 0.5);
    K.box(M.white, w - 1.6, 0.5, d - 1.6, 0, H + 0.2, 0, 0.2);
    K.box(M.blue, 3.4, 3.0, 0.4, w * 0.18, 1.5, d / 2, 0.14);
    K.box(M.glass, 2.6, 2.4, 0.42, w * 0.18, 1.3, d / 2 + 0.02, 0.1);
    return K.freeze();
  });
  const g = thaw(frozen);
  g.name = 'city-block';
  // windows: periwinkle squares on every face, one per bay and floor
  const mats4 = [];
  const faces = [
    [w, d / 2, 0],
    [w, -d / 2, PI],
    [d, w / 2, PI / 2],
    [d, -w / 2, -PI / 2],
  ];
  let rnd = seed * 9301 + 49297;
  const rand = () => ((rnd = (rnd * 9301 + 49297) % 233280) / 233280);
  for (const [len, off, ry] of faces) {
    const nb = Math.max(1, Math.floor((len - 2.4) / 2.6));
    const sx = (len - 2.4) / nb;
    for (let f = 1; f < floors; f++) {
      for (let b = 0; b < nb; b++) {
        if (rand() < 0.04) continue;
        const u = -len / 2 + 1.2 + sx * (b + 0.5);
        const y = 1.2 + f * fh + fh * 0.45;
        // the face's own frame turned about y, the window pushed out onto the wall
        mats4.push(new THREE.Matrix4().makeRotationY(ry).multiply(mat4(u, y, Math.abs(off) + 0.03)));
      }
    }
  }
  const im = new THREE.InstancedMesh(rbox(1.15, 1.35, 0.14, 0.05), M.window, mats4.length);
  mats4.forEach((m, i) => im.setMatrixAt(i, m));
  im.castShadow = false;
  im.receiveShadow = true;
  im.computeBoundingSphere();
  g.add(im);
  return g;
}

export {buildToyCityBlock, buildToyFence, buildToyTree, buildToyTrees};
