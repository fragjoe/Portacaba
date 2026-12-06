// Grab Ship Unloader: wire-rope and forestay meshes, re-laid every frame from the pure solver in kinematics.js.
// Each rope is a fixed set of unit cylinders (one shared cylG geometry, Pilar 3: not tpl) that are moved and
// scaled per frame; nothing is re-allocated while animating. Continuity through each sheave: consecutive
// straight runs meet the sheave at its tangent points and the wrap arc in between is drawn (Aturan Emas 8).
// The forestay is a real 2-point linkage: its knee is re-solved from the boom angle every frame (Aturan 9).
import * as THREE from 'three';
import {toyMat} from '../../../core/style.js';
import {cylG} from '../../../core/parts.js';
import {PAL, GSU_SPEC as S} from './spec.js';
import {trolleyRopeNodes, solveRope, boomHoistRope, forestayPose} from './kinematics.js';

const UP = new THREE.Vector3(0, 1, 0);
const _d = new THREE.Vector3();

/** place a unit-cylinder mesh (height 1 along y) between a and b ({x,y,z}). */
export function setSegment(m, a, b) {
  _d.set(b.x - a.x, b.y - a.y, b.z - a.z);
  const len = _d.length();
  m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  if (len > 1e-6) m.quaternion.setFromUnitVectors(UP, _d.multiplyScalar(1 / len));
  m.scale.set(1, Math.max(len, 1e-4), 1);
}

function makePool(parent, geo, mat, n) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = false;
    parent.add(m);
    list.push(m);
  }
  return list;
}

/**
 * All ropes + forestay for one unloader.
 * @returns {{group: THREE.Group, update: (pose: {theta: number, zT: number, yHead: number}) => object}}
 *   update() re-lays every mesh and returns {trolley: [{id, length, mTail, wrap}], boomHoist: [{payout}],
 *   forestay: {A, K, B, locked}} for sheave/drum spin and for numeric checks.
 */
export function buildRopes(parent, {color = PAL.body, outreach = 32} = {}) {
  const group = new THREE.Group();
  group.name = 'ropes';
  parent.add(group);
  const wire = toyMat(PAL.wire, {metal: 0.35, rough: 0.6});
  const ropeGeo = cylG(0.035, 0.035, 1, 8);
  const stayGeo = cylG(0.1, 0.1, 1, 10);
  const stayMat = toyMat(color, {paint: true, rough: 0.55});

  const pose0 = {theta: 0, zT: S.zHopper, yHead: S.headMax};
  const pools = trolleyRopeNodes(pose0, outreach).map((r) => {
    const n = solveRope(r.nodes).pts.length - 1;
    return makePool(group, ropeGeo, wire, n);
  });
  const hoistPools = [-1, 1].map(() => makePool(group, ropeGeo, wire, 5));
  const stays = [-1, 1].map((sx) => ({sx, links: makePool(group, stayGeo, stayMat, 2)}));
  const knees = [-1, 1].map(() => {
    const k = new THREE.Mesh(cylG(0.16, 0.16, 0.3, 12), stayMat);
    k.rotation.z = Math.PI / 2;
    group.add(k);
    return k;
  });

  const update = ({theta, zT, yHead}) => {
    const trolley = trolleyRopeNodes({theta, zT, yHead}, outreach).map((r, i) => {
      const sol = solveRope(r.nodes);
      const pool = pools[i];
      for (let j = 0; j < pool.length; j++) setSegment(pool[j], sol.pts[j], sol.pts[j + 1]);
      return {id: r.id, group: r.group, length: sol.length, mTail: sol.mTail, wrap: sol.wrap, pts: sol.pts};
    });
    const boomHoist = [-1, 1].map((sx, i) => {
      const bh = boomHoistRope(theta, sx);
      const pool = hoistPools[i];
      setSegment(pool[0], bh.lead[0], bh.lead[1]);
      bh.falls.forEach((f, j) => setSegment(pool[j + 1], f[0], f[1]));
      return bh;
    });
    const fs = forestayPose(theta);
    stays.forEach(({sx, links}, i) => {
      const x = sx * S.forestayX;
      const A = {x, y: fs.A.y, z: fs.A.z}, K = {x, y: fs.K.y, z: fs.K.z}, B = {x, y: fs.B.y, z: fs.B.z};
      setSegment(links[0], A, K);
      setSegment(links[1], K, B);
      knees[i].position.set(x, K.y, K.z);
    });
    return {trolley, boomHoist, forestay: fs};
  };

  return {group, update};
}
