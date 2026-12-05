// Wheels and axles, bars and linkages, scissors, rams and the cab-over truck cab.

import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cg, cylG, extrude, profile, rb, roundedPoly} from './geometry.js';
import {Parts, part} from './merge.js';
import {mats, paint} from './materials.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
const PI = Math.PI;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ================================================================ wheels
/** a chunky tyre with round shoulders, axis along z */
function tyreGeo(r, w) {
  return cg(`tyre|${r}|${w}`, () => {
    const ri = r * 0.54;
    const hw = w / 2;
    const c = Math.min(hw * 0.78, (r - ri) * 0.62);
    const pts = [V2(ri, -hw * 0.84), V2((ri + r - c) / 2, -hw * 1.0)];
    for (let i = 0; i <= 7; i++) {
      const a = -PI / 2 + (PI / 2) * (i / 7);
      pts.push(V2(r - c + c * Math.cos(a), -hw + c + c * Math.sin(a)));
    }
    for (let i = 0; i <= 7; i++) {
      const a = (PI / 2) * (i / 7);
      pts.push(V2(r - c + c * Math.cos(a), hw - c + c * Math.sin(a)));
    }
    pts.push(V2((ri + r - c) / 2, hw * 1.0), V2(ri, hw * 0.84));
    const g = new THREE.LatheGeometry(pts, 44);
    g.rotateX(PI / 2);
    return g;
  });
}
/** the light hub disc with a stepped centre, both faces */
function hubGeo(r, w) {
  return cg(`hub|${r}|${w}`, () => {
    const P = new Parts();
    const ri = r * 0.54;
    P.cyl(null, ri + 0.004, ri + 0.004, w * 0.76, 0, 0, 0, 'z', 36);
    P.cyl(null, ri * 0.8, ri * 0.86, w * 0.84, 0, 0, 0, 'z', 32);
    return mergeGeometries(P.map.get(null), false);
  });
}
/** the dark cap and 5 nuts, so a turning wheel reads as turning */
function capGeo(r, w) {
  return cg(`cap|${r}|${w}`, () => {
    const P = new Parts();
    const ri = r * 0.54;
    P.cyl(null, ri * 0.3, ri * 0.3, w * 0.9, 0, 0, 0, 'z', 24);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * PI * 2;
      P.cyl(null, ri * 0.075, ri * 0.075, w * 0.88, Math.cos(a) * ri * 0.55, Math.sin(a) * ri * 0.55, 0, 'z', 8);
    }
    return mergeGeometries(P.map.get(null), false);
  });
}
/** one wheel: a group (tyre, hub, cap) spinning about its local z, centred at its axle */
function makeWheel(r, w) {
  const M = mats();
  const g = new THREE.Group();
  part(tyreGeo(r, w), M.tyre, g);
  part(hubGeo(r, w), M.hub, g);
  part(capGeo(r, w), M.hubCap, g);
  g.userData.r = r;
  return g;
}
/** a pair of wheels at x, +-z; steer = true puts each on a pivot */
function axle(parent, list, r, w, x, z, steer = null) {
  for (const sz of [-1, 1]) {
    const wh = makeWheel(r, w);
    if (steer) {
      const pivot = new THREE.Group();
      pivot.position.set(x, r, sz * z);
      pivot.add(wh);
      parent.add(pivot);
      steer.push(pivot);
    } else {
      wh.position.set(x, r, sz * z);
      parent.add(wh);
    }
    list.push(wh);
  }
}
const roller = (wheels) => (d) => {
  for (const w of wheels) w.rotation.z = -d / w.userData.r;
};
const steerer = (pivots) => (a) => {
  for (const p of pivots) p.rotation.y = a;
};

/** a bar mesh (unit length along x) placed from a to b in its parent's frame */
const _d = new THREE.Vector3();
function placeBar(m, ax, ay, az, bx, by, bz, stretch = true) {
  _d.set(bx - ax, by - ay, bz - az);
  const len = _d.length();
  m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  m.quaternion.setFromUnitVectors(V3(1, 0, 0), _d.normalize());
  if (stretch) m.scale.set(len, 1, 1);
}
/** a bar of unit length along x with a rounded-rectangle section t (y) by d (z), safe to stretch along x */
const barGeo = (t, d, r = Math.min(t, d) * 0.35) =>
  cg(`bar|${t}|${d}|${r}`, () => {
    const s = roundedPoly([V2(-d / 2, -t / 2), V2(d / 2, -t / 2), V2(d / 2, t / 2), V2(-d / 2, t / 2)], r);
    const g = new THREE.ExtrudeGeometry(s, {depth: 1, bevelEnabled: false, curveSegments: 6});
    g.rotateY(PI / 2);
    g.translate(-0.5, 0, 0);
    return g;
  });

/**
 * A scissor lift: n arm pairs per side at +-z, base pivot at x0, arm length L, between yBase and the deck's underside.
 * Returns set(top) where top is the deck underside height. Arms live in parent's frame.
 */
function scissor(parent, mat, {x0, L, z, yBase, stages = 1, t = 0.16, d = 0.14, dir = 1}) {
  const arms = [];
  const geo = rb(L + t, t, d, Math.min(t, d) * 0.4);
  for (let s = 0; s < stages; s++)
    for (const sz of [-1, 1])
      for (const k of [0, 1]) {
        const m = part(geo, mat, parent);
        m.userData = {s, k, sz};
        arms.push(m);
      }
  const tube = part(cylG(0.06, 0.06, 1, 10), mat, parent);
  const tube2 = part(cylG(0.06, 0.06, 1, 10), mat, parent);
  return (top) => {
    const rise = Math.max(0.04, top - yBase);
    const hs = rise / stages;
    const th = Math.asin(clamp(hs / L, 0, 0.98));
    const span = L * Math.cos(th);
    for (const m of arms) {
      const {s, k, sz} = m.userData;
      const ya = yBase + s * hs;
      const yb = ya + hs;
      const xa = x0;
      const xb = x0 + dir * span;
      // the arms are rounded boxes of unit length: stretch along x, keep the section
      if (k === 0) placeBar(m, xa, ya, sz * z, xb, yb, sz * z, false);
      else placeBar(m, xa, yb, sz * z, xb, ya, sz * z, false);
    }
    const midY = yBase + hs / 2;
    tube.position.set(x0 + (dir * span) / 2, midY, 0);
    tube.rotation.set(PI / 2, 0, 0);
    tube.scale.set(1, z * 2, 1);
    tube2.position.set(x0 + dir * span, yBase + 0.08, 0);
    tube2.rotation.set(PI / 2, 0, 0);
    tube2.scale.set(1, z * 2, 1);
  };
}

/** a hydraulic ram between two points in parent's frame: dark barrel + steel rod; returns set(a, b) */
function ram(parent, rBarrel = 0.1, lBarrel = 1.2) {
  const M = mats();
  const barrel = part(cg(`ramb|${rBarrel}|${lBarrel}`, () => new THREE.CylinderGeometry(rBarrel, rBarrel, lBarrel, 14).rotateZ(-PI / 2).translate(lBarrel / 2, 0, 0)), M.ink, parent);
  const rod = part(cg(`ramr|${rBarrel}`, () => new THREE.CylinderGeometry(rBarrel * 0.55, rBarrel * 0.55, 1, 12).rotateZ(-PI / 2).translate(0.5, 0, 0)), M.steel, parent);
  return (a, b) => {
    _d.subVectors(b, a);
    const len = _d.length();
    _d.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V3(1, 0, 0), _d);
    barrel.position.copy(a);
    barrel.quaternion.copy(q);
    rod.position.copy(b);
    rod.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), PI));
    rod.scale.set(Math.max(0.05, len - lBarrel * 0.6), 1, 1);
  };
}

// ================================================================ the cab-over cab (box, catering, fuel, stairs)
/**
 * The reference's truck cab: a chunky rounded box over the front axle, a big dark windshield, a dark side window close to the
 * front corner, a dark grille with light slats, cream lamps at the lower corners, a light bumper, black mirrors.
 */
function cab(P, {x0, x1, y0 = 0.62, top, W, color, wheelX, wheelR, stripe = null, seam}) {
  const M = mats();
  const b = 0.17;
  const key = [x0, x1, y0, top, W, wheelX, wheelR].join('|');
  P.add(paint(color, 0.46), extrude(`cab|${key}`, () => profile(x0, x1, y0, top, {arches: [[wheelX, wheelR, wheelR + 0.15]], rc: [0.14, 0.34, 0.44, 0.34]}, b), W, b));
  const hw = W / 2;
  const H = top - y0;
  // the reference's proportions, top down: a blue band, a big windshield (a third of the cab), a band, the grille, the bumper
  const wt = Math.min(top - 0.12 * H, top - 0.46);
  const wb = top - 0.5 * H;
  // windshield and side windows
  P.ext(M.glass, x1 - 0.08, x1 + 0.035, wb, wt, -hw + 0.27, hw - 0.27, 0.05);
  for (const s of [-1, 1]) {
    P.ext(M.glass, x1 - Math.min(1.62, (x1 - x0) * 0.56), x1 - 0.34, wb, wt, s > 0 ? hw - 0.06 : -hw - 0.035, s > 0 ? hw + 0.035 : -hw + 0.06, 0.05);
    // door seam and handle
    P.ext(paint(seam), x1 - Math.min(1.8, (x1 - x0) * 0.62), x1 - Math.min(1.76, (x1 - x0) * 0.62) + 0.04, y0 + 0.85, top - 0.3, s > 0 ? hw - 0.02 : -hw - 0.012, s > 0 ? hw + 0.012 : -hw + 0.02, 0.008);
    P.ext(M.ink, x1 - 1.45, x1 - 1.15, wb - 0.3, wb - 0.22, s > 0 ? hw - 0.02 : -hw - 0.04, s > 0 ? hw + 0.04 : -hw + 0.02, 0.02);
    // the mirror on its arm, level with the windshield
    P.bar(M.ink, [x1 - 0.2, wt - 0.25, s * (hw - 0.05)], [x1 - 0.05, wt - 0.25, s * (hw + 0.36)], 0.07);
    P.ext(M.ink, x1 - 0.12, x1 + 0.02, wt - 0.95, wt - 0.12, s * (hw + 0.32) - 0.1, s * (hw + 0.32) + 0.1, 0.05);
    if (stripe) P.ext(paint(stripe, 0.46), x0 + 0.22, x1 - 0.3, wb - 0.55, wb - 0.33, s > 0 ? hw - 0.02 : -hw - 0.02, s > 0 ? hw + 0.02 : -hw + 0.02, 0.01);
  }
  // grille with slats, lamps, bumper
  const gb = y0 + 0.18 * H;
  const gt = wb - 0.07 * H;
  P.ext(M.ink, x1 - 0.06, x1 + 0.04, gb, gt, -0.92, 0.92, 0.06);
  const n = 5;
  for (let k = 0; k < n; k++) P.ext(M.bumper, x1 + 0.01, x1 + 0.065, gb + ((gt - gb) * (k + 0.55)) / (n + 0.1) - 0.03, gb + ((gt - gb) * (k + 0.55)) / (n + 0.1) + 0.03, -0.8, 0.8, 0.02);
  for (const s of [-1, 1]) P.ext(M.lamp, x1 - 0.05, x1 + 0.045, gb, gb + 0.1 * H, s > 0 ? hw - 0.62 : -hw + 0.2, s > 0 ? hw - 0.2 : -hw + 0.62, 0.06);
  P.ext(M.bumper, x1 - 0.3, x1 + 0.28, y0 - 0.06, y0 + 0.56, -hw - 0.08, hw + 0.08, 0.2);
}


export {axle, barGeo, cab, makeWheel, placeBar, ram, roller, steerer};
