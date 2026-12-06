// buildToyQuayCrane: the STS crane builder (frame, boom, trolley, spreader, ropes, cameras).

import {toyMat} from '../../../core/style.js';
import * as THREE from 'three';
import {mats, tpl, part, cylG, rb} from '../../../core/parts.js';
import {buildToySTSSpreader} from '../sts-spreader.js';
import {PAL, QC} from './spec.js';
import {addCatwalk, addHandrailRun, addSheave} from './fittings.js';
import {buildQuayCraneFrame} from './frame.js';

const paint = (c, r = 0.54) => toyMat(c, {paint: true, rough: r});
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const PI = Math.PI;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);


/**
 * ZPMC-style Box-Girder Ship-to-Shore (STS) Quay Crane (Post-Panamax, 65 t twin-lift class).
 * @scale real (H = 1.75 m; HUMAN in core/scale.js)
 * @reference ZPMC 65t-50m Post-Panamax Box-Girder STS General Arrangement
 *
 * Dimensions: box-section legs at x +-9 m, rails at z +-railGauge/2 (default 20 m, supports 30.48 m),
 * outreach -56 m (-Z), backreach +24 m (+Z), girder y = 22.6 + lift, A-frame apex y = 36 + lift.
 * Origin at ground/rail top (y = 0) at crane centre, boom extending toward -Z.
 * Returns {group, setTrolley(z), setHoist(y), setBoom(k), head, tip, cabCam, workCam}.
 */
function buildToyQuayCrane({number = '02', lift = 0, railGauge = QC.rail * 2} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const {outreach, back, legX} = QC;
  const rail = railGauge * 0.5;
  const top = QC.top + lift;
  const gird = QC.gird + lift;
  const apex = QC.apex + lift;

  const white = paint(PAL.body, 0.54);
  const blue = paint(PAL.livery, 0.5);
  const deep = paint(PAL.navy, 0.54);
  const steel = toyMat(PAL.steel, {rough: 0.65, metal: 0.35});
  const dark = toyMat(PAL.dark, {rough: 0.68, metal: 0.3});
  const safety = paint(PAL.safety, 0.5);
  const beacon = paint(PAL.beacon, 0.48);

  const legTopX = legX - 0.8;
  const mhZ0 = back - 11.2;
  const mhZ1 = back - 0.6;
  const balcZ0 = mhZ0 - 1.5;
  const apexZ = -rail + 1.6;

  tpl(`qc-v3|${number}|${lift}|${railGauge}`, (P) => {
    // 1. Undercarriage: multi-tier equalizer bogies (4 wheels per corner = 16 wheels), sill beams, storm clamps, bumpers
    buildQuayCraneFrame({gird, top, P, white, legTopX, rail, back, steel, safety, balcZ0, mhZ0, dark, mhZ1, blue, M, deep, number, apex, apexZ, legX, beacon, lift});
  }, group);

  // 7. Outreach boom (hinged at top/front of waterside girder y = gird + 0.55, z = -rail - 0.2)
  const boom = new THREE.Group();
  boom.position.set(0, gird + 0.55, -rail - 0.2);
  group.add(boom);
  const Lout = -outreach - rail - 0.2;
  tpl(`qc-v4-boom|${railGauge}`, (P) => {
    // Tapered box-girder profile in YZ: flat horizontal bottom (y = -2.55) for level trolley rail,
    // top flange tapering from y = +0.65 at hinge (z = -0.35) down to y = +0.05 at boom tip (z = -Lout).
    const sBoom = new THREE.Shape();
    sBoom.moveTo(-0.35, -2.55);
    sBoom.lineTo(-Lout, -2.55);
    sBoom.lineTo(-Lout, 0.05);
    sBoom.lineTo(-0.35, 0.65);
    sBoom.closePath();
    const gGirder = new THREE.ExtrudeGeometry(sBoom, {depth: 1.0, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2});
    gGirder.translate(0, 0, -0.5);
    gGirder.rotateY(-PI / 2);

    for (const s of [-1, 1]) {
      P.add(white, gGirder, s * 2.6, 0, 0);
      // Inner trolley rail along bottom flange + yellow/black end-stop bumper at boom tip
      P.ext(steel, s * 2.02 - 0.08, s * 2.02 + 0.08, -2.55, -2.38, -Lout + 0.6, -0.4, 0.02);
      P.ext(safety, s * 2.02 - 0.16, s * 2.02 + 0.16, -2.55, -1.95, -Lout + 0.5, -Lout + 0.95, 0.03);
      // Outer catwalk + handrails + end rail
      addCatwalk(P, steel, safety, s * 2.6 + (s < 0 ? -1.85 : 0.6), s * 2.6 + (s < 0 ? -0.6 : 1.85), 0.05, -Lout + 0.8, -0.45, s);
      addHandrailRun(P, safety, s * 2.6 + (s < 0 ? -1.78 : 0.66), -Lout + 0.85, s * 2.6 + (s < 0 ? -0.66 : 1.78), -Lout + 0.85, 0.05);
    }
    // Cross-diaphragms + diagonal plan bracing along top of boom
    let prevZ = -3.5;
    for (let z = -3.5; z > -Lout + 1; z -= 5.2) {
      P.ext(white, -2.02, 2.02, -0.55, -0.05, z - 0.28, z + 0.28, 0.06);
      if (z < prevZ) {
        const sDiag = Math.round(Math.abs(z) / 5.2) % 2 ? 1 : -1;
        P.bar(white, [sDiag * 1.95, -0.3, prevZ], [-sDiag * 1.95, -0.3, z], 0.16);
      }
      prevZ = z;
    }
    P.ext(blue, -3.3, 3.3, -2.7, 0.22, -Lout - 0.75, -Lout + 0.45, 0.18);
    for (const s of [-1, 1]) {
      addSheave(P, steel, dark, s * 2.4, 0.25, -Lout + 0.15, 0.48, 0.28);
    }
    P.beacon(0, 0.3, -Lout - 0.1, 0.2);
  }, boom);

  // Wire-rope forestays & boom-hoist luffing ropes (clean straight wire ropes retracting over apex sheaves)
  const forestays = [-1, 1].map(() => part(cylG(0.085, 0.085, 1, 8), deep, group));
  const boomHoists = [-1, 1].map(() => part(cylG(0.055, 0.055, 1, 6), M.ink, group));

  // 8. Under-slung trolley fitting strictly between girders (x = -1.96..+1.96) + rail bogie outriggers
  const trolley = new THREE.Group();
  trolley.position.y = gird;
  group.add(trolley);
  tpl('qc-v3-trolley', (P) => {
    // Central trolley frame between the two box girders (no girder intersection!)
    P.ext(white, -1.96, 1.96, -1.35, -0.25, -2.4, 2.4, 0.18);
    // Outrigger wheel bogies riding under/inside the girder lower flange
    for (const s of [-1, 1]) {
      P.ext(steel, s * 2.35 - 0.35, s * 2.35 + 0.35, -2.45, -1.45, -2.0, 2.0, 0.08);
      for (const wz of [-1.45, 1.45]) P.cyl(M.ink, 0.32, 0.32, 0.34, s * 2.35, -1.95, wz, 'x', 14);
      for (const sz of [-0.95, 0.95]) addSheave(P, steel, dark, s * 1.45, -1.65, sz, 0.34, 0.2);
    }
    // Sloped panoramic operator cab (ExtrudeGeometry in YZ with forward roof sun-visor) + fenced landing + mini AC
    const sCab = new THREE.Shape();
    sCab.moveTo(-2.72, -1.35);
    sCab.lineTo(0.45, -1.35);
    sCab.lineTo(0.45, -3.75);
    sCab.lineTo(-2.1, -3.75);
    sCab.lineTo(-2.72, -1.75);
    sCab.closePath();
    const gCab = new THREE.ExtrudeGeometry(sCab, {depth: 2.35, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 2});
    gCab.translate(0, 0, -1.175);
    gCab.rotateY(-PI / 2);
    P.add(blue, gCab, -0.6, 0, 0);
    // Cab access landing with safety handrail + rear mini AC unit
    P.ext(steel, 0.65, 1.5, -3.0, -1.35, -1.6, 0.45, 0.06);
    addHandrailRun(P, safety, 1.44, -1.55, 1.44, 0.4, -1.35);
    P.ext(steel, -1.15, -0.05, -2.55, -1.85, 0.48, 0.92, 0.05);
    // Sloped front glass + wiper + downward floor glass + left/right/rear glass
    const fg = new THREE.Matrix4().compose(V3(-0.6, -2.65, -2.42), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.30, 0, 0)), V3(1, 1, 1));
    P.put(M.glass, rb(2.15, 1.75, 0.1, 0.04), fg);
    P.ext(M.glass, -1.68, 0.48, -3.82, -3.65, -2.05, 0.25, 0.04); // floor window
    P.ext(M.glass, -1.86, -1.74, -3.35, -1.7, -2.15, 0.1, 0.04); // left window
    P.ext(M.glass, 0.54, 0.68, -3.35, -1.7, -2.15, 0.1, 0.04); // right window
    P.ext(M.glass, -1.5, 0.3, -3.2, -1.8, 0.38, 0.52, 0.04); // rear window
  }, trolley);

  // Modular camera anchors (Pilar 5)
  const cabCam = new THREE.Object3D();
  cabCam.position.set(-0.6, -2.3, -1.5);
  trolley.add(cabCam);
  const workCam = new THREE.Object3D();
  workCam.position.set(0, -1.8, 0);
  trolley.add(workCam);

  // Festoon cable carrier stretching along outer left girder
  const festoon = part(cylG(0.11, 0.11, 1, 8), dark, group);

  // 9. Headblock + Bromma STS45 telescopic twin-lift spreader + 4 anti-sway hoist ropes + umbilical cable
  const stsSpreader = buildToySTSSpreader();
  const head = stsSpreader.group;
  group.add(head);

  const trolleyAnchors = [
    V3(-1.45, -1.65, -0.95),
    V3(-1.45, -1.65, 0.95),
    V3(1.45, -1.65, -0.95),
    V3(1.45, -1.65, 0.95),
  ];
  const ropes = trolleyAnchors.map((ta, i) => {
    const c = part(cylG(0.048, 0.048, 1, 6), M.ink, group);
    c.userData = {ta, ha: stsSpreader.ropeAnchors[i]};
    return c;
  });
  const umbilical = part(cylG(0.06, 0.06, 1, 8), dark, group);

  let tz = -30;
  let hy = 14;
  let bk = 0;
  const tipW = V3();
  const sync = () => {
    boom.rotation.x = bk * (PI * 0.44);
    const tip = V3(0, 0.25, -Lout + 0.15).applyAxisAngle(V3(1, 0, 0), boom.rotation.x).add(boom.position);
    tipW.copy(tip);
    const placeSeg = (mesh, p0, p1) => {
      const d = p1.clone().sub(p0);
      mesh.position.copy(p0).addScaledVector(d, 0.5);
      mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
      mesh.scale.set(1, Math.max(0.05, d.length()), 1);
    };
    for (let i = 0; i < 2; i++) {
      const xs = i ? 1 : -1;
      // Straight wire-rope forestay & boom hoist rope retracting smoothly over apex sheaves
      placeSeg(forestays[i], V3(xs * 1.35, apex, apexZ - 0.95), V3(xs * 2.4, tip.y, tip.z));
      placeSeg(boomHoists[i], V3(xs * 1.65, apex + 0.82, apexZ), V3(xs * 2.4, tip.y + 0.2, tip.z));
    }
    const show = bk < 0.02;
    trolley.visible = head.visible = festoon.visible = umbilical.visible = show || tz > -rail + 2;
    trolley.position.z = tz;
    head.position.set(0, hy, tz);
    const fz0 = balcZ0;
    const fLen = Math.max(0.5, Math.abs(fz0 - tz));
    festoon.position.set(-3.15, gird + 0.1, (fz0 + tz) * 0.5);
    festoon.rotation.x = PI / 2;
    festoon.scale.set(1, fLen, 1);
    let avgLen = 0;
    for (const c of ropes) {
      c.visible = trolley.visible;
      const a = V3(c.userData.ta.x, gird + c.userData.ta.y, tz + c.userData.ta.z);
      const b = V3(c.userData.ha.x, hy + c.userData.ha.y, tz + c.userData.ha.z);
      const d = b.clone().sub(a);
      const len = Math.max(0.05, d.length());
      avgLen += len;
      c.position.copy(a).addScaledVector(d, 0.5);
      c.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
      c.scale.set(1, len, 1);
    }
    stsSpreader.spinSheaves(avgLen * 0.25);
    // Umbilical power/control cable from trolley to headblock cable basket
    const ua = V3(0, gird - 1.35, tz - 1.65);
    const ub = V3(stsSpreader.umbilicalAnchor.x, hy + stsSpreader.umbilicalAnchor.y, tz + stsSpreader.umbilicalAnchor.z);
    const ud = ub.clone().sub(ua);
    umbilical.position.copy(ua).addScaledVector(ud, 0.5);
    umbilical.quaternion.setFromUnitVectors(V3(0, 1, 0), ud.clone().normalize());
    umbilical.scale.set(1, Math.max(0.05, ud.length()), 1);
  };
  const setTrolley = (z) => {
    tz = clamp(z, outreach + 3, back - 12.5);
    sync();
  };
  const setHoist = (y) => {
    hy = clamp(y, 0, gird - 5.4);
    sync();
  };
  const setBoom = (k) => {
    bk = clamp(k, 0, 1);
    sync();
  };
  sync();
  return {
    group,
    setTrolley,
    setHoist,
    setBoom,
    setSpreaderMode: stsSpreader.setMode,
    setFlippers: stsSpreader.setFlippers,
    setTwistlock: stsSpreader.setTwistlock,
    head,
    tip: () => tipW.clone(),
    cabCam,
    workCam,
  };
}

export {buildToyQuayCrane};
