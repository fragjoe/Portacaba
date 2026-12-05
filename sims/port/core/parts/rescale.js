// Rescale a built model to real size (scale migration, docs/0-gambaran/migrasi-skala.md). The model keeps its geometry; its
// group is wrapped in a root group and shrunk by f, and the API that talks in metres is translated:
//   - scalar sizes (length, width, len, kingpin, deckY, boxX, ...) and Vector3 properties (fifth, ...) are multiplied by f;
//   - functions returning a Vector3 (tip, ...) are multiplied by f;
//   - functions that take distances (roll(d), setLift(h), reach(x, y), ...) get those arguments divided by f;
//   - `keep` lists children of the model's group that must stay full size (a spreader sized by BOX): they are counter-scaled.
// On a legacy-scale page (core/scale.js) callers skip this, so the film family is untouched.
import * as THREE from 'three';

export function rescale(r, f, {keep = [], scalars = ['length', 'width', 'len', 'kingpin', 'deckY', 'boxX'], vecs = [], args = {}} = {}) {
  const root = new THREE.Group();
  const inner = r.group;
  inner.scale.setScalar(f);
  root.add(inner);
  for (const k of keep) r[k].scale.setScalar(1 / f);
  const out = {...r, group: root};
  for (const k of scalars) if (typeof r[k] === 'number') out[k] = r[k] * f;
  for (const k of vecs) {
    if (typeof r[k] === 'function') out[k] = (...a) => r[k](...a).multiplyScalar(f);
    else if (r[k]?.isVector3) out[k] = r[k].clone().multiplyScalar(f);
  }
  const dist = {roll: [0], ...args}; // roll(d) takes a distance
  for (const [k, idx] of Object.entries(dist)) {
    const fn = r[k];
    if (typeof fn === 'function') out[k] = (...a) => fn(...a.map((v, i) => (idx.includes(i) ? v / f : v)));
  }
  return out;
}
