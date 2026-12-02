// Stylized procedural trees & shrubs for port landscaping, built in matte toy-scale geometry.
// Origin at base center (y = 0); all variants sit cleanly on ground y = 0.
import * as THREE from 'three';
import {toyMat} from '../../airport-shared/style.js';
import {Parts, tpl, sphere, cylG} from '../../airport-shared/gse.js';

export const TREE_VARIANTS = ['broadleaf', 'birch', 'blossom', 'cypress', 'pine', 'umbrella', 'shrub'];

const makePrng = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

const addBlob = (P, mat, x, y, z, rx, ry, rz) => {
  const g = sphere(1).clone();
  g.scale(rx, ry, rz);
  P.add(mat, g, x, y, z);
};

function buildCanopyCluster(P, rnd, {cx, cy, spread, baseR, ryScale = 0.88, count = 7, mats}) {
  addBlob(P, mats[0], cx, cy + baseR * 0.25, 0, baseR * 1.1, baseR * ryScale, baseR * 1.1);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rnd() * 0.4;
    const dist = spread * (0.45 + rnd() * 0.55);
    const r = baseR * (0.62 + rnd() * 0.34);
    const dy = (rnd() - 0.35) * baseR * 0.75;
    addBlob(P, mats[i % mats.length], cx + Math.cos(a) * dist, cy + dy, Math.sin(a) * dist, r, r * ryScale, r);
  }
}

/**
 * Procedural stylized tree or flowering shrub seated at y = 0.
 * Dimensions vary by variant (~2.2 m tall shrub up to ~12.2 m tall umbrella/conifer pine).
 * @param {{variant?: string, scale?: number, seed?: number}} [options]
 * @returns {{group: THREE.Group, variant: string, height: number, radius: number}}
 */
export function buildToyTree({variant = 'broadleaf', scale = 1, seed = 1} = {}) {
  const v = TREE_VARIANTS.includes(variant) ? variant : 'broadleaf';
  const group = new THREE.Group();
  const rnd = makePrng(Math.max(1, seed | 0) * 97 + v.length * 31);
  const barkDark = toyMat('#5e3e2f', {rough: 0.88});
  const barkRed = toyMat('#8a5138', {rough: 0.85});
  const birchBark = toyMat('#dde1e6', {rough: 0.82});
  const birchBand = toyMat('#2d333d', {rough: 0.85});

  const meta = {
    broadleaf: {h: 9.5, r: 3.8},
    birch: {h: 8.6, r: 2.8},
    blossom: {h: 7.2, r: 3.1},
    cypress: {h: 11.2, r: 1.8},
    pine: {h: 11.5, r: 2.9},
    umbrella: {h: 12.2, r: 4.2},
    shrub: {h: 2.2, r: 1.9},
  }[v];

  tpl(`tree|${v}|${seed}`, (P) => {
    if (v === 'broadleaf') {
      const greens = [toyMat('#587942', {rough: 0.8}), toyMat('#66894d', {rough: 0.8}), toyMat('#4b6938', {rough: 0.82})];
      P.cyl(barkDark, 0.32, 0.48, 3.6, 0, 1.8, 0, 'y', 10);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        P.bar(barkDark, [0, 2.9, 0], [Math.cos(a) * 1.4, 5.1, Math.sin(a) * 1.4], 0.24);
      }
      buildCanopyCluster(P, rnd, {cx: 0, cy: 6.2, spread: 2.05, baseR: 1.85, ryScale: 0.88, count: 7, mats: greens});
    } else if (v === 'birch') {
      const sage = [toyMat('#8da761', {rough: 0.8}), toyMat('#7b9751', {rough: 0.8}), toyMat('#9ab36d', {rough: 0.8})];
      for (const [ox, oz, tx, tz, h] of [[-0.38, 0.1, -0.7, 0.25, 4.8], [0.35, -0.1, 0.65, -0.2, 5.4]]) {
        P.bar(birchBark, [ox, 0, oz], [tx, h, tz], 0.17);
        for (const t of [0.22, 0.46, 0.72]) {
          const bx = ox + (tx - ox) * t, by = h * t, bz = oz + (tz - oz) * t;
          P.cyl(birchBand, 0.174, 0.174, 0.14, bx, by, bz, 'y', 10);
        }
        buildCanopyCluster(P, rnd, {cx: tx, cy: h + 0.7, spread: 0.95, baseR: 1.2, ryScale: 0.92, count: 4, mats: sage});
      }
    } else if (v === 'blossom') {
      const pinks = [toyMat('#b35272', {rough: 0.78}), toyMat('#c26181', {rough: 0.78}), toyMat('#9c4361', {rough: 0.8})];
      P.cyl(barkDark, 0.26, 0.4, 2.8, 0, 1.4, 0, 'y', 10);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.2;
        P.bar(barkDark, [0, 2.2, 0], [Math.cos(a) * 1.0, 4.0, Math.sin(a) * 1.0], 0.18);
      }
      buildCanopyCluster(P, rnd, {cx: 0, cy: 4.8, spread: 1.55, baseR: 1.45, ryScale: 0.86, count: 6, mats: pinks});
    } else if (v === 'cypress') {
      const cyp = [toyMat('#537242', {rough: 0.82}), toyMat('#5e7f4b', {rough: 0.82})];
      P.cyl(barkDark, 0.24, 0.34, 2.2, 0, 1.1, 0, 'y', 10);
      for (const [y, rx, ry] of [[3.4, 1.45, 2.1], [5.4, 1.32, 2.1], [7.4, 1.1, 2.0], [9.2, 0.8, 1.7], [10.4, 0.45, 1.0]]) {
        addBlob(P, cyp[Math.round(y) % 2], (rnd() - 0.5) * 0.16, y, (rnd() - 0.5) * 0.16, rx, ry, rx * 0.95);
      }
    } else if (v === 'pine') {
      const pineG = [toyMat('#446245', {rough: 0.84}), toyMat('#50704e', {rough: 0.84})];
      P.cyl(barkRed, 0.24, 0.42, 4.0, 0, 2.0, 0, 'y', 10);
      for (let i = 0; i < 5; i++) {
        const t = i / 4;
        const y = 3.2 + i * 1.65;
        const r = 2.75 * (1 - t * 0.64);
        const h = 2.6 - t * 0.5;
        P.add(pineG[i % 2], cylG(0.06, r, h, 7), 0, y, 0, 0, i * 0.45, 0);
      }
    } else if (v === 'umbrella') {
      const umb = [toyMat('#4d6d47', {rough: 0.82}), toyMat('#5b7d51', {rough: 0.82})];
      P.cyl(barkRed, 0.28, 0.44, 8.6, 0, 4.3, 0, 'y', 10);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        const tx = Math.cos(a) * 1.85, tz = Math.sin(a) * 1.85;
        P.bar(barkRed, [0, 7.2, 0], [tx, 9.6 + (i % 2) * 0.6, tz], 0.18);
        addBlob(P, umb[i % 2], tx, 10.1 + (i % 2) * 0.65, tz, 1.9, 0.82, 1.9);
      }
      addBlob(P, umb[1], 0, 11.2, 0, 2.15, 0.92, 2.15);
    } else {
      const bush = [toyMat('#547743', {rough: 0.82}), toyMat('#62884f', {rough: 0.82})];
      const dots = [toyMat('#e78ba4', {rough: 0.7}), toyMat('#f2e9d6', {rough: 0.7})];
      buildCanopyCluster(P, rnd, {cx: 0, cy: 0.85, spread: 0.85, baseR: 0.95, ryScale: 0.8, count: 5, mats: bush});
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + rnd() * 0.3;
        const d = 0.68 + rnd() * 0.45;
        addBlob(P, dots[i % 2], Math.cos(a) * d, 0.58 + rnd() * 0.55, Math.sin(a) * d, 0.11, 0.11, 0.11);
      }
    }
  }, group);

  if (scale !== 1) group.scale.setScalar(scale);
  return {group, variant: v, height: meta.h * scale, radius: meta.r * scale};
}

/**
 * Instanced coastal/industrial port tree group driven by map placements: [{x, z, size = 1, rot = 0, variant?}].
 * Shares cached `buildToyTree` prototype geometry across hundreds of map trees with minimal draw calls.
 * @param {Array<{x: number, z: number, size?: number, rot?: number, variant?: string}>} list
 * @returns {THREE.Group}
 */
export function buildToyPortTrees(list) {
  const g = new THREE.Group();
  g.name = 'port-trees';
  if (!list || !list.length) return g;
  const portPalette = ['broadleaf', 'pine', 'cypress', 'umbrella', 'birch'];
  const buckets = new Map();
  list.forEach((t, idx) => {
    const v = t.variant && TREE_VARIANTS.includes(t.variant) ? t.variant : portPalette[idx % portPalette.length];
    const seed = 1 + ((idx * 7 + Math.abs(Math.round(t.x))) % 2);
    const key = `${v}|${seed}`;
    if (!buckets.has(key)) buckets.set(key, {variant: v, seed, items: []});
    buckets.get(key).items.push(t);
  });
  const yAxis = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const mat4 = new THREE.Matrix4();
  for (const {variant, seed, items} of buckets.values()) {
    const proto = buildToyTree({variant, scale: 1, seed}).group;
    for (const child of proto.children) {
      if (!child.isMesh) continue;
      const im = new THREE.InstancedMesh(child.geometry, child.material, items.length);
      items.forEach((t, i) => {
        const s = (t.size ?? 1) * 0.72;
        pos.set(t.x, 0, t.z);
        quat.setFromAxisAngle(yAxis, t.rot ?? 0);
        scl.set(s, s, s);
        mat4.compose(pos, quat, scl);
        im.setMatrixAt(i, mat4);
      });
      im.castShadow = true;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      g.add(im);
    }
  }
  return g;
}
