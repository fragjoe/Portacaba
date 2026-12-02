import * as THREE from 'three';
import {TOY, toyMat} from '../../airport-shared/style.js';
import {mats, rb, cylG} from '../../airport-shared/gse.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

const PI = Math.PI;
const paint = (c, r = 0.5) => toyMat(c, {paint: true, rough: r});

export const CRANE_GEO = new Map();
export const craneGeo = (k, mk) => (CRANE_GEO.has(k) ? CRANE_GEO : CRANE_GEO.set(k, mk())).get(k);

/** a slewing wire-luffing deck crane (Ref. 1 Deck Crane): bolted tapered pedestal, railed slewing gallery, vertical
 *  machinery turret with top topping sheaves, side-mounted operator cab, tapered box boom, dual luffing & hoist
 *  wires, and a sheave hook block. Local +x at slew = 0. */
export function deckCrane(P, x, y, z, {jib = 22, lift = 0.95, slew = 0, color = TOY.yellow, hookH = 3.2} = {}) {
  const M = mats();
  const c = paint(color, 0.5);
  const dark = M.ink;
  const steel = M.steel;
  const glass = M.glass;
  const mSlew = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(slew));
  const qSlew = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), slew);
  const _tMat = new THREE.Matrix4();
  const _tQ = new THREE.Quaternion();
  const _tE = new THREE.Euler();
  const _tP = new THREE.Vector3();
  const _tS = new THREE.Vector3(1, 1, 1);

  const pt = (lx, ly, lz) => V3(lx, ly, lz).applyMatrix4(mSlew);
  const putLocal = (mat, geo, lx = 0, ly = 0, lz = 0, rx = 0, ry = 0, rz = 0) => {
    _tE.set(rx, ry, rz);
    _tQ.setFromEuler(_tE);
    _tMat.compose(_tP.set(lx, ly, lz), _tQ, _tS);
    return P.put(mat, geo, mSlew.clone().multiply(_tMat));
  };
  const boxLocal = (mat, x0, x1, y0, y1, z0, z1, r = 0.08) =>
    putLocal(mat, rb(x1 - x0, y1 - y0, z1 - z0, r), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const cylLocal = (mat, r0, r1, h, lx, ly, lz, axis = 'y', seg = 18) => {
    const g = cylG(r0, r1, h, seg);
    if (axis === 'x') return putLocal(mat, g, lx, ly, lz, 0, 0, -PI / 2);
    if (axis === 'z') return putLocal(mat, g, lx, ly, lz, PI / 2, 0, 0);
    return putLocal(mat, g, lx, ly, lz);
  };
  const rodLocal = (mat, a, b, r = 0.045, seg = 8) => P.rod(mat, pt(...a).toArray(), pt(...b).toArray(), r, seg);

  // --- pedestal & bolted base (non-slewing)
  P.cyl(dark, 1.88, 1.88, 0.12, x, y + 0.06, z, 'y', 24);
  P.cyl(c, 1.82, 1.72, 0.34, x, y + 0.28, z, 'y', 24);
  P.cyl(c, 1.48, 1.32, 5.15, x, y + 3.02, z, 'y', 24);
  P.cyl(c, 1.32, 1.56, 0.44, x, y + 5.82, z, 'y', 24);
  P.cyl(dark, 1.58, 1.58, 0.36, x, y + 6.20, z, 'y', 24);

  // --- slewing platform & gallery railing
  cylLocal(c, 2.28, 2.22, 0.24, 0, 6.48, 0, 'y', 28);
  cylLocal(steel, 2.12, 2.12, 0.06, 0, 6.61, 0, 'y', 28);
  const nRail = 12;
  const rGal = 2.16;
  for (let i = 0; i < nRail; i++) {
    const a0 = (i / nRail) * PI * 2;
    const a1 = ((i + 1) / nRail) * PI * 2;
    const x0 = Math.cos(a0) * rGal;
    const z0 = Math.sin(a0) * rGal;
    const x1 = Math.cos(a1) * rGal;
    const z1 = Math.sin(a1) * rGal;
    rodLocal(c, [x0, 6.60, z0], [x0, 7.48, z0], 0.036, 8);
    rodLocal(c, [x0, 7.45, z0], [x1, 7.45, z1], 0.034, 8);
    rodLocal(steel, [x0, 7.03, z0], [x1, 7.03, z1], 0.028, 8);
  }

  // --- tapered vertical crane turret / machinery house
  const turretGeo = craneGeo('crane-turret-v1', () => {
    const s = new THREE.Shape();
    s.moveTo(-1.25, 6.62);
    s.lineTo(1.12, 6.62);
    s.lineTo(1.02, 8.65);
    s.lineTo(0.62, 12.35);
    s.lineTo(-0.85, 12.35);
    s.lineTo(-1.25, 8.65);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: 1.72, bevelEnabled: true, bevelThickness: 0.10, bevelSize: 0.10, bevelSegments: 3});
    g.translate(0, 0, -0.86);
    return g;
  });
  putLocal(c, turretGeo);
  // aft machinery/winch housing & cooling louvers
  boxLocal(c, -1.72, -1.02, 6.65, 8.65, -0.88, 0.88, 0.10);
  boxLocal(dark, -1.76, -1.68, 7.05, 8.25, -0.62, 0.62, 0.02);
  // top topping sheave head & twin pulleys
  boxLocal(c, -0.62, 0.72, 12.25, 12.68, -0.68, 0.68, 0.08);
  for (const sz of [-0.44, 0.44]) {
    boxLocal(steel, 0.10, 0.88, 12.28, 12.88, sz - 0.09, sz + 0.09, 0.03);
    cylLocal(dark, 0.24, 0.24, 0.14, 0.65, 12.56, sz, 'z', 16);
  }
  cylLocal(dark, 0.12, 0.12, 1.12, 0.65, 12.56, 0, 'z', 12);

  // --- side-mounted operator cabin (starboard of turret, clear of boom)
  boxLocal(steel, -0.10, 1.38, 6.60, 6.96, 0.92, 1.98, 0.05);
  boxLocal(c, -0.22, 1.88, 6.95, 9.02, 1.04, 2.18, 0.12);
  boxLocal(c, -0.28, 2.02, 8.95, 9.20, 0.98, 2.24, 0.08);
  boxLocal(glass, 1.76, 1.91, 7.82, 8.76, 1.18, 2.04, 0.04);
  boxLocal(glass, 1.76, 1.91, 7.12, 7.62, 1.22, 2.00, 0.04);
  boxLocal(glass, 0.32, 1.66, 7.76, 8.74, 2.08, 2.21, 0.04);
  rodLocal(steel, [-0.25, 7.45, 1.96], [-0.25, 8.55, 1.96], 0.035, 8);

  // --- tapered box-section boom pitched by `lift` from heel pivot (0.98, 7.45, 0)
  const hX = 0.98;
  const hY = 7.45;
  for (const sz of [-0.48, 0.48]) boxLocal(steel, 0.68, 1.28, 7.04, 7.88, sz - 0.07, sz + 0.07, 0.03);
  cylLocal(dark, 0.20, 0.20, 1.16, hX, hY, 0, 'z', 14);

  const boomGeo = craneGeo(`crane-boom|${jib}`, () => {
    const s = new THREE.Shape();
    s.moveTo(-0.32, -0.52);
    s.lineTo(jib, -0.26);
    s.lineTo(jib, 0.28);
    s.lineTo(-0.32, 0.54);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.62, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3});
    g.translate(0, 0, -0.31);
    return g;
  });
  putLocal(c, boomGeo, hX, hY, 0, 0, 0, lift);

  // boom tip sheave head (pitched with the boom)
  const boomTipPt = (u, v, w) => [hX + u * Math.cos(lift) - v * Math.sin(lift), hY + u * Math.sin(lift) + v * Math.cos(lift), w];
  putLocal(steel, rb(1.15, 0.72, 0.86, 0.06), ...boomTipPt(jib - 0.05, 0.02, 0), 0, 0, lift);
  for (const sz of [-0.42, 0.42]) {
    cylLocal(dark, 0.22, 0.22, 0.12, ...boomTipPt(jib - 0.28, 0.34, sz), 'z', 14);
  }
  cylLocal(dark, 0.24, 0.24, 0.38, ...boomTipPt(jib + 0.32, -0.04, 0), 'z', 16);

  // --- dual topping/luffing wires (tower head sheaves -> boom tip)
  for (const sz of [-0.42, 0.42]) {
    rodLocal(dark, [0.65, 12.66, sz], boomTipPt(jib - 0.28, 0.38, sz), 0.045, 8);
  }

  // --- dual hoist falls + chunky sheave hook block & forged hook
  const topPt = pt(...boomTipPt(jib + 0.36, -0.08, 0));
  const hookWorldY = y + hookH;
  const rx = Math.sin(slew);
  const rz = Math.cos(slew);
  for (const sd of [-1, 1]) {
    const ox = sd * 0.14 * rx;
    const oz = sd * 0.14 * rz;
    P.rod(dark, [topPt.x + ox, topPt.y, topPt.z + oz], [topPt.x + ox, hookWorldY + 0.42, topPt.z + oz], 0.042, 8);
  }
  P.put(c, rb(0.62, 0.84, 0.44, 0.10), _tMat.compose(_tP.set(topPt.x, hookWorldY, topPt.z), qSlew, _tS));
  P.put(steel, rb(0.32, 0.92, 0.50, 0.06), _tMat.compose(_tP.set(topPt.x, hookWorldY + 0.04, topPt.z), qSlew, _tS));
  P.put(dark, rb(0.18, 0.28, 0.18, 0.05), _tMat.compose(_tP.set(topPt.x, hookWorldY - 0.52, topPt.z), qSlew, _tS));
  P.put(dark, rb(0.38, 0.22, 0.16, 0.07), _tMat.compose(_tP.set(topPt.x, hookWorldY - 0.72, topPt.z), qSlew, _tS));
}
