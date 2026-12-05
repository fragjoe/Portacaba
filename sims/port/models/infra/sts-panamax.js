// Panamax Ship-to-Shore (STS) Quay Crane (13-15 container rows, 45 t class).
//
//   buildToyPanamaxSTS({number, railGauge}) -> {group, setTrolley, setHoist, setBoom, setSpreaderMode, setFlippers, setTwistlock, head, tip, cabCam, workCam}
import * as THREE from 'three';
import {HUMAN, pick} from '../../core/scale.js';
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

export const PANAMAX_QC = {top: 19.4, gird: 21.0, apex: 32.5, outreach: -46, back: 18, legX: 10.8, get rail() {return pick(15.24, 9.1);}};

/**
 * ZPMC / Paceco-class Panamax STS Quay Crane (13-15 rows, ~37 m outreach past waterside rail).
 * @scale real (H = 1.75 m; HUMAN in core/scale.js)
 * @reference Panamax 45t-38m Box-Girder STS General Arrangement
 *
 * Dimensions: legs at x +-10.8 m (18.55 m clear width for 40/45 ft containers), railGauge 18.2 m (supports 20 m),
 * outreach -46 m (-Z), backreach +18 m (+Z), girder y = 21.0 m, apex y = 32.5 m.
 * Origin at ground/rail top (y = 0) at crane centre, boom extending toward -Z.
 */
export function buildToyPanamaxSTS({number = 'P1', lift = 0, railGauge = PANAMAX_QC.rail * 2} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const {outreach, back, legX} = PANAMAX_QC;
  const top = PANAMAX_QC.top + lift;
  const gird = PANAMAX_QC.gird + lift;
  const apex = PANAMAX_QC.apex + lift;
  const rail = railGauge * 0.5;
  const legTopX = legX - 0.8;
  const mhZ0 = back - 8.2;
  const mhZ1 = back - 0.5;
  const balcZ0 = mhZ0 - 1.4;
  const apexZ = -rail + 1.5;

  const white = paint('#e2e2de', 0.54);
  const teal = paint('#1f6f78', 0.5); // livery (maritime teal)
  const deep = paint('#164b52', 0.54);
  const steel = toyMat(STS_PAL.steel, {rough: 0.65, metal: 0.35});
  const dark = toyMat(STS_PAL.dark, {rough: 0.68, metal: 0.3});
  const safety = paint(STS_PAL.safety, 0.5);
  const beacon = paint(STS_PAL.beacon, 0.48);

  tpl(`sts-panamax|${number}|${lift}|${railGauge}`, (P) => {
    buildSTSUndercarriage(P, {legX, rail, sillH: 2.55, wheelsPerCorner: 4, liveryMat: teal, deepMat: deep, steelMat: steel, darkMat: dark, safetyMat: safety, beaconMat: beacon});

    const wsTopY = gird + 4.8;
    const lsTopY = top - 0.25;
    const xAt = (y, topY) => lerp(legX, legTopX, clamp((y - 2.85) / (topY - 2.85), 0, 1));
    const zAt = (y, z0, z1, topY) => lerp(z0, z1, clamp((y - 2.85) / (topY - 2.85), 0, 1));

    for (const xs of [-1, 1]) {
      for (const z of [-rail, rail]) {
        const zs = z > 0 ? z - 0.45 : z + 0.45;
        const legTopY = z < 0 ? wsTopY : lsTopY;
        addBoxBeam(P, white, [xs * legX, 2.85, z], [xs * legTopX, legTopY, zs], 1.35, 1.35, 0.12);
        const xGird = xAt(gird + 0.1, legTopY);
        const zGird = zAt(gird + 0.1, z, zs, legTopY);
        addBoxBeam(P, white, [xs * (z < 0 ? xGird : legTopX), z < 0 ? gird + 0.1 : top - 0.4, z < 0 ? zGird : zs], [xs * 3.1, gird + 0.1, z < 0 ? zGird : zs], 0.95, 0.95, 0.1);
      }
      const xMidW = xs * xAt(13.5, wsTopY), xMidL = xs * xAt(13.5, lsTopY);
      const zMidW = zAt(13.5, -rail, -rail + 0.45, wsTopY), zMidL = zAt(13.5, rail, rail - 0.45, lsTopY);
      addBoxBeam(P, white, [xMidW, 13.5, zMidW], [xMidL, 13.5, zMidL], 0.85, 0.85, 0.1);
      addBoxBeam(P, white, [xMidW, 13.5, zMidW], [xs * legTopX, top - 0.45, rail - 0.45], 0.58, 0.58, 0.08);
      addBoxBeam(P, white, [xs * xAt(top - 0.45, wsTopY), top - 0.45, zAt(top - 0.45, -rail, -rail + 0.45, wsTopY)], [xs * legTopX, top - 0.45, rail - 0.45], 1.15, 1.15, 0.1);
    }
    addBoxBeam(P, white, [-legTopX, wsTopY, -rail + 0.45], [legTopX, wsTopY, -rail + 0.45], 1.15, 1.15, 0.1);
    for (const xs of [-1, 1]) {
      P.ext(deep, xs * legTopX - 1.05, xs * legTopX + 1.05, wsTopY - 0.7, wsTopY + 0.7, -rail + 0.45 - 0.9, -rail + 0.45 + 0.9, 0.12);
      const xWsJ = xAt(top - 0.4, wsTopY), zWsJ = zAt(top - 0.4, -rail, -rail + 0.45, wsTopY);
      P.ext(deep, xs * xWsJ - 1.0, xs * xWsJ + 1.0, top - 1.25, top + 0.3, zWsJ - 0.9, zWsJ + 0.9, 0.12);
      P.ext(deep, xs * legTopX - 1.05, xs * legTopX + 1.05, top - 1.25, top + 0.3, rail - 0.45 - 0.9, rail - 0.45 + 0.9, 0.12);
    }

    // Backreach girders (bottom y = gird - 1.90 matching boom)
    for (const s of [-1, 1]) {
      P.ext(white, s * 2.5 - 0.52, s * 2.5 + 0.52, gird - 1.9, gird + 0.55, -rail - 0.15, back, 0.18);
      P.ext(steel, s * 1.98 - 0.08, s * 1.98 + 0.08, gird - 1.9, gird - 1.74, -rail, balcZ0 - 0.4, 0.02);
      P.ext(safety, s * 1.98 - 0.15, s * 1.98 + 0.15, gird - 1.9, gird - 1.35, balcZ0 - 0.85, balcZ0 - 0.45, 0.03);
    }
    P.ext(white, -3.02, 3.02, gird - 1.8, gird + 0.5, back - 0.85, back, 0.14);
    for (let z = -rail + 3.2; z < balcZ0; z += 5.0) {
      P.ext(white, -1.98, 1.98, gird - 0.15, gird + 0.3, z - 0.25, z + 0.25, 0.06);
    }
    const ladZ = rail - 0.45;
    addCatwalk(P, steel, safety, -4.25, -3.05, gird + 0.52, -rail - 0.5, balcZ0, -1);
    addCatwalk(P, steel, safety, 3.05, 4.25, gird + 0.52, -rail - 0.5, balcZ0, 1, [ladZ - 0.65, ladZ + 0.65]);
    P.ext(steel, -4.25, 4.25, gird + 0.45, gird + 0.6, balcZ0, mhZ0, 0.04);
    addHandrailRun(P, safety, -3.0, balcZ0 + 0.08, 3.0, balcZ0 + 0.08, gird + 0.52);

    for (const s of [-1, 1]) {
      P.ext(deep, s * 2.5 - 0.65, s * 2.5 + 0.65, gird - 0.5, gird + 1.0, -rail - 0.6, -rail + 0.5, 0.12);
      P.cyl(steel, 0.3, 0.3, 1.5, s * 2.5, gird + 0.5, -rail - 0.2, 'x', 14);
    }

    // Compact Machinery House
    const yRoof = gird + 4.95;
    const cladTex = claddingTex('#e2e2de');
    cladTex.repeat.set(2, 1);
    const whiteClad = new THREE.MeshStandardMaterial({map: cladTex, roughness: 0.56});
    const louver = decalMat(louverTex(), {opaque: true});
    P.ext(dark, -3.28, 3.28, gird + 0.48, gird + 0.85, mhZ0 - 0.06, mhZ1 + 0.06, 0.06);
    P.ext(whiteClad, -3.2, 3.2, gird + 0.8, gird + 4.7, mhZ0, mhZ1, 0.28);
    P.ext(teal, -3.35, 3.35, gird + 4.3, yRoof, mhZ0 - 0.12, mhZ1 + 0.12, 0.14);
    P.ext(steel, -1.8, -0.2, yRoof - 0.05, yRoof + 0.75, mhZ0 + 1.0, mhZ0 + 3.6, 0.08);
    P.cyl(dark, 0.5, 0.54, 0.22, -1.0, yRoof + 0.84, mhZ0 + 2.3, 'y', 14);
    P.ext(dark, -0.2, 0.2, yRoof + 1.15, yRoof + 1.52, mhZ0 + 4.2, mhZ1 + 1.6, 0.05);
    for (const mz of [mhZ0 + 4.4, mhZ1 - 0.3]) P.ext(steel, -1.1, 1.1, yRoof + 1.48, yRoof + 1.68, mz - 0.12, mz + 0.12, 0.03);
    for (const sx of [-1, 1]) P.ext(steel, sx * 1.0 - 0.1, sx * 1.0 + 0.1, yRoof - 0.05, yRoof + 1.55, mhZ1 - 0.42, mhZ1 - 0.18, 0.03);
    P.ext(safety, -0.3, 0.3, yRoof + 0.78, yRoof + 1.18, mhZ1 + 0.7, mhZ1 + 1.3, 0.04);
    P.ext(deep, -2.8, -1.6, gird + 0.6, gird + 0.6 + 1.15 * HUMAN.H, mhZ0 - 0.06, mhZ0 + 0.04, 0.04);
    P.ext(M.glass, -1.1, 0.8, gird + 1.75, gird + 2.95, mhZ0 - 0.05, mhZ0 + 0.04, 0.03);
    P.ext(steel, -1.1, 1.1, gird + 0.85, gird + 3.0, mhZ1 - 0.05, mhZ1 + 0.05, 0.04);
    P.print(louver, 1.9, 1.9, 0, gird + 1.9, mhZ1 + 0.06, 0);
    for (const s of [-1, 1]) {
      P.ext(steel, s * 1.5 - 0.22, s * 1.5 + 0.22, gird + 3.6, gird + 4.05, mhZ0 - 0.18, mhZ0 + 0.05, 0.04);
      logoPlate(P, 'blue', 0.8, s * 3.22, gird + 2.8, (mhZ0 + mhZ1) * 0.5, s * PI / 2);
    }
    P.text(`QC ${number}`, {fg: '#1d2748', px: 120}, 0.8, 0, gird + 3.7, mhZ1 + 0.025);
    addHandrailRun(P, safety, -3.05, mhZ0 + 0.15, 3.05, mhZ0 + 0.15, yRoof);
    addHandrailRun(P, safety, -3.05, mhZ0 + 0.15, -3.05, mhZ1 - 0.15, yRoof);
    addHandrailRun(P, safety, 3.05, mhZ0 + 0.15, 3.05, mhZ1 - 0.15, yRoof);
    addHandrailRun(P, safety, -3.05, mhZ1 - 0.15, 3.05, mhZ1 - 0.15, yRoof);

    // Unified A-Frame & backstays
    for (const xs of [-1, 1]) {
      addBoxBeam(P, white, [xs * 2.55, gird + 0.35, -rail + 0.15], [xs * 1.25, apex - 0.2, apexZ], 0.84, 0.84, 0.1);
      addBoxBeam(P, white, [xs * 2.55, gird + 0.35, -rail + 6.5], [xs * 1.25, apex - 0.2, apexZ], 0.7, 0.7, 0.08);
      addBoxBeam(P, white, [xs * legTopX, wsTopY, -rail + 0.45], [xs * 1.25, apex - 0.25, apexZ], 0.68, 0.68, 0.08);
      addSheave(P, steel, dark, xs * 1.5, apex + 0.76, apexZ, 0.48, 0.28);
      P.ext(deep, xs * 3.0, xs * 4.5, gird - 0.15, gird + 0.58, back - 1.15, back - 0.5, 0.08);
      P.bar(deep, [xs * 1.25, apex, apexZ + 0.85], [xs * 4.35, gird + 0.5, back - 0.82], 0.22);
      P.bar(M.ink, [xs * 1.5, apex + 0.76, apexZ], [xs * 1.5, gird + 3.85, mhZ0 - 0.1], 0.05);
    }
    P.ext(white, -1.9, 1.9, apex - 0.55, apex + 0.6, apexZ - 0.68, apexZ + 0.68, 0.2);
    P.beacon(0, apex + 0.62, apexZ, 0.22);

    // Ground-to-sill stair + caged ladder + upper landing
    const legAtY = (y) => lerp(legX, legTopX, clamp((y - 2.85) / (top - 0.25 - 2.85), 0, 1));
    const stX = legX + 1.75, sz0 = rail + 2.65, sz1 = rail + 0.85, sy1 = 2.55;
    for (const dx of [-0.5, 0.5]) {
      P.bar(dark, [stX + dx, 0.05, sz0], [stX + dx, sy1, sz1], 0.065);
      P.bar(safety, [stX + dx, 0.9, sz0], [stX + dx, sy1 + HUMAN.RAIL, sz1], 0.05);
    }
    for (let i = 1; i <= 8; i++) {
      const t = i / 9;
      P.ext(steel, stX - 0.48, stX + 0.48, lerp(0, sy1, t) - 0.04, lerp(0, sy1, t) + 0.04, lerp(sz0, sz1, t) - 0.15, lerp(sz0, sz1, t) + 0.15, 0.02);
    }
    const ladX = (y) => legAtY(y) + 1.2;
    const upX1 = ladX(gird + 0.52);
    P.ext(steel, 4.25, upX1 + 0.15, gird + 0.45, gird + 0.6, ladZ - 0.7, ladZ + 0.7, 0.04);
    addHandrailRun(P, safety, 4.25, ladZ - 0.64, upX1 + 0.1, ladZ - 0.64, gird + 0.52);
    addHandrailRun(P, safety, 4.25, ladZ + 0.64, upX1 + 0.1, ladZ + 0.64, gird + 0.52);
    for (const dz of [-0.3, 0.3]) P.bar(dark, [ladX(2.55), 2.55, ladZ + dz], [upX1, gird + 0.52 + HUMAN.RAIL, ladZ + dz], 0.05);
    for (let y = 2.8; y <= gird + 0.45; y += HUMAN.RUNG) P.bar(safety, [ladX(y), y, ladZ - 0.3], [ladX(y), y, ladZ + 0.3], 0.035);
  }, group);

  // Outreach boom (tapered, shorter Panamax span)
  const boom = new THREE.Group();
  boom.position.set(0, gird + 0.5, -rail - 0.2);
  group.add(boom);
  const Lout = -outreach - rail - 0.2;
  tpl(`sts-panamax-boom|${railGauge}`, (P) => {
    const sBoom = new THREE.Shape();
    sBoom.moveTo(-0.35, -2.4);
    sBoom.lineTo(-Lout, -2.4);
    sBoom.lineTo(-Lout, 0.02);
    sBoom.lineTo(-0.35, 0.55);
    sBoom.closePath();
    const gGirder = new THREE.ExtrudeGeometry(sBoom, {depth: 0.9, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 2});
    gGirder.translate(0, 0, -0.45);
    gGirder.rotateY(-PI / 2);
    for (const s of [-1, 1]) {
      P.add(white, gGirder, s * 2.5, 0, 0);
      P.ext(steel, s * 1.98 - 0.08, s * 1.98 + 0.08, -2.4, -2.24, -Lout + 0.6, -0.4, 0.02);
      P.ext(safety, s * 1.98 - 0.15, s * 1.98 + 0.15, -2.4, -1.85, -Lout + 0.5, -Lout + 0.9, 0.03);
      addCatwalk(P, steel, safety, s * 2.5 + (s < 0 ? -1.75 : 0.55), s * 2.5 + (s < 0 ? -0.55 : 1.75), 0.02, -Lout + 0.8, -0.45, s);
    }
    for (let z = -3.2; z > -Lout + 1; z -= 4.8) P.ext(white, -1.98, 1.98, -0.5, -0.05, z - 0.25, z + 0.25, 0.06);
    P.ext(teal, -3.15, 3.15, -2.55, 0.2, -Lout - 0.7, -Lout + 0.4, 0.16);
    for (const s of [-1, 1]) addSheave(P, steel, dark, s * 2.25, 0.22, -Lout + 0.15, 0.44, 0.26);
    P.beacon(0, 0.26, -Lout - 0.1, 0.18);
  }, boom);

  const forestays = [-1, 1].map(() => part(cylG(0.075, 0.075, 1, 8), deep, group));
  const boomHoists = [-1, 1].map(() => part(cylG(0.05, 0.05, 1, 6), M.ink, group));

  const trolley = new THREE.Group();
  trolley.position.y = gird;
  group.add(trolley);
  tpl('sts-panamax-trolley', (P) => buildSTSTrolley(P, {liveryMat: teal, whiteMat: white, steelMat: steel, darkMat: dark, safetyMat: safety}), trolley);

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
    const c = part(cylG(0.045, 0.045, 1, 6), M.ink, group);
    c.userData = {ta, ha: stsSpreader.ropeAnchors[i]};
    return c;
  });

  let tz = -24, hy = 10, bk = 0;
  const tipW = V3();
  const placeSeg = (mesh, p0, p1) => {
    const d = p1.clone().sub(p0);
    mesh.position.copy(p0).addScaledVector(d, 0.5);
    mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
    mesh.scale.set(1, Math.max(0.05, d.length()), 1);
  };
  const sync = () => {
    boom.rotation.x = bk * (PI * 0.44);
    const tip = V3(0, 0.22, -Lout + 0.15).applyAxisAngle(V3(1, 0, 0), boom.rotation.x).add(boom.position);
    tipW.copy(tip);
    for (let i = 0; i < 2; i++) {
      const xs = i ? 1 : -1;
      placeSeg(forestays[i], V3(xs * 1.25, apex, apexZ - 0.85), V3(xs * 2.25, tip.y, tip.z));
      placeSeg(boomHoists[i], V3(xs * 1.5, apex + 0.76, apexZ), V3(xs * 2.25, tip.y + 0.18, tip.z));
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
  const setTrolley = (z) => { tz = clamp(z, outreach + 3, back - 9.5); sync(); };
  const setHoist = (y) => { hy = clamp(y, 0, gird - 5.2); sync(); };
  const setBoom = (k) => { bk = clamp(k, 0, 1); sync(); };
  sync();
  return {group, setTrolley, setHoist, setBoom, setSpreaderMode: stsSpreader.setMode, setFlippers: stsSpreader.setFlippers, setTwistlock: stsSpreader.setTwistlock, head, tip: () => tipW.clone(), cabCam, workCam};
}
