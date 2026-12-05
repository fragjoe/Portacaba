// Low-Profile Shuttle-Boom STS Quay Crane (airport height-restricted terminals, Paceco/ZPMC class).
//
//   buildToyLowProfileSTS({number, railGauge}) -> {group, setTrolley, setHoist, setBoom, setSpreaderMode, setFlippers, setTwistlock, head, tip, cabCam, workCam}
import * as THREE from 'three';
import {HUMAN, pick} from '../../core/scale.js';
import {toyMat} from '../../core/style.js';
import {tpl, part, mats, cylG} from '../../core/parts.js';
import {buildToySTSSpreader} from './sts-spreader.js';
import {logoPlate} from '../../core/logos.js';
import {
  STS_PAL, claddingTex,
  addBoxBeam, addHandrailRun, addCatwalk, buildSTSUndercarriage, buildSTSTrolley,
} from './sts-parts.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const paint = (c, r = 0.54) => toyMat(c, {paint: true, rough: r});

export const LOW_PROFILE_QC = {top: 21.0, gird: 22.6, maxY: 31.5, outreach: -52, back: 26, legX: 10.8, get rail() {return pick(15.24, 10.0);}, stowSlide: 40.0};

/**
 * Low-Profile Shuttle-Boom STS Crane (NO A-frame, NO forestays; flat Warren-truss bridge + sliding boom).
 * @scale real (H = 1.75 m; HUMAN in core/scale.js)
 * @reference Paceco Portainer / ZPMC Low-Profile Shuttle-Boom STS General Arrangement
 *
 * Max roof height stays flat at y = 31.5 m in both deployed (k = 0) and stowed (k = 1, boom slid +40 m back).
 */
export function buildToyLowProfileSTS({number = 'L1', lift = 0, railGauge = LOW_PROFILE_QC.rail * 2} = {}) {
  const M = mats();
  const group = new THREE.Group();
  const {outreach, back, legX, stowSlide} = LOW_PROFILE_QC;
  const top = LOW_PROFILE_QC.top + lift;
  const gird = LOW_PROFILE_QC.gird + lift;
  const maxY = LOW_PROFILE_QC.maxY + lift;
  const rail = railGauge * 0.5;
  const legTopX = legX - 0.8;
  const bridgeZ0 = -rail - 3.5;
  const bridgeZ1 = back;

  const white = paint('#d8dce0', 0.54);
  const slate = paint('#355c7d', 0.5); // livery (slate blue)
  const deep = paint('#243f57', 0.54);
  const steel = toyMat(STS_PAL.steel, {rough: 0.65, metal: 0.35});
  const dark = toyMat(STS_PAL.dark, {rough: 0.68, metal: 0.3});
  const safety = paint(STS_PAL.safety, 0.5);
  const beacon = paint(STS_PAL.beacon, 0.48);

  tpl(`sts-lowprof|${number}|${lift}|${railGauge}`, (P) => {
    buildSTSUndercarriage(P, {legX, rail, sillH: 2.75, wheelsPerCorner: 4, liveryMat: slate, deepMat: deep, steelMat: steel, darkMat: dark, safetyMat: safety, beaconMat: beacon});

    const xAt = (y) => lerp(legX, legTopX, clamp((y - 3.05) / (maxY - 1.2 - 3.05), 0, 1));
    const zAt = (y, z0, z1) => lerp(z0, z1, clamp((y - 3.05) / (maxY - 1.2 - 3.05), 0, 1));

    // Portal legs rising to fixed flat upper bridge (y = maxY - 1.2 = 30.3 m)
    for (const xs of [-1, 1]) {
      for (const z of [-rail, rail]) {
        const zs = z > 0 ? z - 0.45 : z + 0.45;
        addBoxBeam(P, white, [xs * legX, 3.05, z], [xs * legTopX, maxY - 1.2, zs], 1.45, 1.45, 0.12);
        // Side saddle brackets at y = gird + 0.5 (clear above container corridor)
        addBoxBeam(P, white, [xs * xAt(gird + 0.5), gird + 0.5, zAt(gird + 0.5, z, zs)], [xs * 3.8, gird + 0.5, zAt(gird + 0.5, z, zs)], 1.0, 1.0, 0.08);
      }
      addBoxBeam(P, white, [xs * xAt(14.2), 14.2, zAt(14.2, -rail, -rail + 0.45)], [xs * xAt(14.2), 14.2, zAt(14.2, rail, rail - 0.45)], 0.95, 0.95, 0.1);
      addBoxBeam(P, white, [xs * xAt(14.2), 14.2, zAt(14.2, -rail, -rail + 0.45)], [xs * legTopX, top - 0.5, rail - 0.45], 0.65, 0.65, 0.08);
      addBoxBeam(P, white, [xs * legTopX, maxY - 1.4, -rail + 0.45], [xs * legTopX, maxY - 1.4, rail - 0.45], 1.2, 1.2, 0.1);
    }
    // Flat upper portal cross-beams (front & rear, y = maxY - 1.2)
    for (const zp of [-rail + 0.45, rail - 0.45]) {
      addBoxBeam(P, white, [-legTopX, maxY - 1.2, zp], [legTopX, maxY - 1.2, zp], 1.25, 1.25, 0.1);
      for (const xs of [-1, 1]) P.ext(deep, xs * legTopX - 1.15, xs * legTopX + 1.15, maxY - 2.0, maxY - 0.5, zp - 0.95, zp + 0.95, 0.14);
    }

    // Fixed Horizontal Warren-Truss Bridge (x = +-3.65, y = gird + 0.2 .. maxY - 1.0)
    const yBot = gird + 0.2, yTop = maxY - 1.0;
    for (const s of [-1, 1]) {
      P.ext(white, s * 3.65 - 0.42, s * 3.65 + 0.42, yBot - 0.4, yBot + 0.4, bridgeZ0, bridgeZ1, 0.12);
      P.ext(white, s * 3.65 - 0.42, s * 3.65 + 0.42, yTop - 0.4, yTop + 0.4, bridgeZ0, bridgeZ1, 0.12);
      const steps = 6;
      const dz = (bridgeZ1 - bridgeZ0) / steps;
      for (let i = 0; i < steps; i++) {
        const za = bridgeZ0 + i * dz, zb = za + dz;
        addBoxBeam(P, white, [s * 3.65, yBot, za], [s * 3.65, yTop, za], 0.48, 0.48, 0.06);
        addBoxBeam(P, white, [s * 3.65, i % 2 ? yTop : yBot, za], [s * 3.65, i % 2 ? yBot : yTop, zb], 0.42, 0.42, 0.05);
      }
      addBoxBeam(P, white, [s * 3.65, yBot, bridgeZ1], [s * 3.65, yTop, bridgeZ1], 0.48, 0.48, 0.06);
      // Guide roller bogies & rack-and-pinion drive housings supporting sliding shuttle boom
      for (const gz of [bridgeZ0 + 2.5, 0, bridgeZ1 - 4.0]) {
        P.ext(safety, s * 3.2 - 0.3, s * 3.2 + 0.3, gird - 0.6, gird + 0.25, gz - 0.6, gz + 0.6, 0.05);
      }
    }
    for (let z = bridgeZ0 + 1; z <= bridgeZ1 - 1; z += 6.5) {
      P.ext(white, -3.55, 3.55, yTop - 0.25, yTop + 0.35, z - 0.28, z + 0.28, 0.06);
    }
    // 4 Corner aviation beacons on flat truss roof (airport height compliance)
    for (const sx of [-1, 1]) for (const bz of [bridgeZ0 + 0.5, bridgeZ1 - 0.5]) P.beacon(sx * 3.65, yTop + 0.45, bz, 0.2);

    // Flush Machinery House inside rear of truss bridge (y <= maxY)
    const mhZ0 = back - 9.8, mhZ1 = back - 0.4;
    const cladTex = claddingTex('#d8dce0');
    cladTex.repeat.set(2, 1);
    const whiteClad = new THREE.MeshStandardMaterial({map: cladTex, roughness: 0.56});
    P.ext(whiteClad, -3.15, 3.15, gird + 1.2, yTop - 0.4, mhZ0, mhZ1, 0.25);
    P.ext(slate, -3.25, 3.25, yTop - 0.85, yTop - 0.15, mhZ0 - 0.1, mhZ1 + 0.1, 0.12);
    for (const s of [-1, 1]) logoPlate(P, 'blue', 0.85, s * 3.18, gird + 4.2, (mhZ0 + mhZ1) * 0.5, s * PI / 2);
    P.text(`QC ${number}`, {fg: '#1d2748', px: 120}, 0.85, 0, gird + 4.2, mhZ1 + 0.025);

    // Landside caged ladder to bridge top
    const ladZ = rail - 0.45;
    const ladX = (y) => xAt(y) + 1.25;
    const upX1 = ladX(gird + 0.5);
    P.ext(steel, 4.0, upX1 + 0.15, gird + 0.42, gird + 0.58, ladZ - 0.65, ladZ + 0.65, 0.04);
    addHandrailRun(P, safety, 4.0, ladZ - 0.6, upX1 + 0.1, ladZ - 0.6, gird + 0.5);
    addHandrailRun(P, safety, 4.0, ladZ + 0.6, upX1 + 0.1, ladZ + 0.6, gird + 0.5);
    for (const dz of [-0.3, 0.3]) P.bar(dark, [ladX(2.75), 2.75, ladZ + dz], [upX1, gird + 0.5 + HUMAN.RAIL, ladZ + dz], 0.05);
    for (let y = 3.0; y <= gird + 0.4; y += HUMAN.RUNG) P.bar(safety, [ladX(y), y, ladZ - 0.3], [ladX(y), y, ladZ + 0.3], 0.035);
  }, group);

  // Sliding Shuttle Boom (translates horizontally along +Z by k * 40 m; >= 26 m overlap inside bridge!)
  const shuttleBoom = new THREE.Group();
  group.add(shuttleBoom);
  const boomZ0 = outreach; // -52 m
  const boomZ1 = 16.0; // 68 m total length -> 29.5 m inside bridgeZ0..-13.5 when deployed!
  tpl(`sts-lowprof-shuttle|${railGauge}`, (P) => {
    for (const s of [-1, 1]) {
      P.ext(white, s * 2.55 - 0.52, s * 2.55 + 0.52, gird - 2.0, gird + 0.5, boomZ0, boomZ1, 0.18);
      P.ext(steel, s * 2.0 - 0.08, s * 2.0 + 0.08, gird - 2.0, gird - 1.83, boomZ0 + 0.6, boomZ1 - 0.6, 0.02);
      P.ext(safety, s * 2.0 - 0.15, s * 2.0 + 0.15, gird - 2.0, gird - 1.4, boomZ0 + 0.5, boomZ0 + 0.9, 0.03);
      addCatwalk(P, steel, safety, s * 2.55 + (s < 0 ? -1.45 : 0.55), s * 2.55 + (s < 0 ? -0.55 : 1.45), gird + 0.45, boomZ0 + 0.8, boomZ1 - 0.8, s);
    }
    for (let z = boomZ0 + 3; z <= boomZ1 - 2; z += 5.5) {
      P.ext(white, -2.0, 2.0, gird - 0.15, gird + 0.35, z - 0.25, z + 0.25, 0.06);
    }
    P.ext(slate, -3.2, 3.2, gird - 2.15, gird + 0.6, boomZ0 - 0.6, boomZ0 + 0.4, 0.16);
    P.ext(slate, -3.2, 3.2, gird - 2.15, gird + 0.6, boomZ1 - 0.4, boomZ1 + 0.6, 0.16);
    P.beacon(0, gird + 0.68, boomZ0 - 0.1, 0.18);
  }, shuttleBoom);

  const trolley = new THREE.Group();
  trolley.position.y = gird;
  group.add(trolley);
  tpl('sts-lowprof-trolley', (P) => buildSTSTrolley(P, {liveryMat: slate, whiteMat: white, steelMat: steel, darkMat: dark, safetyMat: safety}), trolley);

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
    const c = part(cylG(0.048, 0.048, 1, 6), M.ink, group);
    c.userData = {ta, ha: stsSpreader.ropeAnchors[i]};
    return c;
  });

  let tz = -28, hy = 12, bk = 0;
  const sync = () => {
    const slideZ = bk * stowSlide;
    shuttleBoom.position.z = slideZ;
    // Interlock: clamp trolley strictly inside current shuttle boom bounds!
    const zMin = outreach + 3 + slideZ;
    const zMax = Math.min(back - 10.5, boomZ1 - 3 + slideZ);
    const tzClamped = clamp(tz, zMin, zMax);
    trolley.position.z = tzClamped;
    head.position.set(0, hy, tzClamped);
    let avgLen = 0;
    for (const c of ropes) {
      const a = V3(c.userData.ta.x, gird + c.userData.ta.y, tzClamped + c.userData.ta.z);
      const b = V3(c.userData.ha.x, hy + c.userData.ha.y, tzClamped + c.userData.ha.z);
      const d = b.clone().sub(a);
      const len = Math.max(0.05, d.length());
      avgLen += len;
      c.position.copy(a).addScaledVector(d, 0.5);
      c.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
      c.scale.set(1, len, 1);
    }
    stsSpreader.spinSheaves(avgLen * 0.25);
  };
  const setTrolley = (z) => { tz = z; sync(); };
  const setHoist = (y) => { hy = clamp(y, 0, gird - 5.2); sync(); };
  const setBoom = (k) => { bk = clamp(k, 0, 1); sync(); };
  sync();
  return {group, setTrolley, setHoist, setBoom, setSpreaderMode: stsSpreader.setMode, setFlippers: stsSpreader.setFlippers, setTwistlock: stsSpreader.setTwistlock, head, tip: () => V3(0, gird, outreach + bk * stowSlide), cabCam, workCam};
}
