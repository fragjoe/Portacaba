// Pure path and animation helpers shared by the Northbay world's moving vehicles and cranes: no scene state, just
// math over a THREE.CatmullRomCurve3 and eased keyframe interpolation.
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x) => {
  const u = clamp(x);
  return u * u * (3 - 2 * u);
};
export const ss = (a, b, t) => sm((t - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const yawOf = (t) => Math.atan2(-t.z, t.x);

export function makePath(pts) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), false, 'centripetal');
  const L = c.getLength();
  const at = (s) => {
    if (s <= 0) return {p: c.getPointAt(0).addScaledVector(c.getTangentAt(0), s), t: c.getTangentAt(0)};
    if (s >= L) return {p: c.getPointAt(1).addScaledVector(c.getTangentAt(1), s - L), t: c.getTangentAt(1)};
    return {p: c.getPointAt(s / L), t: c.getTangentAt(s / L)};
  };
  // arc length of the point nearest (x, z), by sampling
  const find = (x, z) => {
    let best = 0;
    let bd = 1e9;
    for (let i = 0; i <= 4000; i++) {
      const s = (L * i) / 4000;
      const p = at(s).p;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bd) [bd, best] = [d, s];
    }
    return best;
  };
  return {L, at, find, points: (s0, s1, n = 48) => Array.from({length: n + 1}, (_, i) => at(lerp(s0, s1, i / n)).p)};
}

/** a tractor on a path at s with its trailer following: the kingpin on the fifth wheel, the trailer's axle on the path */
export function towPose(path, s, lead, trailer, axleD) {
  const {p, t} = path.at(s);
  const yaw = yawOf(t);
  lead.group.position.set(p.x, 0, p.z);
  lead.group.rotation.y = yaw;
  lead.roll(s);
  const f = lead.fifth.x;
  const K = V(p.x + t.x * f, 0, p.z + t.z * f);
  const A = path.at(s + f - axleD).p;
  const d = K.clone().sub(A).normalize();
  const o = K.clone().addScaledVector(d, -trailer.kingpin);
  trailer.group.position.set(o.x, 0, o.z);
  trailer.group.rotation.y = yawOf(d);
  trailer.roll(s);
  return {o, d, yaw: yawOf(d)};
}

/** one crane move: travel to A at the hover height, lower, latch, hoist, travel to B, lower, release, hoist.
 *  A, B = {z, y} with y the box top (the spreader's underside when latched). Returns the spreader pose and the phase. */
export const MOVE = [2.0, 1.3, 0.35, 1.5, 2.4, 1.5, 0.35, 1.0];
export const MOVE_LEN = MOVE.reduce((a, b) => a + b, 0);
export function craneMove(u, prevZ, A, B, hover) {
  const e = [0];
  for (const d of MOVE) e.push(e[e.length - 1] + d);
  const k = (i) => ss(e[i], e[i + 1], u);
  let z = prevZ;
  let y = hover;
  if (u < e[1]) z = lerp(prevZ, A.z, k(0));
  else if (u < e[2]) [z, y] = [A.z, lerp(hover, A.y, k(1))];
  else if (u < e[3]) [z, y] = [A.z, A.y];
  else if (u < e[4]) [z, y] = [A.z, lerp(A.y, hover, k(3))];
  else if (u < e[5]) [z, y] = [lerp(A.z, B.z, k(4)), hover];
  else if (u < e[6]) [z, y] = [B.z, lerp(hover, B.y, k(5))];
  else if (u < e[7]) [z, y] = [B.z, B.y];
  else [z, y] = [B.z, lerp(B.y, hover, k(7))];
  return {z, y, carry: u >= e[2] + 0.2 && u < e[7] - 0.1, done: u >= e[7] - 0.1, picked: u >= e[2] + 0.2};
}

/** reach stacker keyframes: [t, x, y] of the spreader's underside in the machine's frame, eased between */
export function keyed(keys, t) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const k = ss(a[0], b[0], t);
  return a.slice(1).map((v, j) => lerp(v, b[j + 1], k));
}
