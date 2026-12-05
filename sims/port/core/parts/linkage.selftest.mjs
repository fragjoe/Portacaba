// node sims/port/core/parts/linkage.selftest.mjs : sanity checks of the linkage helpers against hand-computed values
import * as THREE from 'three';
import {ropeTangent, spanBetween, ramStrokeCheck} from './linkage.js';
const eq = (a, b, e = 1e-6) => Math.abs(a - b) < e;
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
// sheave R=1 at origin, axle z, rope to (0, 2, 0): tangent angle k = acos(1/2) = 60 deg from +y
const t = ropeTangent(new THREE.Vector3(0, 0, 0), 1, new THREE.Vector3(0, 2, 0), new THREE.Vector3(0, 0, 1), 1);
ok(eq(t.length(), 1) && eq(t.y, 0.5) && eq(Math.abs(t.x), Math.sqrt(3) / 2), `tangent point ${t.toArray()}`);
const t2 = ropeTangent(new THREE.Vector3(0, 0, 0), 1, new THREE.Vector3(0, 2, 0), new THREE.Vector3(0, 0, 1), -1);
ok(eq(t.x, -t2.x), 'the two sides mirror');
// the rope end minus tangent point must be perpendicular to the radius (tangency)
const r = new THREE.Vector3(0, 2, 0).sub(t);
ok(eq(r.dot(t), 0), 'rope is tangent to the sheave');
// span: bar of height 1 between (0,0,0) and (3,4,0): length 5, midpoint (1.5,2,0), axis along the segment
const m = new THREE.Object3D();
const len = spanBetween(m, new THREE.Vector3(0, 0, 0), new THREE.Vector3(3, 4, 0));
const up = new THREE.Vector3(0, 1, 0).applyQuaternion(m.quaternion);
ok(eq(len, 5) && eq(m.scale.y, 5) && eq(m.position.x, 1.5) && eq(up.x, 0.6) && eq(up.y, 0.8), `span ${len} ${up.toArray()}`);
// ram: ratio 1.8 and overlap 0.25 are the limits
ok(ramStrokeCheck('t1', {Lmin: 1, Lmax: 1.8, barrel: 1.2, rod: 0.9}).ok, 'limit case passes');
const warn = console.warn; console.warn = () => {};
ok(!ramStrokeCheck('t2', {Lmin: 1, Lmax: 1.9, barrel: 1.2, rod: 0.9}).ok, 'ratio 1.9 fails');
ok(!ramStrokeCheck('t3', {Lmin: 1, Lmax: 1.5, barrel: 0.8, rod: 0.8}).ok, 'overlap 0.1 fails');
console.warn = warn;
console.log(bad ? `${bad} FAILED` : 'linkage selftest: all ok');
process.exit(bad ? 1 : 0);
