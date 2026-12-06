/**
 * Grain tipper: rigid 8x4 tipper for bulk wheat. Scania P 410 B8x4HZ chassis with a CP14 day cab (no canopy), a steel body with
 * vertical sides, a flat floor and a headboard leaning forward 20 deg, a Hyva FE A169-4 front-end cylinder (4 stages, 4.32 m
 * stroke) and a Hyva slideKAP sliding tarp. 8.64 x 2.55 (2.90 over the mirrors) x 3.51 m; wheelbase 4.30 (axle 1 to axle 3);
 * the body tips 0-49 deg about a rear pivot. Origin on the ground midway between axles 1 and 4, nose +x, right side +z.
 * Static parts live in parts.js (one tpl each); the body, tailgate, tarp bows, roll cover, cylinder stages, wheels and the
 * steered axle 1-2 hubs are separate groups pivoted as in the spec (.claude/work/truk-gandum-curah/spec.md section 3.2).
 * Kinematics (phase 3.4): the cylinder is re-aimed B -> T every pose with per-stage extension (stage overlap >= 0.42 m, ratio
 * 1.72 per joint); the rear roll cover sits on the rails (not at the arch apex, see below). The 24 s bench cycle is
 * animateGrainTipper in port-bench/catalog/trucks.js.
 * @scale real
 * @reference Scania P 410 B8x4HZ (presales DE: WB 4300, frame overhang 2470); G440 XT 8x4 sheet (axle pattern, sibling);
 *   Hyva FE A169-4-04320 (4 stages, 4320 mm); Hyva slideKAP (bows 300-600 mm). Many numbers are derived ([T] in the spec):
 *   axle spacing 2.31, track, cab position, closed cylinder 1.72, pivots, headboard 20 deg, steer 32 deg; confidence low.
 * // human: cab steps rise 2*HUMAN.RISE (0.36) to an 8*RISE (1.44) floor and the door is 1.36 m: an off-road truck cab is entered
 * //   by climbing and sitting (Scania P inside height 1.5 m); seated eye at floor + 0.70 H.
 * @param {{cab?: string, accent?: string, body?: string, tarp?: string, bowHeight?: 0.3|0.4|0.5|0.6, drive?: 'rhd'|'lhd', cargo?: boolean}} [options]
 * @returns {{group: THREE.Group, length: number, width: number, height: number, wheelbase: number, SPEC: object, anchors: object,
 *   lamps: object, roll: Function, setSteer: Function, setPTO: Function, setTarp: Function, setTip: Function, state: Function}}
 */
import * as THREE from 'three';
import {tpl, ramStrokeCheck} from '../../../core/parts.js';
import {GRAIN_TIPPER_SPEC as S, PAL, chassisParts, wheelParts, bedParts, tailgateParts, bowParts, panelParts, rollParts, clothParts, cylParts} from './parts.js';

export {GRAIN_TIPPER_SPEC, PAL as GRAIN_TIPPER_PAL} from './parts.js';

const D2R = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const sstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const K = 'port-grain-tipper';
let strokeChecked = false;

const obj = (parent, x, y, z) => {
  const o = new THREE.Object3D();
  o.position.set(x, y, z);
  parent.add(o);
  return o;
};
const lampMesh = (parent, geo, color, x, y, z) => {
  const mat = new THREE.MeshStandardMaterial({color, roughness: 0.4, emissive: color, emissiveIntensity: 0.05});
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
};

export function buildToyGrainTipper({cab = PAL.cab, accent = PAL.accent, body = PAL.body, tarp = PAL.tarp, bowHeight = 0.4, drive = 'rhd', cargo = true} = {}) {
  const bh = [0.3, 0.4, 0.5, 0.6].includes(bowHeight) ? bowHeight : 0.4;
  const dr = drive === 'lhd' ? 'lhd' : 'rhd';
  const A = S.axles;
  const R = S.tyreR;
  if (!strokeChecked) {
    strokeChecked = true; // per stage joint, not the whole 4-stage ram (spec 4.1)
    ramStrokeCheck('grain-tipper stage', {Lmin: 1.5, Lmax: 2.58, barrel: 1.5, rod: 1.5});
  }
  const group = new THREE.Group();
  tpl(`${K}-chassis|${dr}|${cab}|${accent}`, (P) => chassisParts(P, {drive: dr, cab, accent}), group);

  // ---- wheels: axles 1-2 steer (hub group), axles 3-4 twin tyres fixed
  const wheels = [];
  const steers = [];
  [[A.a1, S.aSteer[0]], [A.a2, S.aSteer[1]]].forEach(([x, a]) => {
    for (const side of [-1, 1]) {
      const g = new THREE.Group();
      g.position.set(x, R, side * S.trackF);
      group.add(g);
      const w = new THREE.Group();
      g.add(w);
      tpl(`${K}-wheel|single`, (P) => wheelParts(P, false), w);
      wheels.push(w);
      steers.push({g, a, z: side * S.trackF});
    }
  });
  for (const x of [A.a3, A.a4]) {
    for (const side of [-1, 1]) {
      const w = new THREE.Group();
      w.position.set(x, R, side * S.trackR);
      group.add(w);
      tpl(`${K}-wheel|dual`, (P) => wheelParts(P, true), w);
      wheels.push(w);
    }
  }

  // ---- body (pivot at the rear hinge) with the tailgate, the sliding tarp and the roll cover
  const bed = new THREE.Group();
  bed.position.set(S.pivot.x, S.pivot.y, 0);
  group.add(bed);
  tpl(`${K}-bed|${body}|${bh}|${tarp}|${cargo}`, (P) => bedParts(P, {body, bowHeight: bh, tarp, cargo}), bed);
  const tailgate = new THREE.Group();
  tailgate.position.set(S.gate.x, S.gate.y, 0);
  bed.add(tailgate);
  tpl(`${K}-tailgate|${body}`, (P) => tailgateParts(P, {body}), tailgate);

  const bows = [];
  const panels = [];
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Group();
    b.position.set(S.bowX0 - i * S.bowPitch, S.bowY, 0);
    bed.add(b);
    tpl(`${K}-bow|${bh}|${tarp}`, (P) => bowParts(P, {bowHeight: bh, tarp}), b);
    bows.push(b);
  }
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Group();
    p.position.set(S.bowX0 - (i + 1) * S.bowPitch, S.bowY, 0);
    p.scale.x = S.bowPitch;
    bed.add(p);
    tpl(`${K}-tarp-panel|${bh}|${tarp}`, (P) => panelParts(P, {bowHeight: bh, tarp}), p);
    panels.push(p);
  }
  // Rear roll cover: the spring roller lies on the rails behind bow 5 and the cloth rises from its front tangent to just under
  // the arch. Deviation from spec 3.2/4.6 (roller at the arch apex): a straight 2 m roller at the apex sticks 0.18-0.26 m
  // out above the arch near its ends (arch only 0.14 m high at z +-1.0), so it was moved down for clearance.
  const rollCover = new THREE.Group();
  rollCover.position.set(-S.rollR - 0.035, S.rollR, 0); // roller centre, bow-local: 0.01 behind the bow bar, resting on the rail
  bows[5].add(rollCover);
  const rol = new THREE.Group();
  rollCover.add(rol);
  tpl(`${K}-rollcover-rol|${bh}`, (P) => rollParts(P, {bowHeight: bh}), rol);
  const cloth = new THREE.Group();
  cloth.position.x = S.rollR; // front tangent of the roller: the cloth leaves here (golden rule 8)
  rollCover.add(cloth);
  tpl(`${K}-rollcover-cloth|${bh}|${tarp}`, (P) => clothParts(P, {bowHeight: bh, tarp}), cloth);
  const clothH = bh - S.rollR - 0.004; // cloth height at the apex = length wound onto the roller when fully rolled

  // ---- front-end cylinder: a two-point linkage in the root (never a child of the body); stage 0 is the barrel
  const cylinder = new THREE.Group();
  cylinder.position.set(S.B.x, S.B.y, 0);
  group.add(cylinder);
  const stages = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    cylinder.add(g);
    tpl(`${K}-cyl|${i}`, (P) => cylParts(P, i), g);
    stages.push(g);
  }

  // ---- anchors and lamps
  const eyeZ = dr === 'rhd' ? 0.55 : -0.55;
  const anchors = {
    eye: obj(group, 3.425, 2.67, eyeZ),
    workCam: obj(group, 2.3, 3.05, 0),
    loadTop: obj(bed, 2.735, 1.78, 0),
    discharge: obj(bed, -0.08, 0.18, 0),
    tLocal: obj(bed, S.T.x, S.T.y, 0),
    contacts: [],
  };
  anchors.workCam.rotation.y = Math.PI; // anchors look along their local +x; this one looks back at the body
  for (const x of [A.a1, A.a2]) for (const s of [-1, 1]) anchors.contacts.push(obj(group, x, 0, s * S.trackF));
  for (const x of [A.a3, A.a4]) for (const s of [-1, 1]) anchors.contacts.push(obj(group, x, 0, s * S.trackR));
  const lampGeo = new THREE.BoxGeometry(0.08, 0.06, 0.12);
  const lamps = {
    bodyUp: lampMesh(group, lampGeo, PAL.amber, 2.3, 2.9, 0.9),
    beacon: lampMesh(group, new THREE.CylinderGeometry(0.1, 0.12, 0.14, 14), PAL.amber, 3.4, 3.07, 0),
    tailLock: lampMesh(group, lampGeo, '#5fd16a', -3.93, 0.88, 0.9),
  };
  const lampOn = (l, on, color) => {
    if (color) {
      l.material.color.set(color);
      l.material.emissive.set(color);
    }
    l.material.emissiveIntensity = on ? 1 : 0.05;
  };

  // ---- pose state and the simple pose functions (interlocks marked as derived are not OEM)
  let theta = 0;
  let tarpK = 0;
  let pto = false;
  let steerA = 0;
  let cylL = 0;
  const d = new THREE.Vector3();
  const ext = [0, 0, 0, 0, 0]; // extension of stage k out of stage k-1 (k = 1..4)

  /** the body pose: bed angle, tailgate (locked below 3 deg, then hangs plumb plus up to 25 deg of grain push), and the
   *  cylinder as a two-point linkage recomputed from the body's lug T and the chassis pin B (golden rule 9) */
  const applyBed = () => {
    bed.rotation.z = theta;
    const gravity = theta * sstep(3 * D2R, 6 * D2R, theta); // 3 deg unlock is [B] Meiller analog, smoothed over 3-6 deg
    const flow = 25 * D2R * sstep(20 * D2R, 40 * D2R, theta);
    tailgate.rotation.z = -(gravity + flow);
    // T = bed.localToWorld(tLocal) expressed in the root frame (the cylinder's parent), so the truck can be placed anywhere
    bed.updateMatrix();
    d.copy(anchors.tLocal.position).applyMatrix4(bed.matrix);
    d.x -= S.B.x;
    d.y -= S.B.y;
    cylL = d.length();
    cylinder.quaternion.setFromUnitVectors(UP, d.normalize());
    // single acting: the largest stage runs out first; e_k = clamp(dL - (k-1) * 1.08, 0, 1.08) (spec 4.1)
    const dL = clamp(cylL - S.cylClosed, 0, 4 * S.stageStroke);
    let acc = 0;
    for (let k = 1; k <= 4; k++) {
      ext[k] = clamp(dL - (k - 1) * S.stageStroke, 0, S.stageStroke);
      acc += ext[k];
      stages[k].position.y = acc;
    }
    lampOn(lamps.bodyUp, theta > 0.5 * D2R);
    lampOn(lamps.tailLock, true, theta < 3 * D2R ? '#5fd16a' : PAL.amber);
  };

  const applyTarp = () => {
    const rolled = clamp(tarpK / 0.15, 0, 1);
    cloth.scale.y = Math.max(1 - rolled, 1e-4);
    cloth.visible = rolled < 0.999;
    rol.rotation.z = -(rolled * clothH) / S.rollR; // the roller turns by the wound length / radius (golden rule 8)
    const u = clamp((tarpK - 0.15) / 0.85, 0, 1);
    const xs = bows.map((_, i) => (i === 0 ? S.bowX0 : lerp(S.bowX0 - i * S.bowPitch, S.bowX0 - i * S.bowPitchOpen, u)));
    bows.forEach((b, i) => {
      b.position.x = xs[i];
    });
    panels.forEach((p, i) => {
      p.position.x = xs[i + 1];
      p.scale.x = xs[i] - xs[i + 1];
    });
  };

  /** steer axles 1-2 together (Ackermann about the bogie centre, spec 4.5); delta in radians at the middle of axle 1.
   *  [T] + = left (rotation.y > 0 turns the nose to -z), clamped to 32 deg: inner/outer axle 1 35.6/29.0, axle 2 23.4/18.5 */
  const setSteer = (delta) => {
    steerA = clamp(delta, -S.steerMax, S.steerMax);
    const s = steerA < 0 ? -1 : 1;
    const ad = Math.abs(steerA);
    const Zc = ad < 1e-6 ? 0 : -S.aSteer[0] / Math.tan(ad);
    for (const st of steers) st.g.rotation.y = ad < 1e-6 ? 0 : s * Math.atan2(st.a, s * st.z - Zc);
  };
  /** PTO engages only with the clutch released and the truck parked (Scania EG653P is clutch dependent); it cannot drop while the body is raised */
  const setPTO = (on, {clutchReleased = false, parked = false} = {}) => {
    if (on) {
      if (!(clutchReleased && parked)) return false;
      pto = true;
    } else {
      // [T] interlock derived, not OEM: the pump must stay engaged until the body is down (setTip needs the PTO, so dropping
      // it with the body raised would leave the body stuck up); consistent with spec 6, which only gates setTip on the PTO
      if (theta > 0.5 * D2R) return false;
      pto = false;
    }
    lampOn(lamps.beacon, pto);
    return true;
  };
  /** open (1) / close (0) the tarp: roll cover first, then bows 1-5 slide to the front; refused while the body is raised (derived, not OEM) */
  const setTarp = (k) => {
    const kk = clamp(k, 0, 1);
    if (kk < 1 && theta > 0.01 * D2R) return false; // interlock derived, not OEM
    tarpK = kk;
    applyTarp();
    return true;
  };
  /** tip the body, k 0..1 -> 0..49 deg; needs the PTO on and the tarp open (derived, not OEM), otherwise the body stays down */
  const setTip = (k) => {
    if (!pto) return false;
    theta = (tarpK < 0.98 ? 0 : clamp(k, 0, 1)) * S.tipMax; // interlock derived, not OEM
    applyBed();
    return true;
  };
  /** roll the wheels by d metres; ignored while the body is raised or the PTO is on */
  const roll = (dist) => {
    if (theta > 0.5 * D2R || pto) return;
    for (const w of wheels) w.rotation.z -= dist / R;
  };
  const state = () => ({
    tip: theta / S.tipMax,
    tipDeg: theta / D2R,
    tarp: tarpK,
    pto,
    steer: steerA,
    cylinderLength: cylL,
    stageExt: ext.slice(1),
    gateDeg: -tailgate.rotation.z / D2R,
    gateLocked: theta < 3 * D2R,
  });

  applyBed();
  applyTarp();
  return {group, length: S.length, width: S.width, height: S.height, wheelbase: S.wheelbase, SPEC: S, anchors, lamps, bed, tailgate, cylinder, stages, roll, setSteer, setPTO, setTarp, setTip, state};
}
