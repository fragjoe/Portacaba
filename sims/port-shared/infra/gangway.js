// Ship-to-quay accommodation ladder / gangway linking a berthed vessel's deck edge to the quay apron.
// Built between two world coordinates (from deck edge to quay landing), y up.
import * as THREE from 'three';
import {TOY, toyMat} from '../../airport-shared/style.js';
import {Parts, mats, rb} from '../../airport-shared/gse.js';

/**
 * Ship-to-quay accommodation gangway between two world-space points (deck edge to quay landing).
 * @param {THREE.Vector3} from - World point just outboard of the vessel's deck edge
 * @param {THREE.Vector3} to - World point on the quay apron
 * @param {{width?: number, bridgeSide?: number}} [options]
 * @returns {THREE.Group}
 */
export function buildToyGangway(from, to, {width = 0.95, bridgeSide = 0} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const P = new Parts();
  const hw = width * 0.5;
  const dir = to.clone().sub(from);
  const horiz = Math.hypot(dir.x, dir.z) || 1;
  const ry = Math.atan2(-dir.z, dir.x);
  const len = dir.length();

  // upper platform aligned outboard + horizontal threshold bridge onto ship deck + lower shore pad
  P.add(toyMat('#cfd6ea', {rough: 0.75}), rb(0.98, 0.16, width + 0.08, 0.04), 0.45, 0, 0);
  if (bridgeSide) {
    const bz = bridgeSide * (hw + 0.52);
    P.add(toyMat('#cfd6ea', {rough: 0.75}), rb(0.9, 0.14, 1.06, 0.04), 0.45, 0, bz);
    for (const bx of [0.02, 0.88]) {
      P.rod(M.white, [bx, 0, bridgeSide * hw], [bx, 0, bridgeSide * (hw + 1.02)], 0.036, 8);
      P.rod(M.white, [bx, 0, bridgeSide * (hw + 1.02)], [bx, 1.0, bridgeSide * (hw + 1.02)], 0.038, 8);
      P.rod(M.white, [bx, 1.0, bridgeSide * hw], [bx, 1.0, bridgeSide * (hw + 1.02)], 0.04, 8);
      P.rod(M.white, [bx, 0.52, bridgeSide * hw], [bx, 0.52, bridgeSide * (hw + 1.02)], 0.03, 8);
    }
  }
  P.add(M.ink, rb(0.76, 0.1, width + 0.04, 0.03), horiz, dir.y, 0);

  // sloped stringers, step treads & safety handrails starting after upper platform
  const sx0 = 0.85, sx1 = Math.max(sx0 + 1, horiz - 0.35);
  const steps = Math.max(7, Math.round(len / 0.78));
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const lx = sx0 + t * (sx1 - sx0);
    const ly = t * dir.y;
    P.add(toyMat('#aeb8d4', {rough: 0.7}), rb(0.4, 0.08, width - 0.12, 0.02), lx, ly, 0);
    if (i % 3 === 1) {
      for (const sd of [-1, 1]) P.rod(M.white, [lx, ly, sd * hw], [lx, ly + 1.05, sd * hw], 0.036, 8);
    }
  }
  for (const sd of [-1, 1]) {
    P.bar(toyMat(TOY.blue, {paint: true, rough: 0.5}), [sx0, 0, sd * hw], [sx1, dir.y, sd * hw], 0.1);
    P.rod(M.white, [sx0, 1.05, sd * hw], [sx1, dir.y + 1.05, sd * hw], 0.04, 8);
    P.rod(M.white, [sx0, 0.52, sd * hw], [sx1, dir.y + 0.52, sd * hw], 0.03, 8);
    P.rod(M.white, [sx0, 0, sd * hw], [sx0, 1.05, sd * hw], 0.04, 8);
    P.rod(M.white, [sx1, dir.y, sd * hw], [sx1, dir.y + 1.05, sd * hw], 0.04, 8);
    if (sd !== bridgeSide) P.rod(M.white, [0.0, 1.05, sd * hw], [sx0, 1.05, sd * hw], 0.04, 8);
    if (sd !== bridgeSide) P.rod(M.white, [0.0, 0, sd * hw], [0.0, 1.05, sd * hw], 0.04, 8);
  }
  P.rod(M.white, [0.0, 1.05, -hw], [0.0, 1.05, hw], 0.04, 8);
  P.rod(M.white, [0.0, 0.52, -hw], [0.0, 0.52, hw], 0.03, 8);

  for (const [mat, geo] of P.merged()) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  group.position.copy(from);
  group.rotation.y = ry;
  return group;
}
