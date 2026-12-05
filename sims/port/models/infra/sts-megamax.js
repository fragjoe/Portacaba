// Super Post-Panamax / Megamax STS Quay Crane (22-26 container rows, 72 m outreach, ULCV class).
//
//   buildToyMegamaxSTS({number, railGauge}) -> {group, setTrolley, setHoist, setBoom, setSpreaderMode, setFlippers, setTwistlock, head, tip, cabCam, workCam}
import * as THREE from 'three';
import {HUMAN} from '../../core/scale.js';
import {toyMat} from '../../core/style.js';
import {tpl, part, mats, cylG, decalMat} from '../../core/parts.js';
import {buildToySTSSpreader} from './sts-spreader.js';
import {logoPlate} from '../../core/logos.js';
import {
  STS_PAL, claddingTex, louverTex,
  addBoxBeam, addSheave, addHandrailRun, addCatwalk, buildSTSUndercarriage, buildSTSTrolley,
} from './sts-parts.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const paint = (c, r = 0.54) => toyMat(c, {paint: true, rough: r});

export const MEGAMAX_QC = {top: 40.0, gird: 42.0, apex: 66.0, outreach: -88, back: 28, legX: 11.4, rail: 15.24};

/**
 * ZPMC Megamax 65t-72m Super Post-Panamax STS Crane (24+ rows, ULCV 18,000-24,000 TEU class).
 * @scale real (H = 1.75 m; HUMAN in core/scale.js)
 * @reference ZPMC Megamax 65t-72m Outreach Double-Forestay STS General Arrangement
 *
 * Dimensions: legs at x +-11.4 m (19.2 m clear width), railGauge 30.48 m (supports 35 m),
 * 32 wheels (8/corner 3-tier bogies), outreach -88 m (-Z), girder y = 42 m, apex y = 66 m, double forestay.
 */
export function buildToyMegamaxSTS({number = 'M1', railGauge = MEGAMAX_QC.rail * 2} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const {top, gird, apex, outreach, back, legX} = MEGAMAX_QC;
  const rail = railGauge * 0.5;
  const legTopX = legX - 1.0; // 10.4 -> inner clear 19.2 m
  const mhZ0 = back - 14.0;
  const mhZ1 = back - 0.6;
  const balcZ0 = mhZ0 - 1.6;
  const apexZ = -rail + 2.2;

  const white = paint('#d9dad6', 0.54);
  const crimson = paint('#9e2a2b', 0.5); // livery (deep crimson oxide)
  const deep = paint('#661a1b', 0.54);
  const steel = toyMat(STS_PAL.steel, {rough: 0.65, metal: 0.35});
  const dark = toyMat(STS_PAL.dark, {rough: 0.68, metal: 0.3});
  const safety = paint(STS_PAL.safety, 0.5);
  const beacon = paint(STS_PAL.beacon, 0.48);

  tpl(`sts-megamax|${number}|${railGauge}`, (P) => {
    buildSTSUndercarriage(P, {legX, rail, sillH: 3.6, wheelsPerCorner: 8, liveryMat: crimson, deepMat: deep, steelMat: steel, darkMat: dark, safetyMat: safety, beaconMat: beacon});

    const wsTopY = gird + 8.5;
    const lsTopY = top - 0.3;
    const xAt = (y, topY) => lerp(legX, legTopX, clamp((y - 3.9) / (topY - 3.9), 0, 1));
    const zAt = (y, z0, z1, topY) => lerp(z0, z1, clamp((y - 3.9) / (topY - 3.9), 0, 1));

    for (const xs of [-1, 1]) {
      for (const z of [-rail, rail]) {
        const zs = z > 0 ? z - 0.55 : z + 0.55;
        const legTopY = z < 0 ? wsTopY : lsTopY;
        addBoxBeam(P, white, [xs * legX, 3.9, z], [xs * legTopX, legTopY, zs], 1.75, 1.75, 0.14);
        const xGird = xAt(gird + 0.2, legTopY), zGird = zAt(gird + 0.2, z, zs, legTopY);
        addBoxBeam(P, white, [xs * (z < 0 ? xGird : legTopX), z < 0 ? gird + 0.2 : top - 0.5, z < 0 ? zGird : zs], [xs * 3.4, gird + 0.2, z < 0 ? zGird : zs], 1.25, 1.25, 0.1);
        // Down-leg OCR scanner pods on lower legs
        P.ext(dark, xs * legX - 0.45, xs * legX + 0.45, 7.2, 8.8, z + (z < 0 ? 0.9 : -1.4), z + (z < 0 ? 1.4 : -0.9), 0.06);
      }
      // 2-tier side portal ties (y = 14.5 & y = 28.0) + K-bracing
      for (const yt of [14.5, 28.0]) {
        const xW = xs * xAt(yt, wsTopY), xL = xs * xAt(yt, lsTopY);
        const zW = zAt(yt, -rail, -rail + 0.55, wsTopY), zL = zAt(yt, rail, rail - 0.55, lsTopY);
        addBoxBeam(P, white, [xW, yt, zW], [xL, yt, zL], 1.1, 1.1, 0.1);
      }
      addBoxBeam(P, white, [xs * xAt(14.5, wsTopY), 14.5, zAt(14.5, -rail, -rail + 0.55, wsTopY)], [xs * xAt(28.0, lsTopY), 28.0, zAt(28.0, rail, rail - 0.55, lsTopY)], 0.72, 0.72, 0.08);
      addBoxBeam(P, white, [xs * xAt(28.0, wsTopY), 28.0, zAt(28.0, -rail, -rail + 0.55, wsTopY)], [xs * legTopX, top - 0.6, rail - 0.55], 0.72, 0.72, 0.08);
      addBoxBeam(P, white, [xs * xAt(top - 0.6, wsTopY), top - 0.6, zAt(top - 0.6, -rail, -rail + 0.55, wsTopY)], [xs * legTopX, top - 0.6, rail - 0.55], 1.4, 1.4, 0.1);
    }
    addBoxBeam(P, white, [-legTopX, wsTopY, -rail + 0.55], [legTopX, wsTopY, -rail + 0.55], 1.45, 1.45, 0.12);
    for (const xs of [-1, 1]) {
      P.ext(deep, xs * legTopX - 1.3, xs * legTopX + 1.3, wsTopY - 0.9, wsTopY + 0.9, -rail + 0.55 - 1.1, -rail + 0.55 + 1.1, 0.14);
      P.ext(deep, xs * legTopX - 1.3, xs * legTopX + 1.3, top - 1.5, top + 0.4, rail - 0.55 - 1.1, rail - 0.55 + 1.1, 0.14);
    }

    // Backreach twin girders (bottom y = gird - 2.00 matching boom)
    for (const s of [-1, 1]) {
      P.ext(white, s * 2.75 - 0.65, s * 2.75 + 0.65, gird - 2.0, gird + 0.75, -rail - 0.2, back, 0.2);
      P.ext(steel, s * 2.05 - 0.08, s * 2.05 + 0.08, gird - 2.0, gird - 1.82, -rail, balcZ0 - 0.4, 0.02);
      P.ext(safety, s * 2.05 - 0.16, s * 2.05 + 0.16, gird - 2.0, gird - 1.4, balcZ0 - 0.9, balcZ0 - 0.45, 0.03);
    }
    P.ext(white, -3.4, 3.4, gird - 1.9, gird + 0.7, back - 1.0, back, 0.16);
    for (let z = -rail + 4; z < balcZ0; z += 6.0) P.ext(white, -2.1, 2.1, gird - 0.15, gird + 0.4, z - 0.3, z + 0.3, 0.06);
    const ladZ = rail - 0.55;
    addCatwalk(P, steel, safety, -4.65, -3.4, gird + 0.7, -rail - 0.55, balcZ0, -1);
    addCatwalk(P, steel, safety, 3.4, 4.65, gird + 0.7, -rail - 0.55, balcZ0, 1, [ladZ - 0.65, ladZ + 0.65]);
    P.ext(steel, -4.65, 4.65, gird + 0.62, gird + 0.78, balcZ0, mhZ0, 0.04);
    addHandrailRun(P, safety, -3.35, balcZ0 + 0.08, 3.35, balcZ0 + 0.08, gird + 0.7);

    // Large Megamax Machinery House + Dual HVAC & Resistor Banks
    const yRoof = gird + 6.8;
    const cladTex = claddingTex('#d9dad6');
    cladTex.repeat.set(3, 1);
    const whiteClad = new THREE.MeshStandardMaterial({map: cladTex, roughness: 0.56});
    const louver = decalMat(louverTex(), {opaque: true});
    P.ext(dark, -3.65, 3.65, gird + 0.65, gird + 1.1, mhZ0 - 0.08, mhZ1 + 0.08, 0.06);
    P.ext(whiteClad, -3.55, 3.55, gird + 1.0, gird + 6.5, mhZ0, mhZ1, 0.32);
    P.ext(crimson, -3.72, 3.72, gird + 6.0, yRoof, mhZ0 - 0.16, mhZ1 + 0.16, 0.16);
    P.ext(steel, -2.6, -0.3, yRoof - 0.05, yRoof + 0.95, mhZ0 + 1.4, mhZ0 + 5.8, 0.1);
    P.ext(steel, 0.3, 2.6, yRoof - 0.05, yRoof + 1.05, mhZ0 + 1.4, mhZ0 + 5.8, 0.1);
    P.ext(dark, -0.25, 0.25, yRoof + 1.45, yRoof + 1.9, mhZ0 + 7.2, mhZ1 + 2.2, 0.06);
    P.ext(safety, -0.36, 0.36, yRoof + 1.0, yRoof + 1.48, mhZ1 + 1.2, mhZ1 + 1.9, 0.05);
    P.ext(deep, -3.1, -1.9, gird + 0.75, gird + 0.75 + 1.15 * HUMAN.H, mhZ0 - 0.06, mhZ0 + 0.04, 0.04);
    P.ext(M.glass, -1.3, 0.9, gird + 2.1, gird + 3.4, mhZ0 - 0.05, mhZ0 + 0.04, 0.03);
    P.ext(steel, -1.3, 1.3, gird + 1.0, gird + 3.6, mhZ1 - 0.05, mhZ1 + 0.05, 0.04);
    P.print(louver, 2.3, 2.3, 0, gird + 2.3, mhZ1 + 0.06, 0);
    for (const s of [-1, 1]) {
      P.ext(steel, s * 1.7 - 0.25, s * 1.7 + 0.25, gird + 5.2, gird + 5.7, mhZ0 - 0.2, mhZ0 + 0.05, 0.04);
      logoPlate(P, 'blue', 1.0, s * 3.57, gird + 3.8, (mhZ0 + mhZ1) * 0.5, s * PI / 2);
    }
    P.text(`QC ${number}`, {fg: '#1d2748', px: 120}, 0.95, 0, gird + 4.9, mhZ1 + 0.025);
    addHandrailRun(P, safety, -3.4, mhZ0 + 0.15, 3.4, mhZ0 + 0.15, yRoof);
    addHandrailRun(P, safety, -3.4, mhZ0 + 0.15, -3.4, mhZ1 - 0.15, yRoof);
    addHandrailRun(P, safety, 3.4, mhZ0 + 0.15, 3.4, mhZ1 - 0.15, yRoof);
    addHandrailRun(P, safety, -3.4, mhZ1 - 0.15, 3.4, mhZ1 - 0.15, yRoof);

    // Tall A-Frame Tower + Double Backstays
    for (const xs of [-1, 1]) {
      addBoxBeam(P, white, [xs * 2.9, gird + 0.4, -rail + 0.2], [xs * 1.45, apex - 0.2, apexZ], 1.1, 1.1, 0.12);
      addBoxBeam(P, white, [xs * 2.9, gird + 0.4, -rail + 9.5], [xs * 1.45, apex - 0.2, apexZ], 0.9, 0.9, 0.1);
      addBoxBeam(P, white, [xs * legTopX, wsTopY, -rail + 0.55], [xs * 1.45, apex - 0.25, apexZ], 0.85, 0.85, 0.1);
      addSheave(P, steel, dark, xs * 1.85, apex + 0.9, apexZ, 0.65, 0.34);
      P.ext(deep, xs * 3.3, xs * 5.2, gird - 0.15, gird + 0.8, back - 1.3, back - 0.5, 0.08);
      P.bar(deep, [xs * 1.45, apex, apexZ + 1.0], [xs * 5.0, gird + 0.65, back - 0.9], 0.3);
      P.bar(M.ink, [xs * 1.85, apex + 0.9, apexZ], [xs * 1.7, gird + 5.45, mhZ0 - 0.1], 0.06);
    }
    P.ext(white, -2.4, 2.4, apex - 0.7, apex + 0.75, apexZ - 0.9, apexZ + 0.9, 0.24);
    P.beacon(0, apex + 0.78, apexZ, 0.28);

    // Operator Elevator Shaft + Caged Ladder on landside leg
    const ladX = (y) => lerp(legX, legTopX, clamp((y - 3.9) / (top - 0.3 - 3.9), 0, 1)) + 1.35;
    const upX1 = ladX(gird + 0.7);
    P.ext(steel, 4.65, upX1 + 0.2, gird + 0.62, gird + 0.78, ladZ - 0.75, ladZ + 0.75, 0.04);
    addHandrailRun(P, safety, 4.65, ladZ - 0.68, upX1 + 0.1, ladZ - 0.68, gird + 0.7);
    addHandrailRun(P, safety, 4.65, ladZ + 0.68, upX1 + 0.1, ladZ + 0.68, gird + 0.7);
    // Elevator cage tower along landside leg
    P.ext(steel, legX - 0.6, legX + 0.6, 3.6, gird + 0.6, rail + 0.65, rail + 1.75, 0.05);
    P.ext(crimson, legX - 0.5, legX + 0.5, 4.0, 7.2, rail + 0.75, rail + 1.65, 0.06);
    for (const dz of [-0.3, 0.3]) P.bar(dark, [ladX(3.6), 3.6, ladZ + dz], [upX1, gird + 0.7 + HUMAN.RAIL, ladZ + dz], 0.055);
    for (let y = 3.9; y <= gird + 0.6; y += HUMAN.RUNG) P.bar(safety, [ladX(y), y, ladZ - 0.3], [ladX(y), y, ladZ + 0.3], 0.04);
  }, group);

  // 72 m Tapered Outreach Boom + Double Forestay Anchors (inner at 52% Lout, outer at tip)
  const boom = new THREE.Group();
  boom.position.set(0, gird + 0.65, -rail - 0.2);
  group.add(boom);
  const Lout = -outreach - rail - 0.2;
  tpl(`sts-megamax-boom|${railGauge}`, (P) => {
    const sBoom = new THREE.Shape();
    sBoom.moveTo(-0.35, -2.65);
    sBoom.lineTo(-Lout, -2.65);
    sBoom.lineTo(-Lout, 0.15);
    sBoom.lineTo(-0.35, 1.15);
    sBoom.closePath();
    const gGirder = new THREE.ExtrudeGeometry(sBoom, {depth: 1.1, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.09, bevelSegments: 2});
    gGirder.translate(0, 0, -0.55);
    gGirder.rotateY(-PI / 2);
    for (const s of [-1, 1]) {
      P.add(white, gGirder, s * 2.75, 0, 0);
      P.ext(steel, s * 2.05 - 0.08, s * 2.05 + 0.08, -2.65, -2.47, -Lout + 0.7, -0.4, 0.02);
      P.ext(safety, s * 2.05 - 0.16, s * 2.05 + 0.16, -2.65, -2.05, -Lout + 0.5, -Lout + 1.0, 0.03);
      addCatwalk(P, steel, safety, s * 2.75 + (s < 0 ? -1.9 : 0.65), s * 2.75 + (s < 0 ? -0.65 : 1.9), 0.1, -Lout + 0.8, -0.45, s);
      // Inner forestay clevis lug at 52% Lout
      P.ext(deep, s * 2.5 - 0.28, s * 2.5 + 0.28, 0.35, 0.95, -Lout * 0.52 - 0.35, -Lout * 0.52 + 0.35, 0.06);
    }
    for (let z = -4; z > -Lout + 1; z -= 6.0) P.ext(white, -2.1, 2.1, -0.4, 0.15, z - 0.3, z + 0.3, 0.06);
    P.ext(crimson, -3.5, 3.5, -2.8, 0.32, -Lout - 0.85, -Lout + 0.5, 0.18);
    for (const s of [-1, 1]) addSheave(P, steel, dark, s * 2.5, 0.35, -Lout + 0.15, 0.52, 0.3);
    P.beacon(0, 0.4, -Lout - 0.1, 0.24);
  }, boom);

  // Double Forestay System (inner + outer) + boom hoist ropes
  const innerStays = [-1, 1].map(() => part(cylG(0.085, 0.085, 1, 8), deep, group));
  const outerStays = [-1, 1].map(() => part(cylG(0.095, 0.095, 1, 8), deep, group));
  const boomHoists = [-1, 1].map(() => part(cylG(0.06, 0.06, 1, 6), M.ink, group));

  const trolley = new THREE.Group();
  trolley.position.y = gird;
  group.add(trolley);
  tpl('sts-megamax-trolley', (P) => buildSTSTrolley(P, {liveryMat: crimson, whiteMat: white, steelMat: steel, darkMat: dark, safetyMat: safety}), trolley);

  const cabCam = new THREE.Object3D();
  cabCam.position.set(-0.6, -2.3, -1.5);
  trolley.add(cabCam);
  const workCam = new THREE.Object3D();
  workCam.position.set(0, -1.8, 0);
  trolley.add(workCam);

  const stsSpreader = buildToySTSSpreader();
  const head = stsSpreader.group;
  group.add(head);
  const trolleyAnchors = [V3(-1.45, -1.65, -0.95), V3(-1.45, -1.65, 0.95), V3(1.45, -1.65, -0.95), V3(1.45, -1.65, 0.95)];
  const ropes = trolleyAnchors.map((ta, i) => {
    const c = part(cylG(0.05, 0.05, 1, 6), M.ink, group);
    c.userData = {ta, ha: stsSpreader.ropeAnchors[i]};
    return c;
  });

  let tz = -45, hy = 22, bk = 0;
  const tipW = V3();
  const placeSeg = (mesh, p0, p1) => {
    const d = p1.clone().sub(p0);
    mesh.position.copy(p0).addScaledVector(d, 0.5);
    mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
    mesh.scale.set(1, Math.max(0.05, d.length()), 1);
  };
  const sync = () => {
    boom.rotation.x = bk * (PI * 0.44);
    const tip = V3(0, 0.35, -Lout + 0.15).applyAxisAngle(V3(1, 0, 0), boom.rotation.x).add(boom.position);
    const midPt = V3(0, 0.65, -Lout * 0.52).applyAxisAngle(V3(1, 0, 0), boom.rotation.x).add(boom.position);
    tipW.copy(tip);
    for (let i = 0; i < 2; i++) {
      const xs = i ? 1 : -1;
      placeSeg(innerStays[i], V3(xs * 1.45, apex - 4.0, apexZ - 0.8), V3(xs * 2.5, midPt.y, midPt.z));
      placeSeg(outerStays[i], V3(xs * 1.45, apex, apexZ - 1.0), V3(xs * 2.5, tip.y, tip.z));
      placeSeg(boomHoists[i], V3(xs * 1.85, apex + 0.9, apexZ), V3(xs * 2.5, tip.y + 0.22, tip.z));
    }
    const show = bk < 0.02;
    trolley.visible = head.visible = show || tz > -rail + 2;
    trolley.position.z = tz;
    head.position.set(0, hy, tz);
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
  };
  const setTrolley = (z) => { tz = clamp(z, outreach + 4, back - 15); sync(); };
  const setHoist = (y) => { hy = clamp(y, 0, gird - 5.5); sync(); };
  const setBoom = (k) => { bk = clamp(k, 0, 1); sync(); };
  sync();
  return {group, setTrolley, setHoist, setBoom, setSpreaderMode: stsSpreader.setMode, setFlippers: stsSpreader.setFlippers, setTwistlock: stsSpreader.setTwistlock, head, tip: () => tipW.clone(), cabCam, workCam};
}
