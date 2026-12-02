// Rope fittings shared by the quay and the ships: a sagging mooring line, and the hawser wraps round a quay bollard
// or a twin-post ship bitt.
//
//   buildToyMooringLine(a, b)  -> mesh between two world points with a slight sag
//   buildToyQuayWrap(center)  -> group of hawser wraps on a cylindrical quay bollard shaft under its cap
//   buildToyBittWrap(center)  -> group of hawser wraps on a twin-post ship bitt/bollard
import * as THREE from 'three';
import {toyMat} from '../../airport-shared/style.js';
import {Parts} from '../../airport-shared/gse.js';

const PI = Math.PI;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/** a mooring rope from a to b (world points), sagging a little */
export function buildToyMooringLine(a, b, {sag = 1} = {}) {
  const mid = a.clone().lerp(b, 0.5);
  mid.y -= 0.12 * a.distanceTo(b) * 0.15 * sag;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.088, 6, false), toyMat('#e9d9b8', {rough: 0.8}));
  m.castShadow = true;
  return m;
}

/** stacked hawser wraps cleanly hugging a cylindrical quay bollard shaft under its cap */
export function buildToyQuayWrap(center, {turns = 3, y = 0.54, r = 0.565, tube = 0.064, step = 0.1} = {}) {
  const P = new Parts();
  const rope = toyMat('#e9d9b8', {rough: 0.8});
  for (let i = 0; i < turns; i++) {
    const g = new THREE.TorusGeometry(r + i * 0.008, tube, 6, 20);
    g.rotateX(PI / 2);
    P.add(rope, g, center.x, y + i * step, center.z);
  }
  const group = new THREE.Group();
  for (const [mat, geo] of P.merged()) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    group.add(m);
  }
  return group;
}

/** stacked stadium loops wrapping a twin-post ship bitt/bollard */
export function buildToyBittWrap(center, {turns = 3, dx = 0.3, rp = 0.22, ry = 0, tube = 0.058, step = 0.095} = {}) {
  const P = new Parts();
  const rope = toyMat('#e9d9b8', {rough: 0.8});
  const R = rp + tube * 0.66;
  const pts = [];
  for (let i = 0; i <= 4; i++) { const a = -PI / 2 + (PI * i) / 4; pts.push(V3(dx + R * Math.cos(a), 0, R * Math.sin(a))); }
  for (let i = 0; i <= 4; i++) { const a = PI / 2 + (PI * i) / 4; pts.push(V3(-dx + R * Math.cos(a), 0, R * Math.sin(a))); }
  const ring = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 24, tube, 6, true);
  for (let i = 0; i < turns; i++) P.add(rope, ring.clone(), 0, i * step, 0);
  const group = new THREE.Group();
  for (const [mat, geo] of P.merged()) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    group.add(m);
  }
  group.position.copy(center);
  group.rotation.y = ry;
  return group;
}
