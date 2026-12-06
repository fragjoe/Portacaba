// Static draw-call batching for the port map. Map code places many copies of one model (light masts, vehicles, cranes);
// `tpl` shares their geometry but every copy is still its own Mesh, so each part costs a draw call per copy.
// batchStaticMeshes() folds copies that share one geometry and one material into a single InstancedMesh.
// Nothing about the look changes: same geometry, same material, same world matrix. Only how it is submitted.
import * as THREE from 'three';

const _inv = new THREE.Matrix4();
const _rel = new THREE.Matrix4();

const key = (o) => `${o.geometry.uuid}|${o.material.uuid}|${+o.castShadow}${+o.receiveShadow}|${o.renderOrder}|${+o.frustumCulled}`;

/**
 * Replace repeated static meshes under `root` by InstancedMeshes. Opt-in: call it once after the map is built.
 * The originals stay in the graph with visible = false, so code holding a reference to them keeps working.
 * Skipped (left as plain meshes): meshes that move under `tick`, transparent or multi-material meshes, mirrored
 * matrices (negative determinant, instancing would flip their winding), InstancedMesh/SkinnedMesh, anything under a
 * `skip` group (the labels / outlines / pads the page toggles), and meshes with no twin.
 * @param {THREE.Object3D} root the map root; instanced meshes are added to it
 * @param {{tick?: (t:number)=>void, times?: number[], skip?: THREE.Object3D[], minCopies?: number}} [opts]
 *   tick: the map's tick(t); every mesh whose world matrix changes under it is treated as animated.
 * @returns {{meshesBefore: number, batched: number, instancedAdded: number, moving: number, skippedMirrored: number}}
 */
export function batchStaticMeshes(root, {tick = null, times = [1.7, 5.3, 12.9, 37.1], skip = [], minCopies = 2} = {}) {
  const skipSet = new Set(skip);
  const underSkip = (o) => {
    for (let n = o; n; n = n.parent) if (skipSet.has(n)) return true;
    return false;
  };
  const shown = (o) => {
    for (let n = o; n; n = n.parent) if (!n.visible) return false;
    return true;
  };
  const cand = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
    if (Array.isArray(o.material) || o.material.transparent) return;
    if (o.geometry.morphAttributes && Object.keys(o.geometry.morphAttributes).length) return;
    if (!shown(o) || underSkip(o)) return;
    cand.push(o);
  });

  // a mesh is animated if its world matrix differs at any sampled time
  root.updateMatrixWorld(true);
  const moving = new Set();
  if (tick) {
    const base = cand.map((o) => o.matrixWorld.clone());
    for (const t of times) {
      tick(t);
      root.updateMatrixWorld(true);
      cand.forEach((o, i) => {
        if (!moving.has(o) && !o.matrixWorld.equals(base[i])) moving.add(o);
      });
    }
    tick(0);
    root.updateMatrixWorld(true);
  }

  let skippedMirrored = 0;
  const buckets = new Map();
  for (const o of cand) {
    if (moving.has(o)) continue;
    if (o.matrixWorld.determinant() < 0) {
      skippedMirrored++;
      continue;
    }
    const k = key(o);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(o);
  }

  _inv.copy(root.matrixWorld).invert();
  let batched = 0;
  let instancedAdded = 0;
  for (const list of buckets.values()) {
    if (list.length < minCopies) continue;
    const first = list[0];
    const im = new THREE.InstancedMesh(first.geometry, first.material, list.length);
    im.name = 'batched';
    im.castShadow = first.castShadow;
    im.receiveShadow = first.receiveShadow;
    im.renderOrder = first.renderOrder;
    im.frustumCulled = first.frustumCulled;
    list.forEach((o, i) => {
      im.setMatrixAt(i, _rel.multiplyMatrices(_inv, o.matrixWorld));
      o.visible = false;
    });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    root.add(im);
    batched += list.length;
    instancedAdded++;
  }
  return {meshesBefore: cand.length, batched, instancedAdded, moving: moving.size, skippedMirrored};
}
