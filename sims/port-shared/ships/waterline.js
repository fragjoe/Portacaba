import * as THREE from 'three';
import {TOY, toyMat} from '../../airport-shared/style.js';
import {canvasTex} from '../../airport-shared/gse.js';
import {foamTex} from './harbour-craft.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (k) => k * k * (3 - 2 * k);


/** foam round a hull at its waterline: a ribbon from the hull out, widest at the bow, fading outward, drifting and
 *  breathing with t. y: the water in the ship's local frame (0 on the design waterline, -ride for a ship riding light).
 *  wake: the length of a wake trailing from the stern (for craft under way). Add the mesh to ship.group. */
export function buildWaterline(ship, {y = 0, width = null, bow = null, wake = 0} = {}) {
  const H = ship.hull;
  const W0 = width ?? clamp(H.B * 0.05, 0.6, 1.8);
  const BW = bow ?? clamp(H.B * 0.14, 1.2, 5);
  const side = [];
  for (const x of H.xs) {
    const w = H.w(x, y);
    if (w > 0.03) side.push([x, w]);
  }
  const loop = [...side, [H.stemX(y) + 0.05, 0], ...side.slice().reverse().map(([x, w]) => [x, -w])];
  const n = loop.length;
  const pos = [];
  const col = [];
  const uv = [];
  const idx = [];
  let u = 0;
  const bowK = (x) => smooth(clamp((x - (H.xf - 0.18 * H.L)) / (0.18 * H.L), 0, 1));
  for (let i = 0; i <= n; i++) {
    const p = loop[i % n];
    const a = loop[(i - 1 + n) % n];
    const b = loop[(i + 1) % n];
    let dx = b[0] - a[0];
    let dz = b[1] - a[1];
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl;
    dz /= dl;
    const wd = W0 + BW * bowK(p[0]);
    if (i > 0) u += Math.hypot(p[0] - loop[(i - 1) % n][0], p[1] - loop[(i - 1) % n][1]);
    pos.push(p[0], 0, p[1] + Math.sign(p[1]) * 0.04, p[0] - dz * wd, 0, p[1] + dx * wd);
    col.push(1, 1, 1, 0.95, 1, 1, 1, 0);
    uv.push(u / 18, 0, u / 18, 1);
  }
  for (let i = 0; i < n; i++) {
    const a = 2 * i;
    idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const tex = foamTex('foam-a', 11, false);
  const mat = new THREE.MeshBasicMaterial({color: '#ffffff', alphaMap: tex, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
  const mesh = new THREE.Group();
  const ring = new THREE.Mesh(geo, mat);
  ring.renderOrder = 8;
  // GTAO would treat the foam as a solid surface and darken it; its normal pass hides points and lines (isLine2),
  // so the foam passes as one. Nothing else reads the flag.
  ring.isLine2 = true;
  mesh.add(ring);
  mesh.position.y = y + 0.05;
  // the wake: a fan from the stern quarters, streaks running aft and fading with distance
  let wakeMat = null;
  let wakeTex = null;
  if (wake > 0) {
    const w0 = (side[0]?.[1] ?? H.B * 0.3) * 0.9;
    const N = 12;
    const wp = [];
    const wc = [];
    const wu = [];
    const wi = [];
    for (let i = 0; i <= N; i++) {
      const k = i / N;
      const x = H.xa - k * wake;
      const hw = w0 + k * wake * 0.36;
      const a = 0.85 * (1 - k) * (1 - k);
      wp.push(x, 0, -hw, x, 0, 0, x, 0, hw);
      wc.push(1, 1, 1, a * 0.6, 1, 1, 1, a, 1, 1, 1, a * 0.6);
      wu.push((k * wake) / 14, 0, (k * wake) / 14, 0.5, (k * wake) / 14, 1);
    }
    for (let i = 0; i < N; i++) for (const c of [0, 1]) {
      const a = 3 * i + c;
      wi.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
    wg.setAttribute('color', new THREE.Float32BufferAttribute(wc, 4));
    wg.setAttribute('uv', new THREE.Float32BufferAttribute(wu, 2));
    wg.setIndex(wi);
    wakeTex = foamTex('wake-a', 23, true);
    wakeTex.wrapT = THREE.RepeatWrapping;
    wakeMat = new THREE.MeshBasicMaterial({color: '#ffffff', alphaMap: wakeTex, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2});
    const wm = new THREE.Mesh(wg, wakeMat);
    wm.renderOrder = 8;
    wm.isLine2 = true;
    mesh.add(wm);
  }
  const tick = (t) => {
    tex.offset.x = t * 0.045;
    mat.opacity = 0.78 + 0.16 * Math.sin(t * 1.25 + H.L);
    ring.scale.set(1, 1, 1 + 0.03 * Math.sin(t * 1.25 + H.L));
    if (wakeTex) wakeTex.offset.x = -t * 0.35;
  };
  tick(0);
  return {mesh, tick};
}
