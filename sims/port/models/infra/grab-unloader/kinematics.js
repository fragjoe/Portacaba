// Grab Ship Unloader: pure kinematics (no THREE), shared by the builder and by numeric checks run under node.
// - rope solver: directed tangents between oriented sheaves (Aturan Emas 8), with the wrap arcs subdivided,
//   distance-to-tail per sheave (for sheave/drum spin) and total payout per rope;
// - the 4 trolley ropes, the 2 boom-hoist ropes (4 falls each) and the 2-link forestay for a pose
//   {theta, zT, yHead}; everything is recomputed per frame (Aturan Emas 9), none of it is a rigid child;
// - the interlocks I1-I7 of spec.md Pilar 4.8 as one pure function, blockReason(state, action, value).
// Orientation convention in the (z, y) plane: s = +1 counter-clockwise, s = -1 clockwise (z right, y up), seen
// in the direction the rope travels from the drum to the grab.
import {GSU_SPEC as S, boomPoint, forestayKnee, clamp} from './spec.js';

const TAU = Math.PI * 2;
export const ARC_N = 5; // sub-segments per wrap arc (constant, so the mesh count never changes)
export const EPS = 1e-3;

/** directed tangent from circle1 (c1, r1, orientation s1) to circle2 (c2, r2, s2); r2 = 0 for a point. */
export function ropeTangent(c1, r1, s1, c2, r2, s2) {
  const Dz = c2.z - c1.z, Dy = c2.y - c1.y;
  const L = Math.hypot(Dz, Dy) || 1e-9;
  const dz = Dz / L, dy = Dy / L;
  const kk = clamp((r2 * s2 - r1 * s1) / L, -1, 1);
  const a = Math.sqrt(1 - kk * kk), b = -kk;
  const uz = a * dz - b * dy, uy = a * dy + b * dz; // u = a d + b rot90(d)
  const wz = uy, wy = -uz; // w = rot-90(u); the contact normal of circle i is s_i w
  return {
    p1: {z: c1.z + r1 * s1 * wz, y: c1.y + r1 * s1 * wy},
    p2: {z: c2.z + r2 * s2 * wz, y: c2.y + r2 * s2 * wy},
  };
}

/**
 * Solve one rope: nodes[0] = drum, nodes[1..n-2] = sheaves, nodes[n-1] = the tail point (r = 0).
 * node = {c: {z, y}, r, s, x, xOut?}. Returns {pts: [{x,y,z}] polyline (fixed count), mTail: distance from each
 * node's contact (arc middle) to the tail, wrap: arc angle per node, length: drum departure -> tail}.
 */
export function solveRope(nodes) {
  const n = nodes.length;
  const tin = new Array(n), tout = new Array(n);
  for (let i = 0; i + 1 < n; i++) {
    const A = nodes[i], B = nodes[i + 1];
    const t = ropeTangent(A.c, A.r, A.s, B.c, B.r, B.s || 1);
    tout[i] = t.p1;
    tin[i + 1] = t.p2;
  }
  const xo = (nd) => (nd.xOut ?? nd.x);
  const pts = [{x: xo(nodes[0]), y: tout[0].y, z: tout[0].z}];
  const wrap = new Array(n).fill(0);
  const arcLen = new Array(n).fill(0);
  const firstPt = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const nd = nodes[i];
    const aIn = Math.atan2(tin[i].y - nd.c.y, tin[i].z - nd.c.z);
    const aOut = Math.atan2(tout[i].y - nd.c.y, tout[i].z - nd.c.z);
    let d = (((nd.s > 0 ? aOut - aIn : aIn - aOut) % TAU) + TAU) % TAU;
    if (d > TAU - 0.05) d = 0; // numerically negative wrap = straight run past the sheave
    wrap[i] = d;
    arcLen[i] = d * nd.r;
    firstPt[i] = pts.length;
    for (let j = 0; j <= ARC_N; j++) {
      const f = j / ARC_N;
      const a = aIn + nd.s * d * f;
      pts.push({x: nd.x + (xo(nd) - nd.x) * f, y: nd.c.y + nd.r * Math.sin(a), z: nd.c.z + nd.r * Math.cos(a)});
    }
  }
  const tail = nodes[n - 1];
  pts.push({x: tail.x, y: tail.c.y, z: tail.c.z});
  // distance to tail along the polyline, then per node at its arc middle
  const toTail = new Array(pts.length).fill(0);
  for (let i = pts.length - 2; i >= 0; i--) {
    const a = pts[i], b = pts[i + 1];
    toTail[i] = toTail[i + 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  }
  const mTail = nodes.map((_, i) => (i === 0 ? toTail[0] : i === n - 1 ? 0 : toTail[firstPt[i]] - arcLen[i] / 2));
  return {pts, mTail, wrap, length: toTail[0]};
}

/** world (z, y) of the boom-mounted sheaves and lugs for boom angle theta (rad). */
export function boomFrame(theta, outreach = 32) {
  const g = S.sheave.guF;
  return {
    gu: boomPoint(g.s, g.o, theta),
    tip: boomPoint(outreach + 3.0, S.sheave.tipO, theta),
    lug: boomPoint(S.forestayS, S.forestayO, theta),
  };
}

/** node lists of the 4 trolley ropes (order: F-hoist x<0, F-close x>0, R-hoist x<0, R-close x>0). */
export function trolleyRopeNodes({theta, zT, yHead}, outreach = 32) {
  const sh = S.sheave, X = S.ropeX;
  const bf = boomFrame(theta, outreach);
  const out = [];
  const lugXZ = 0.65 * S.grabScale; // matches addAdapterPlate corner lugs in mhc-attachments.js
  const lugY = yHead + 0.05 * S.grabScale;
  for (const sx of [-1, 1]) {
    out.push({id: sx < 0 ? 'fHoist' : 'fClose', group: 'F', sx, nodes: [
      {c: {z: sh.drum.zF, y: sh.drum.y}, r: sh.drum.r, s: -1, x: sx * X.Ffwd},
      {c: {z: sh.deflectorF.z, y: sh.deflectorF.y}, r: sh.deflectorF.r, s: -1, x: sx * X.Ffwd},
      {c: bf.gu, r: sh.guF.r, s: -1, x: sx * X.Ffwd},
      {c: bf.tip, r: sh.boomTip.r, s: 1, x: sx * X.Ffwd, xOut: sx * X.Fret},
      {c: {z: zT - 0.9, y: sh.trolley.y}, r: sh.trolley.r, s: -1, x: sx * X.Fret},
      {c: {z: zT - lugXZ, y: lugY}, r: 0, s: 1, x: sx * lugXZ},
    ]});
  }
  for (const sx of [-1, 1]) {
    out.push({id: sx < 0 ? 'rHoist' : 'rClose', group: 'R', sx, nodes: [
      {c: {z: sh.drum.zR, y: sh.drum.y}, r: sh.drum.r, s: -1, x: sx * X.R},
      {c: {z: sh.deflectorR.z, y: sh.deflectorR.y}, r: sh.deflectorR.r, s: -1, x: sx * X.R},
      {c: {z: zT + 0.9, y: sh.trolley.y}, r: sh.trolley.r, s: 1, x: sx * X.R},
      {c: {z: zT + lugXZ, y: lugY}, r: 0, s: 1, x: sx * lugXZ},
    ]});
  }
  return out;
}

const APEX = {z: S.apex.z, y: S.apex.y};
const FALL_DX = [-0.18, 0.06, -0.06, 0.18]; // 4-part reeving: falls 1,2 on one side of the sheaves, 3,4 on the other

/**
 * The boom-hoist rope of one side (x = sx * boomHoistX): drum lead -> apex sheave, then 4 falls apex <-> block.
 * Returns {lead: [p, p], falls: [[p, p] x 4], payout}.
 */
export function boomHoistRope(theta, sx) {
  const r = S.sheave.apex.r, x0 = sx * S.boomHoistX;
  const blk = boomFrame(theta).lug;
  const drum = {z: S.sheave.drum.zBoom, y: S.sheave.drum.y};
  const lead = ropeTangent(drum, S.sheave.drum.r, 1, APEX, r, 1);
  const sideA = ropeTangent(APEX, r, 1, blk, r, 1);
  const sideB = ropeTangent(APEX, r, -1, blk, r, -1);
  const P = (p, dx) => ({x: x0 + dx, y: p.y, z: p.z});
  const falls = FALL_DX.map((dx, i) => {
    const t = i % 2 === 0 ? sideA : sideB;
    return [P(t.p1, dx), P(t.p2, dx)];
  });
  const fallLen = Math.hypot(sideA.p2.z - sideA.p1.z, sideA.p2.y - sideA.p1.y);
  const leadLen = Math.hypot(lead.p2.z - lead.p1.z, lead.p2.y - lead.p1.y);
  return {lead: [P(lead.p1, 0), P(lead.p2, 0)], falls, payout: leadLen + 4 * fallLen, fallLen};
}

/** forestay link length (locked straight at theta = 0), and the knee for any theta (upper side, spec.md 4.2). */
export const FORESTAY_L = (() => {
  const B = boomFrame(0).lug;
  return Math.hypot(B.z - APEX.z, B.y - APEX.y) / 2;
})();
export const FORESTAY_SIDE = -1; // forestayKnee side whose knee rises away from the boom (checked numerically)
export function forestayPose(theta) {
  const B = boomFrame(theta).lug;
  const K = forestayKnee(APEX, B, FORESTAY_L, FORESTAY_L, FORESTAY_SIDE);
  const ab = Math.hypot(B.z - APEX.z, B.y - APEX.y);
  return {A: APEX, K, B, locked: ab >= 2 * FORESTAY_L - EPS};
}

const inHopper = (z) => z >= S.hopperZone[0] - EPS && z <= S.hopperZone[1] + EPS;

/** the lowest head height allowed with the trolley at zT (I2, plus [EST] quay/structure guard). */
export function headFloor(zT) {
  if (zT <= S.zOverShip + EPS) return S.headMin; // over the hold
  return inHopper(zT) ? S.headHopperMin : S.headTravelMin;
}

/**
 * Interlocks I1-I7 (spec.md Pilar 4.8). st = {zT, yHead, open, boomT, pinT, clampT, wind}; returns null when the
 * action is allowed, or a short reason tagged with the interlock id. A value equal to the current one is always
 * allowed (no motion). wind: 0 calm, 1 warning speed, 2 shutdown speed (29 CFR 1917.45(g)(3)-(4)).
 */
export function blockReason(st, action, v) {
  const boomUp = st.boomT > EPS;
  switch (action) {
    case 'trolley': {
      if (Math.abs(v - st.zT) < 1e-6) return null;
      if (boomUp) return 'I3: trolley is locked at the raise-park while the boom is up';
      const theta0 = st.boomT <= EPS && forestayPose(0).locked;
      if ((v < S.zGirderWS || st.zT < S.zGirderWS) && !theta0) return 'I1: boom must be down and forestay locked';
      const need = inHopper(v) && inHopper(st.zT) ? S.headHopperMin : S.headTravelMin;
      if (st.yHead < need - EPS) return `I2: grab head must be >= ${need} to travel`;
      if (st.wind >= 2 && Math.abs(v - S.zRaisePark) > Math.abs(st.zT - S.zRaisePark)) return 'I5: shutdown, trolley only toward raise-park';
      return null;
    }
    case 'hoist': {
      if (Math.abs(v - st.yHead) < 1e-6) return null;
      if (boomUp) return 'I3: head is held at headMax while the boom is up';
      if (v < st.yHead && v < headFloor(st.zT) - EPS) return `I2: head floor here is ${headFloor(st.zT)}`;
      if (st.wind >= 2 && v < st.yHead) return 'I5: shutdown, hoist up only';
      return null;
    }
    case 'grab': {
      if (v <= st.open + 1e-6) return null; // closing is always allowed
      if (st.wind >= 2) return 'I5: shutdown, no grab opening';
      if (boomUp && v > 0.3 + EPS) return 'I3: grab stays closed (<= 0.3) while the boom is up';
      const atHopper = Math.abs(st.zT - S.zHopper) < 0.05 && st.yHead >= S.headHopperMin - EPS;
      const inHold = st.zT <= S.zOverShip + EPS && st.yHead <= S.headCoaming + EPS;
      if (!atHopper && !inHold) return 'I7: grab opens only right over the hopper (or down in the hold)';
      return null;
    }
    case 'boom': {
      if (Math.abs(v - st.boomT) < 1e-6) return null;
      if (v > st.boomT) {
        if (Math.abs(st.zT - S.zRaisePark) > 0.05) return 'I3: trolley must be at the raise-park';
        if (Math.abs(st.yHead - S.headMax) > 0.05) return 'I3: grab must be fully hoisted';
        if (st.open > 0.3 + EPS) return 'I3: grab must be closed (<= 0.3)';
        return null;
      }
      if (st.wind >= 2) return 'I5: shutdown, boom stays clear of the ship';
      if (st.pinT > EPS) return 'I5/I6: withdraw the storm pins before lowering the boom';
      return null;
    }
    case 'travel': {
      if (Math.abs(v) < 1e-9) return null;
      if (st.wind >= 1) return 'I5: wind warning, gantry travel stopped';
      if (st.pinT > EPS) return 'I6: storm pins engaged';
      if (st.clampT > EPS) return 'I4/I6: rail clamps applied';
      if (st.boomT < 1 - EPS) return 'I4: boom must be raised (stowed) before gantry travel [EST assumption]';
      return null;
    }
    case 'railClamps': {
      if (Math.abs(v - st.clampT) < 1e-6) return null;
      if (v < st.clampT && st.wind >= 1) return 'I5: wind warning, clamps stay applied';
      return null;
    }
    case 'stormPins': {
      if (Math.abs(v - st.pinT) < 1e-6) return null;
      if (v > st.pinT) {
        if (st.clampT < 1 - EPS) return 'I6: apply rail clamps (crane stopped) before the storm pins';
        if (st.boomT < 1 - EPS) return 'I5: boom must be clear of the ship before securing';
        return null;
      }
      if (st.wind >= 2) return 'I5: shutdown, storm pins stay engaged';
      return null;
    }
    default:
      return null;
  }
}
