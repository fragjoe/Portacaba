// Reusable crane fittings: box-section beams, sheaves, handrail runs and catwalks.

import * as THREE from 'three';
import {HUMAN} from '../../../core/scale.js';
import {rb} from '../../../core/parts.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;

/** Add a chamfered rectangular box-section beam from p0 to p1 with cross-section w x h. */
function addBoxBeam(P, mat, p0, p1, w, h, bevel = 0.1) {
  const a = V3(...p0), b = V3(...p1);
  const d = b.clone().sub(a);
  const len = d.length();
  if (len < 1e-3) return;
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
  const m = new THREE.Matrix4().compose(a.addScaledVector(d, 0.5), q, V3(1, 1, 1));
  P.put(mat, rb(w, len, h, bevel), m);
}

/** Add an open-cheek-plate sheave assembly at (x, y, z) rotating around X (for Z-running ropes). */
function addSheave(P, steelMat, darkMat, x, y, z, r = 0.48, w = 0.28) {
  P.cyl(steelMat, r, r, w, x, y, z, 'x', 18);
  P.cyl(darkMat, 0.14, 0.14, w + 0.24, x, y, z, 'x', 10);
  for (const s of [-1, 1]) {
    P.ext(darkMat, x + s * (w * 0.5 + 0.04) - 0.04, x + s * (w * 0.5 + 0.04) + 0.04, y - r * 0.75, y + r * 0.85, z - r * 0.65, z + r * 0.65, 0.04);
  }
}

/** Add a handrail run between two 3D points (x0,y0,z0) -> (x1,y1,z1) at deck level. */
function addHandrailRun(P, railMat, x0, z0, x1, z1, deckY, h = HUMAN.RAIL) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < 0.2) return;
  for (const ry of [deckY + h, deckY + h * 0.52]) {
    P.bar(railMat, [x0, ry, z0], [x1, ry, z1], 0.065);
  }
  const steps = Math.max(1, Math.round(len / 3));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = lerp(x0, x1, t), z = lerp(z0, z1, t);
    P.bar(railMat, [x, deckY, z], [x, deckY + h + 0.02, z], 0.065);
  }
}

/** Add a catwalk deck along Z from z0 to z1 at x0..x1, with optional entry gap [gapZ0, gapZ1] on outer rail. */
function addCatwalk(P, steelMat, railMat, x0, x1, deckY, z0, z1, outerSide, gap = null) {
  P.ext(steelMat, x0, x1, deckY - 0.08, deckY + 0.08, Math.min(z0, z1), Math.max(z0, z1), 0.02);
  const rx = outerSide < 0 ? x0 + 0.07 : x1 - 0.07;
  const a = Math.min(z0, z1), b = Math.max(z0, z1);
  if (gap && gap[0] > a && gap[1] < b) {
    addHandrailRun(P, railMat, rx, a, rx, gap[0], deckY);
    addHandrailRun(P, railMat, rx, gap[1], rx, b, deckY);
  } else {
    addHandrailRun(P, railMat, rx, a, rx, b, deckY);
  }
}

export {addBoxBeam, addCatwalk, addHandrailRun, addSheave};
