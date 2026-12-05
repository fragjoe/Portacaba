// Linkage and rope helpers for moving mechanisms (SOP golden rules 8 and 9, pillar 4). Pure maths, no meshes: use them to
// place a rod, a rope or a ram between two moving points every frame, and to check a cylinder's stroke at design time.

import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const _d = new THREE.Vector3();

/**
 * Where a rope leaves a sheave: the tangent point on a sheave of radius R centred at `centre` (a Vector3), for a rope
 * going to `to`. `axis` is the sheave's axle (a unit Vector3); `side` +1 / -1 picks the near or far tangent.
 * Run the rope from this point, not from the axle's centre (rule 8).
 */
export function ropeTangent(centre, R, to, axis = new THREE.Vector3(0, 0, 1), side = 1) {
  _d.subVectors(to, centre);
  const inPlane = _d.clone().addScaledVector(axis, -_d.dot(axis));
  const dist = inPlane.length();
  if (dist <= R) return centre.clone();
  const u = inPlane.clone().normalize(); // in the sheave's plane, toward the rope's far end
  const v = new THREE.Vector3().crossVectors(axis, u).normalize(); // in the plane, perpendicular to u
  const k = Math.acos(R / dist); // angle at the centre between u and the tangent point
  const out = u.clone().multiplyScalar(Math.cos(k)).addScaledVector(v, side * Math.sin(k));
  return centre.clone().addScaledVector(out, R);
}

/**
 * Stand a unit-height cylinder or bar mesh (axis +y, height 1 or any height with stretch = false) between A and B:
 * position at the middle, aim along A->B, and (stretch = true) scale y to the distance. Call it every frame (rule 9).
 * Returns the length.
 */
export function spanBetween(mesh, A, B, stretch = true) {
  _d.subVectors(B, A);
  const len = _d.length();
  if (len < 1e-6) return 0;
  mesh.position.copy(A).addScaledVector(_d, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, _d.multiplyScalar(1 / len));
  if (stretch) mesh.scale.y = len;
  return len;
}

/**
 * Check a hydraulic ram's stroke between its two end poses (SOP pillar 4): Lmax / Lmin <= 1.8 and the rod stays inside the
 * barrel by at least 0.25 m at full extension. Returns {ok, ratio, overlap, notes} and warns once in the console if not ok.
 */
export function ramStrokeCheck(name, {Lmin, Lmax, barrel, rod}) {
  const ratio = Lmax / Lmin;
  const overlap = barrel + rod - Lmax;
  const notes = [];
  if (ratio > 1.8) notes.push(`stroke ratio ${ratio.toFixed(2)} > 1.80`);
  if (overlap < 0.25) notes.push(`rod overlap ${overlap.toFixed(2)} m < 0.25 m`);
  if (notes.length) console.warn(`ram ${name}: ${notes.join('; ')}`);
  return {ok: !notes.length, ratio, overlap, notes};
}
